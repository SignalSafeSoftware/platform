import { useLayoutEffect, useEffect, useRef, type RefObject } from 'react';

/** Restore focus after an asynchronously rendered package row action becomes available. */
export function useTableActionFocus(
    root: RefObject<HTMLElement | null>,
    label: string | undefined | (() => string | undefined),
    onRestored: () => void,
) {
    const restored = useRef(onRestored);
    useLayoutEffect(() => {
        restored.current = onRestored;
    });
    useEffect(() => {
        const element = root.current;
        const targetLabel = typeof label === 'function' ? label() : label;
        if (!element || targetLabel === undefined) return;
        const focus = () => {
            const button = Array.from(
                element.querySelectorAll<HTMLButtonElement | HTMLAnchorElement>(
                    'button[aria-label], a[href][aria-label]',
                ),
            ).find((candidate) => candidate.getAttribute('aria-label') === targetLabel);
            if (
                !button ||
                button.matches(':disabled, [aria-disabled="true"]') ||
                button.closest('[hidden]')
            )
                return;
            button.focus();
            if (document.activeElement !== button) return;
            observer.disconnect();
            restored.current();
        };
        const observer = new MutationObserver(focus);
        observer.observe(element, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['disabled', 'hidden', 'href', 'aria-disabled'],
        });
        focus();
        return () => observer.disconnect();
    }, [root, label]);
}
