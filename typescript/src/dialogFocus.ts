import {
    createContext,
    useContext,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type MouseEvent,
    type RefObject,
} from 'react';

export interface DialogLauncher {
    element: HTMLElement;
    label: string | null;
    text: string;
    id: string;
}
export const DialogLauncherContext = createContext<RefObject<DialogLauncher | null> | null>(null);
function snapshot(element: HTMLElement): DialogLauncher {
    return {
        element,
        label: element.getAttribute('aria-label'),
        text: element.textContent?.trim() ?? '',
        id: element.id,
    };
}
export function captureDialogLauncher(
    event: Pick<MouseEvent<HTMLDivElement>, 'target'>,
    target: { current: DialogLauncher | null },
) {
    if (!(event.target instanceof Element)) return;
    const element = event.target.closest('button,a,[role="button"]');
    if (element instanceof HTMLElement) target.current = snapshot(element);
}

/** Only wrap at dialog boundaries; nested portaled menus retain their own key handling. */
export function trapDialogTab(
    event: Pick<
        KeyboardEvent,
        'key' | 'defaultPrevented' | 'target' | 'shiftKey' | 'preventDefault'
    >,
) {
    if (event.key !== 'Tab' || event.defaultPrevented || !(event.target instanceof HTMLElement))
        return;
    const dialog = event.target.closest('[role="dialog"]');
    if (!(dialog instanceof HTMLElement) || event.target.closest('[contenteditable="true"]'))
        return;
    if (!dialog.matches('.editor-dialog,.history-detail-dialog,.confirmation-dialog')) return;
    const candidates = Array.from(
        dialog.querySelectorAll(
            'button,a[href],input,select,textarea,[tabindex],[contenteditable="true"]',
        ),
    ).filter(
        (element): element is HTMLElement =>
            element instanceof HTMLElement &&
            element.closest('[role="dialog"]') === dialog &&
            element.tabIndex >= 0 &&
            !element.matches(':disabled,[aria-disabled="true"]') &&
            !element.closest('[hidden],[inert]') &&
            element.getClientRects().length > 0 &&
            getComputedStyle(element).visibility !== 'hidden',
    );
    const tabStops = candidates.filter((element) => {
        if (!(element instanceof HTMLInputElement) || element.type !== 'radio' || !element.name)
            return true;
        const group = candidates.filter(
            (candidate): candidate is HTMLInputElement =>
                candidate instanceof HTMLInputElement &&
                candidate.type === 'radio' &&
                candidate.name === element.name &&
                candidate.form === element.form,
        );
        return element === (group.find((radio) => radio.checked) ?? group[0]);
    });
    const first = tabStops[0],
        last = tabStops.at(-1);
    if (!first || !last) {
        event.preventDefault();
        dialog.focus();
    } else if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
    ) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
}

/** A nested popup owns Escape before the surrounding host dialog does. */
export function preserveDialogForPopup(event: Pick<KeyboardEvent, 'target' | 'preventDefault'>) {
    if (!(event.target instanceof Element)) return;
    if (
        event.target.closest(
            '.ag-popup,.ag-menu,.ag-filter,.ag-select-list,[role="listbox"],[role="menu"],[role="combobox"][aria-expanded="true"]',
        )
    )
        event.preventDefault();
}

const FOCUS_RESTORE_TIMEOUT_MS = 10_000;

function restoreLauncher(target: DialogLauncher): () => void {
    let stopped = false;
    const stop = () => {
        stopped = true;
        observer.disconnect();
        clearTimeout(timer);
        document.removeEventListener('keydown', stop, true);
        document.removeEventListener('pointerdown', stop, true);
    };
    const attempt = () => {
        if (stopped) return;
        const active = document.activeElement;
        const matchesLauncher = (element: HTMLElement) =>
            target.id
                ? element.id === target.id
                : target.label
                  ? element.getAttribute('aria-label') === target.label
                  : element.textContent?.trim() === target.text;
        if (
            active instanceof HTMLElement &&
            active !== document.body &&
            !active.closest('[role="dialog"]') &&
            !matchesLauncher(active)
        ) {
            stop();
            return;
        }
        const element = target.element.isConnected
            ? target.element
            : Array.from(document.querySelectorAll('button,a,[role="button"]')).find(
                  (candidate) =>
                      candidate instanceof HTMLElement &&
                      (target.id
                          ? candidate.id === target.id
                          : target.label
                            ? candidate.getAttribute('aria-label') === target.label
                            : candidate.textContent?.trim() === target.text),
              );
        const topDialog = Array.from(document.querySelectorAll('[role="dialog"]')).at(-1);
        if (topDialog && (!(element instanceof HTMLElement) || !topDialog.contains(element))) {
            if (topDialog instanceof HTMLElement && !topDialog.contains(document.activeElement))
                topDialog.focus();
            return;
        }
        if (
            !(element instanceof HTMLElement) ||
            element.matches(':disabled') ||
            element.getClientRects().length === 0
        )
            return;
        if (document.activeElement !== element) element.focus();
    };
    const observer = new MutationObserver(attempt);
    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'disabled'],
    });
    document.addEventListener('keydown', stop, true);
    document.addEventListener('pointerdown', stop, true);
    const timer = setTimeout(stop, FOCUS_RESTORE_TIMEOUT_MS);
    queueMicrotask(attempt);
    return stop;
}

function activeLauncher(): DialogLauncher | null {
    return document.activeElement instanceof HTMLElement && document.activeElement !== document.body
        ? snapshot(document.activeElement)
        : null;
}

/** Restore remounted table launchers as well as still-connected nested dialog controls. */
export function useDialogFocusRestoration(active = true) {
    const context = useContext(DialogLauncherContext);
    const launcher = useRef<DialogLauncher | null>(null);
    const cancelRestore = useRef<(() => void) | undefined>(undefined);
    const [launchSnapshot, setLaunchSnapshot] = useState(() => (active ? activeLauncher() : null));
    const [previousActive, setPreviousActive] = useState(active);
    if (previousActive !== active) {
        setPreviousActive(active);
        setLaunchSnapshot(active ? activeLauncher() : null);
    }
    useLayoutEffect(() => {
        if (active && !launcher.current) launcher.current = context?.current ?? launchSnapshot;
    }, [active, context, launchSnapshot]);
    useEffect(() => {
        if (!active) {
            launcher.current = null;
            return;
        }
        cancelRestore.current?.();
        const target = launcher.current;
        return () => {
            if (target) cancelRestore.current = restoreLauncher(target);
        };
    }, [active]);
}
