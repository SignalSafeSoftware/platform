/** Host-controlled user/invitation form; no API, permissions or navigation ownership. */
import type { ChangeEvent, FocusEvent, FormEvent, ReactNode } from 'react';
import AlertModule from 'react-bootstrap/cjs/Alert.js';
import ButtonModule from 'react-bootstrap/cjs/Button.js';
import FormModule from 'react-bootstrap/cjs/Form.js';
import { useId } from 'react';
import { DepartmentSelect } from './DepartmentForm.js';
// Normalize the declared default wrapper and native CommonJS default.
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
type FeedbackField = 'email' | 'first_name' | 'last_name' | 'status';
export interface MemberFormBinding {
    values: MemberFormValues;
    errors: Partial<Record<FeedbackField, string>>;
    touched: Partial<Record<FeedbackField, boolean>>;
    isSubmitting: boolean;
    handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
    handleChange: (
        event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => void;
    handleBlur: (
        event: FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => void;
}
export interface MemberFormProps {
    formik: MemberFormBinding;
    mode: 'create' | 'edit-user' | 'edit-invite';
    departments: readonly { id: number | string; name: string }[];
    showDetails?: boolean;
    departmentField?: ReactNode;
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
    departments,
    showDetails,
    departmentField,
    areaOptions,
    activeStatus,
    inactiveStatus,
    statusMessage,
    onAreaChange,
    onCancel,
}: Readonly<MemberFormProps>) {
    const id = useId();
    return (
        <Form onSubmit={formik.handleSubmit}>
            <Form.Group className="mb-3" controlId={`${id}-email`}>
                <Form.Label>
                    Email {mode === 'create' && <span className="text-danger">*</span>}
                </Form.Label>
                <Form.Control
                    type="email"
                    name="email"
                    disabled={formik.isSubmitting}
                    value={formik.values.email}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    isInvalid={Boolean(formik.touched.email && !!formik.errors.email)}
                    placeholder="e.g. colleague@example.com"
                    readOnly={mode === 'edit-user'}
                />
                {formik.touched.email && formik.errors.email && (
                    <Form.Control.Feedback type="invalid">
                        {formik.errors.email}
                    </Form.Control.Feedback>
                )}
                {mode === 'create' && (
                    <Form.Text className="text-muted">
                        Send an invite to this email address.
                    </Form.Text>
                )}
            </Form.Group>

            <Form.Group className="mb-3" controlId={`${id}-first_name`}>
                <Form.Label>First name</Form.Label>
                <Form.Control
                    type="text"
                    name="first_name"
                    disabled={formik.isSubmitting}
                    value={formik.values.first_name}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    isInvalid={Boolean(formik.touched.first_name && !!formik.errors.first_name)}
                    placeholder="First name"
                    readOnly={mode === 'edit-user'}
                />
                {mode !== 'edit-invite' &&
                    formik.touched.first_name &&
                    formik.errors.first_name && (
                        <Form.Control.Feedback type="invalid">
                            {formik.errors.first_name}
                        </Form.Control.Feedback>
                    )}
            </Form.Group>

            <Form.Group className="mb-3" controlId={`${id}-last_name`}>
                <Form.Label>Last name</Form.Label>
                <Form.Control
                    type="text"
                    name="last_name"
                    disabled={formik.isSubmitting}
                    value={formik.values.last_name}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    isInvalid={Boolean(formik.touched.last_name && !!formik.errors.last_name)}
                    placeholder="Last name"
                    readOnly={mode === 'edit-user'}
                />
                {mode !== 'edit-invite' && formik.touched.last_name && formik.errors.last_name && (
                    <Form.Control.Feedback type="invalid">
                        {formik.errors.last_name}
                    </Form.Control.Feedback>
                )}
            </Form.Group>

            {(showDetails ?? mode === 'edit-user') && (
                <>
                    <Form.Group className="mb-3" controlId={`${id}-title`}>
                        <Form.Label>Title</Form.Label>
                        <Form.Control
                            type="text"
                            name="title"
                            disabled={formik.isSubmitting}
                            value={formik.values.title ?? ''}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            placeholder="e.g. Accounts Payable Manager"
                        />
                        <Form.Text className="text-muted">
                            Optional. Used later for assignment rules and reporting.
                        </Form.Text>
                    </Form.Group>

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
                            <Form.Text className="text-muted">
                                Manage departments under <strong>Manage Users → Departments</strong>
                                .
                            </Form.Text>
                        </DepartmentSelect>
                    )}
                </>
            )}

            <Form.Group className="mb-3" controlId={`${id}-status`}>
                <Form.Label>Status</Form.Label>
                <Form.Select
                    name="status"
                    disabled={formik.isSubmitting}
                    value={formik.values.status}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    isInvalid={Boolean(formik.touched.status && !!formik.errors.status)}
                >
                    <option value={activeStatus}>Active</option>
                    <option value={inactiveStatus}>Inactive</option>
                </Form.Select>
                {mode !== 'edit-invite' && formik.touched.status && formik.errors.status && (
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
                            onChange={(e) => {
                                const newArea = e.target.checked
                                    ? [...formik.values.area, value]
                                    : formik.values.area.filter((a) => a !== value);
                                onAreaChange(newArea);
                            }}
                        />
                    ))}
                </div>
            </fieldset>

            {statusMessage && (
                <Alert variant="danger" className="mb-3">
                    {statusMessage}
                </Alert>
            )}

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
        </Form>
    );
}
