/** Controlled department editing; validation and persistence stay with the host. */
import { useId, type ChangeEventHandler, type FocusEventHandler, type ReactNode } from 'react';
import ButtonModule from 'react-bootstrap/cjs/Button.js';
import FormModule from 'react-bootstrap/cjs/Form.js';
// Normalize the declared default wrapper and native CommonJS default.
const Button = ButtonModule.default ?? ButtonModule;
const Form = FormModule.default ?? FormModule;

export interface DepartmentFormValues {
    name: string;
    external_id: string;
}
export interface DepartmentFormProps {
    form: DepartmentFormValues;
    busy: boolean;
    onChange: (values: DepartmentFormValues) => void;
    onSave: () => void;
    onCancel: () => void;
}
export function DepartmentForm({
    form,
    busy,
    onChange,
    onSave,
    onCancel,
}: Readonly<DepartmentFormProps>) {
    const identity = useId();
    return (
        <Form
            onSubmit={(e) => {
                e.preventDefault();
                onSave();
            }}
        >
            <Form.Group className="mb-2" controlId={`${identity}-name`}>
                <Form.Label>Name</Form.Label>
                <Form.Control
                    value={form.name ?? ''}
                    onChange={(e) => onChange({ ...form, name: e.target.value })}
                    placeholder="e.g. Finance"
                    disabled={busy}
                />
            </Form.Group>
            <Form.Group className="mb-3" controlId={`${identity}-external-id`}>
                <Form.Label>External ID (optional)</Form.Label>
                <Form.Control
                    value={form.external_id ?? ''}
                    onChange={(e) => onChange({ ...form, external_id: e.target.value })}
                    placeholder="e.g. dept_123"
                    disabled={busy}
                />
            </Form.Group>
            <div className="d-flex flex-wrap gap-2">
                <Button
                    variant="primary"
                    type="submit"
                    disabled={busy || !(form.name ?? '').trim()}
                >
                    Save
                </Button>
                <Button variant="secondary" type="button" disabled={busy} onClick={onCancel}>
                    Cancel
                </Button>
            </div>
        </Form>
    );
}

export interface DepartmentSelectProps {
    id?: string;
    name?: string;
    value: string | number;
    departments: readonly { id: string | number; name: string; disabled?: boolean }[];
    disabled?: boolean;
    onChange: ChangeEventHandler<HTMLSelectElement>;
    onBlur?: FocusEventHandler<HTMLSelectElement>;
    children?: ReactNode;
}

/** Host-supplied local identities remain opaque; numeric legacy values are preserved. */
export function DepartmentSelect({
    id,
    name = 'department',
    value,
    departments,
    disabled,
    onChange,
    onBlur,
    children,
}: Readonly<DepartmentSelectProps>) {
    const generated = useId();
    return (
        <Form.Group className="mb-3" controlId={id ?? `${generated}-department`}>
            <Form.Label>Department</Form.Label>
            <Form.Select
                name={name}
                value={value}
                disabled={disabled}
                onChange={onChange}
                onBlur={onBlur}
            >
                <option value="">(none)</option>
                {departments.map((department) => (
                    <option
                        key={department.id}
                        value={department.id}
                        disabled={department.disabled}
                    >
                        {department.name}
                    </option>
                ))}
            </Form.Select>
            {children}
        </Form.Group>
    );
}
