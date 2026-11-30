import type { ReactNode } from 'react';
import type { IconName } from '@signalsafe/data-table/configuration';
import { IconButton } from '@signalsafe/data-table/IconButton';
import '@signalsafe/data-table/theme.css';
import './PropertyTable.css';
import { PropertyHeaderActionContext } from './DetailActionGroup.js';

export interface PropertyEditAction {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    reason?: string;
}

export interface PropertyHeaderAction extends PropertyEditAction {
    icon: IconName;
}

function PropertyActionButton(props: Readonly<PropertyHeaderAction>) {
    return (
        <span className="property-edit-action">
            <IconButton {...props} />
        </span>
    );
}

/** Field/value details, separate from pageable record tables. */
export function PropertyTable({
    title,
    actions,
    headerActions,
    edit,
    children,
    className = '',
}: Readonly<{
    title: string;
    actions?: readonly PropertyHeaderAction[];
    headerActions?: ReactNode;
    edit?: PropertyEditAction;
    children: ReactNode;
    className?: string;
}>) {
    return (
        <div className={`property-table table-responsive mb-4 ${className}`}>
            <table className="table table-striped mb-0" aria-label={title}>
                <colgroup>
                    <col className="property-table-label-column" />
                    <col />
                </colgroup>
                <thead>
                    <tr>
                        <th colSpan={2} scope="colgroup">
                            <div className="property-table-header d-flex align-items-center justify-content-between gap-3">
                                <span>{title}</span>
                                {(edit || headerActions || (actions?.length ?? 0) > 0) && (
                                    <div
                                        className="btn-group property-table-actions"
                                        role="group"
                                        aria-label={`${title} actions`}
                                    >
                                        <PropertyHeaderActionContext.Provider value={true}>
                                            {headerActions}
                                        </PropertyHeaderActionContext.Provider>
                                        {actions?.map((action) => (
                                            <PropertyActionButton key={action.label} {...action} />
                                        ))}
                                        {edit && <PropertyActionButton icon="edit" {...edit} />}
                                    </div>
                                )}
                            </div>
                        </th>
                    </tr>
                </thead>
                <tbody>{children}</tbody>
            </table>
        </div>
    );
}

export function PropertyRow({
    label,
    children,
    actions,
}: Readonly<{ label: ReactNode; children: ReactNode; actions?: readonly PropertyHeaderAction[] }>) {
    return (
        <tr>
            <th scope="row">{label}</th>
            <td className="text-break">
                {(actions?.length ?? 0) > 0 ? (
                    <div className="d-flex align-items-center gap-2">
                        <span>{children}</span>
                        <span className="signalsafe-data-table">
                            <span
                                className="data-table-row-actions"
                                role="group"
                                aria-label={`${typeof label === 'string' ? label : 'Field'} actions`}
                            >
                                {actions?.map((action) => (
                                    <IconButton key={action.label} {...action} />
                                ))}
                            </span>
                        </span>
                    </div>
                ) : (
                    children
                )}
            </td>
        </tr>
    );
}
