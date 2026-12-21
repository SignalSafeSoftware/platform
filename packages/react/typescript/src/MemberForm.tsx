/** Controlled invitation fields; hosts own wizard state, actions, policy and transport. */
import type { ChangeEvent, FocusEvent, SyntheticEvent, ReactNode } from 'react';
import AlertModule from '#bootstrap/Alert';
import ButtonModule from '#bootstrap/Button';
import FormModule from '#bootstrap/Form';
import { useId } from 'react';
import { DepartmentSelect } from './DepartmentForm.js';
const Alert = AlertModule.default ?? AlertModule;
const Button = ButtonModule.default ?? ButtonModule;
const Form = FormModule.default ?? FormModule;

export interface MemberFormValues {
    email: string;
    first_name: string;
    last_name: string;
    status: string;
    area: string[];
    title?: string;
    department?: number | string;
}
type TextField = 'email' | 'first_name' | 'last_name' | 'title';
type FeedbackField = TextField | 'status';
export interface MemberFormBinding {
    values: MemberFormValues;
    errors: Partial<Record<FeedbackField, string>>;
    touched: Partial<Record<FeedbackField, boolean>>;
    isSubmitting: boolean;
    handleSubmit: (event: SyntheticEvent<HTMLFormElement>) => void;
    handleChange: (
        event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => void;
    handleBlur: (
        event: FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => void;
}
export interface MemberFormProps {
    formik: MemberFormBinding;
    mode: 'create' | 'edit-invite';
    section?: 'all' | 'personal' | 'membership';
    departments: readonly { id: number | string; name: string }[];
    departmentField?: ReactNode;
    titleHelp?: ReactNode;
    departmentHelp?: ReactNode;
    actions?: ReactNode;
    areaOptions: readonly { value: string; label: string }[];
    activeStatus: string;
    inactiveStatus: string;
    statusMessage: ReactNode;
    onAreaChange: (area: string[]) => void;
    onCancel: () => void;
}
export function MemberForm({
    formik,
    mode,
    section = 'all',
    departments,
    departmentField,
    titleHelp,
    departmentHelp,
    actions,
    areaOptions,
    activeStatus,
    inactiveStatus,
    statusMessage,
    onAreaChange,
    onCancel,
}: Readonly<MemberFormProps>) {
    const id = useId();
    const fields: readonly { name: TextField; label: string }[] = [
        { name: 'email', label: 'Email' },
        { name: 'first_name', label: 'First name' },
        { name: 'last_name', label: 'Last name' },
        { name: 'title', label: 'Title' },
    ];
    return (
        <Form onSubmit={formik.handleSubmit}>
            {section !== 'membership' &&
                fields.map(({ name, label }) => (
                    <Form.Group className="mb-3" key={name} controlId={`${id}-${name}`}>
                        <Form.Label>
                            {label}
                            {name === 'email' && mode === 'create' && (
                                <span className="text-danger"> *</span>
                            )}
                        </Form.Label>
                        <Form.Control
                            type={name === 'email' ? 'email' : 'text'}
                            name={name}
                            disabled={formik.isSubmitting}
                            value={formik.values[name] ?? ''}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            isInvalid={Boolean(formik.touched[name] && formik.errors[name])}
                        />
                        {formik.touched[name] && formik.errors[name] && (
                            <Form.Control.Feedback type="invalid">
                                {formik.errors[name]}
                            </Form.Control.Feedback>
                        )}
                        {name === 'email' && mode === 'create' && (
                            <Form.Text className="text-muted">
                                Send an invite to this email address.
                            </Form.Text>
                        )}
                        {name === 'title' && titleHelp}
                    </Form.Group>
                ))}
            {section !== 'personal' && (
                <>
                    {departmentField ?? (
                        <DepartmentSelect
                            id={`${id}-department`}
                            name="department"
                            value={formik.values.department ?? ''}
                            disabled={formik.isSubmitting}
                            departments={departments}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                        >
                            {departmentHelp}
                        </DepartmentSelect>
                    )}
                    <Form.Group className="mb-3" controlId={`${id}-status`}>
                        <Form.Label>Status</Form.Label>
                        <Form.Select
                            name="status"
                            disabled={formik.isSubmitting}
                            value={formik.values.status}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            isInvalid={Boolean(formik.touched.status && formik.errors.status)}
                        >
                            <option value={activeStatus}>Active</option>
                            <option value={inactiveStatus}>Inactive</option>
                        </Form.Select>
                        {formik.touched.status && formik.errors.status && (
                            <Form.Control.Feedback type="invalid">
                                {formik.errors.status}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                    <fieldset className="mb-3">
                        <legend className="col-form-label pt-0">Area</legend>
                        <div>
                            {areaOptions.map(({ value, label }) => (
                                <Form.Check
                                    key={value}
                                    id={`${id}-area-${value}`}
                                    disabled={formik.isSubmitting}
                                    type="checkbox"
                                    label={label}
                                    checked={formik.values.area.includes(value)}
                                    onChange={(event) =>
                                        onAreaChange(
                                            event.target.checked
                                                ? [...formik.values.area, value]
                                                : formik.values.area.filter(
                                                      (area) => area !== value,
                                                  ),
                                        )
                                    }
                                />
                            ))}
                        </div>
                    </fieldset>
                </>
            )}
            {statusMessage && (
                <Alert variant="danger" className="mb-3">
                    {statusMessage}
                </Alert>
            )}
            {actions === undefined ? (
                <div className="d-flex flex-wrap gap-2">
                    <Button type="submit" variant="primary" disabled={formik.isSubmitting}>
                        {formik.isSubmitting ? 'Saving…' : 'Save'}
                    </Button>
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={onCancel}
                        disabled={formik.isSubmitting}
                    >
                        Cancel
                    </Button>
                </div>
            ) : (
                actions
            )}
        </Form>
    );
}
