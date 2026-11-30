import {
    Children,
    cloneElement,
    createContext,
    isValidElement,
    useContext,
    useEffect,
    useId,
    type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import './DialogFooter.css';

type FooterContext = Readonly<{
    target: HTMLElement | null;
    register: (id: string, active: boolean) => void;
}>;
export const DialogFooterContext = createContext<FooterContext | undefined>(undefined);

/** Keep explicit form ownership when action controls render outside the form DOM subtree. */
function ownedActions(children: ReactNode, formId: string | undefined): ReactNode {
    return Children.map(children, (child) => {
        if (!isValidElement<{ children?: ReactNode; form?: string }>(child)) return child;
        const contents =
            child.props.children === undefined
                ? undefined
                : ownedActions(child.props.children, formId);
        if (child.type === 'button' && formId)
            return cloneElement(child, { form: child.props.form ?? formId }, contents);
        return contents === undefined ? child : cloneElement(child, undefined, contents);
    });
}

/** A real modal footer in an editor, with an in-flow fallback for standalone forms. */
export function DialogFooter({
    children,
    formId,
    disabled = false,
    portal = true,
}: Readonly<{ children: ReactNode; formId?: string; disabled?: boolean; portal?: boolean }>) {
    const context = useContext(DialogFooterContext);
    const id = useId();
    const register = portal ? context?.register : undefined;
    useEffect(() => {
        register?.(id, true);
        return () => register?.(id, false);
    }, [register, id]);
    const actions = (
        <fieldset disabled={disabled} className="dialog-footer-actions">
            {ownedActions(children, formId)}
        </fieldset>
    );
    if (!portal) return <div className="d-flex flex-wrap gap-2 mt-3">{actions}</div>;
    if (!context) return actions;
    return context.target ? createPortal(actions, context.target) : null;
}
