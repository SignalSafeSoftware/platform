import { preserveDialogForPopup, useDialogFocusRestoration } from './dialogFocus.js';
import { useCallback, useMemo, useId, useState, type ReactNode } from 'react';
import { DialogFooterContext } from './DialogFooter.js';
import ModalModule from '#bootstrap/Modal';
const Modal = ModalModule.default ?? ModalModule;

/** Editor-owned actions retain cancellation, pending-command and draft recovery policy. */
export function EditorDialog({
    title,
    children,
}: Readonly<{ title: string; children: ReactNode }>) {
    useDialogFocusRestoration(true);
    const id = useId();
    const [target, setTarget] = useState<HTMLDivElement | null>(null);
    const [footers, setFooters] = useState<ReadonlySet<string>>(new Set());
    const register = useCallback((key: string, active: boolean) => {
        setFooters((current) => {
            if (current.has(key) === active) return current;
            const next = new Set(current);
            if (active) next.add(key);
            else next.delete(key);
            return next;
        });
    }, []);
    const footerContext = useMemo(() => ({ target, register }), [target, register]);
    return (
        <Modal
            onEscapeKeyDown={preserveDialogForPopup}
            className="editor-dialog"
            restoreFocus={false}
            show
            size="xl"
            scrollable
            backdrop="static"
            keyboard={false}
            aria-labelledby={id}
        >
            <Modal.Header className="visually-hidden">
                <Modal.Title id={id}>{title}</Modal.Title>
            </Modal.Header>
            <DialogFooterContext.Provider value={footerContext}>
                <Modal.Body>{children}</Modal.Body>
                <Modal.Footer
                    ref={setTarget}
                    className={`dialog-owned-footer${footers.size === 0 ? ' d-none' : ''}`}
                />
            </DialogFooterContext.Provider>
        </Modal>
    );
}
