/**
 * Change password form section. Used by ProfilePage; form state and submit logic remain in the page.
 */
import AlertModule from 'react-bootstrap/cjs/Alert.js';
import ButtonModule from 'react-bootstrap/cjs/Button.js';
import CardModule from 'react-bootstrap/cjs/Card.js';
import FormModule from 'react-bootstrap/cjs/Form.js';
import { useId } from 'react';
import type { ChangeEvent, FocusEvent, FormEvent, ReactNode } from 'react';

// Normalize the declared default wrapper and native CommonJS default.
const Alert = AlertModule.default ?? AlertModule;
const Button = ButtonModule.default ?? ButtonModule;
const Card = CardModule.default ?? CardModule;
const Form = FormModule.default ?? FormModule;

export interface PasswordFormValues {
    current_password: string;
    new_password: string;
    confirm_password: string;
}

export interface PasswordFormBinding {
    values: PasswordFormValues;
    errors: Partial<Record<keyof PasswordFormValues, string>>;
    touched: Partial<Record<keyof PasswordFormValues, boolean>>;
    status?: ReactNode;
    isSubmitting: boolean;
    handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
    handleChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    handleBlur: (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}
export interface PasswordFormSectionProps {
    formik: PasswordFormBinding;
}

export function PasswordFormSection({ formik }: Readonly<PasswordFormSectionProps>) {
    const id = useId();
    return (
        <Card className="mb-4">
            <Card.Header>
                <Card.Title className="mb-0">Change Password</Card.Title>
            </Card.Header>
            <Card.Body>
                {formik.status && (
                    <Alert variant="danger" className="mb-3">
                        {formik.status}
                    </Alert>
                )}
                <Form onSubmit={formik.handleSubmit}>
                    <Form.Group className="mb-3" controlId={`${id}-current`}>
                        <Form.Label>Current Password</Form.Label>
                        <Form.Control
                            type="password"
                            name="current_password"
                            autoComplete="current-password"
                            disabled={formik.isSubmitting}
                            value={formik.values.current_password}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            isInvalid={Boolean(
                                formik.touched.current_password && !!formik.errors.current_password,
                            )}
                            required
                        />
                        {formik.touched.current_password && formik.errors.current_password && (
                            <Form.Control.Feedback type="invalid">
                                {formik.errors.current_password}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                    <Form.Group className="mb-3" controlId={`${id}-new`}>
                        <Form.Label>New Password</Form.Label>
                        <Form.Control
                            type="password"
                            name="new_password"
                            autoComplete="new-password"
                            disabled={formik.isSubmitting}
                            value={formik.values.new_password}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            isInvalid={Boolean(
                                formik.touched.new_password && !!formik.errors.new_password,
                            )}
                            required
                        />
                        {formik.touched.new_password && formik.errors.new_password && (
                            <Form.Control.Feedback type="invalid">
                                {formik.errors.new_password}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                    <Form.Group className="mb-3" controlId={`${id}-confirm`}>
                        <Form.Label>Confirm New Password</Form.Label>
                        <Form.Control
                            type="password"
                            name="confirm_password"
                            autoComplete="new-password"
                            disabled={formik.isSubmitting}
                            value={formik.values.confirm_password}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            isInvalid={Boolean(
                                formik.touched.confirm_password && !!formik.errors.confirm_password,
                            )}
                            required
                        />
                        {formik.touched.confirm_password && formik.errors.confirm_password && (
                            <Form.Control.Feedback type="invalid">
                                {formik.errors.confirm_password}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                    <Button variant="primary" type="submit" disabled={formik.isSubmitting}>
                        {formik.isSubmitting ? 'Changing Password...' : 'Change Password'}
                    </Button>
                </Form>
            </Card.Body>
        </Card>
    );
}
