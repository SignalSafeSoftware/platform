import { createContext, useContext, type ReactNode } from 'react';
import { TableThemeContext } from '@signalsafe/data-table/TableThemeProvider';
import { tableThemeStyle } from '@signalsafe/data-table/theme';
import { IconButton, type IconButtonProps } from '@signalsafe/data-table/IconButton';
import '@signalsafe/data-table/theme.css';

export const PropertyHeaderActionContext = createContext(false);

/** Reuse the table toolbar's icons, grouping, tooltips and keyboard behavior in record details. */
export function DetailActionGroup({
    label,
    children,
    align,
    inline = false,
}: Readonly<{ label: string; children: ReactNode; align?: 'end'; inline?: boolean }>) {
    const theme = useContext(TableThemeContext);
    const inHeader = useContext(PropertyHeaderActionContext);
    if (inHeader) return children;
    return (
        <div
            className={`signalsafe-data-table ${inline ? 'mb-0 flex-shrink-0' : 'mb-3'}${align === 'end' ? ' text-end' : ''}`}
            style={{ ...tableThemeStyle(theme), ...(inline ? { containerType: 'normal' } : {}) }}
        >
            <div
                className="data-table-tools data-table-button-group"
                role="group"
                aria-label={label}
            >
                {children}
            </div>
        </div>
    );
}

export function DetailActionButton(props: Readonly<IconButtonProps>) {
    const inHeader = useContext(PropertyHeaderActionContext);
    const button = <IconButton {...props} />;
    return inHeader ? <span className="property-edit-action">{button}</span> : button;
}
