import { preserveDialogForPopup, useDialogFocusRestoration } from './dialogFocus.js';
import { DialogFooterContext } from './DialogFooter.js';
import {
    createContext,
    forwardRef,
    useCallback,
    useMemo,
    useContext,
    useEffect,
    useId,
    useState,
    type ReactNode,
    type ComponentPropsWithoutRef,
} from 'react';
import ModalModule from '#bootstrap/Modal';
const Modal = ModalModule.default ?? ModalModule;
import { DetailBreadcrumbContext } from './detailBreadcrumbs.js';

type BlockNavigation = (key: string, blocked: boolean) => void;
const registerFooter = () => {};
const NavigationContext = createContext<BlockNavigation | undefined>(undefined);

/** Page chrome is redundant when the containing dialog owns its title and Close action. */
export function DetailPageBack({
    children,
    preserve = false,
}: Readonly<{ children: ReactNode; preserve?: boolean }>) {
    const inDialog = useContext(NavigationContext) !== undefined;
    return inDialog && !preserve ? null : children;
}

export const DetailPageHeading = forwardRef<
    HTMLHeadingElement,
    ComponentPropsWithoutRef<'h2'> & { level?: 'h2' | 'h3' }
>(function DetailPageHeading({ level: Heading = 'h2', className, ...props }, ref) {
    const inDialog = useContext(NavigationContext) !== undefined;
    return (
        <Heading
            {...props}
            ref={ref}
            className={[className, inDialog ? 'visually-hidden' : undefined]
                .filter(Boolean)
                .join(' ')}
        />
    );
});

/** Nested workflows keep their existing navigation/recovery boundary inside a detail dialog. */
export function useDetailDialogNavigationBlock(blocked: boolean) {
    const register = useContext(NavigationContext);
    const key = useId();
    useEffect(() => {
        register?.(key, blocked);
        return () => register?.(key, false);
    }, [register, key, blocked]);
}

export function HistoryDetailDialog({
    title,
    children,
    onClose,
    closeDisabled = false,
}: Readonly<{
    title: string;
    children: ReactNode;
    onClose: () => void;
    closeDisabled?: boolean;
}>) {
    useDialogFocusRestoration(true);
    const id = useId();
    const [footer, setFooter] = useState<HTMLDivElement | null>(null);
    const [blocks, setBlocks] = useState<ReadonlySet<string>>(new Set());
    const register = useCallback<BlockNavigation>((key, blocked) => {
        setBlocks((current) => {
            if (current.has(key) === blocked) return current;
            const next = new Set(current);
            if (blocked) next.add(key);
            else next.delete(key);
            return next;
        });
    }, []);
    const footerContext = useMemo(() => ({ target: footer, register: registerFooter }), [footer]);
    const blocked = closeDisabled || blocks.size > 0;
    useDetailDialogNavigationBlock(blocked);
    return (
        <NavigationContext.Provider value={register}>
            <Modal
                onEscapeKeyDown={preserveDialogForPopup}
                className="history-detail-dialog"
                show
                restoreFocus={false}
                size="xl"
                scrollable
                backdrop="static"
                keyboard={!blocked}
                onHide={() => {
                    if (!blocked) onClose();
                }}
                aria-labelledby={id}
            >
                <Modal.Header>
                    <Modal.Title id={id}>{title}</Modal.Title>
                </Modal.Header>
                <DialogFooterContext.Provider value={footerContext}>
                    <Modal.Body>
                        <DetailBreadcrumbContext.Provider value={undefined}>
                            {children}
                        </DetailBreadcrumbContext.Provider>
                    </Modal.Body>
                    <Modal.Footer ref={setFooter} className="dialog-owned-footer">
                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            disabled={blocked}
                            onClick={onClose}
                        >
                            Close
                        </button>
                    </Modal.Footer>
                </DialogFooterContext.Provider>
            </Modal>
        </NavigationContext.Provider>
    );
}
