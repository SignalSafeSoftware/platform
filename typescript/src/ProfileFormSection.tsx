/**
 * Profile information form section (username, email, name, phone).
 * Used by ProfilePage; form state and submit logic remain in the page.
 */
import ButtonModule from 'react-bootstrap/cjs/Button.js';
import CardModule from 'react-bootstrap/cjs/Card.js';
import FormModule from 'react-bootstrap/cjs/Form.js';
import { useId } from 'react';
import type { ReactNode, ChangeEvent, FocusEvent, FormEvent } from 'react';
import type { ProfileFormValues } from '@signalsafe/platform-core/profiles';
// Normalize the declared default wrapper and native CommonJS default.
const Button = ButtonModule.default ?? ButtonModule;
const Card = CardModule.default ?? CardModule;
const Form = FormModule.default ?? FormModule;

export interface ProfileFormBinding {
    values: ProfileFormValues;
    errors: Partial<Record<keyof ProfileFormValues, string>>;
    touched: Partial<Record<keyof ProfileFormValues, boolean>>;
    isSubmitting: boolean;
    handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
    handleChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    handleBlur: (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

export interface ProfileFormSectionProps {
    formik: ProfileFormBinding;
    cancelAction: ReactNode;
    phoneField?: ReactNode;
}

export function ProfileFormSection({
    formik,
    cancelAction,
    phoneField,
}: Readonly<ProfileFormSectionProps>) {
    const id = useId();
    return (
        <Card className="mb-4">
            <Card.Header>
                <Card.Title className="mb-0">Profile Information</Card.Title>
            </Card.Header>
            <Card.Body>
                <Form onSubmit={formik.handleSubmit}>
                    <Form.Group className="mb-3" controlId={`${id}-username`}>
                        <Form.Label>Username</Form.Label>
                        <Form.Control
                            type="text"
                            autoComplete="username"
                            name="username"
                            disabled={formik.isSubmitting}
                            value={formik.values.username}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            isInvalid={Boolean(formik.touched.username && !!formik.errors.username)}
                            required
                        />
                        {formik.touched.username && formik.errors.username && (
                            <Form.Control.Feedback type="invalid">
                                {formik.errors.username}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                    <Form.Group className="mb-3" controlId={`${id}-email`}>
                        <Form.Label>Email</Form.Label>
                        <Form.Control
                            type="email"
                            autoComplete="email"
                            name="email"
                            disabled={formik.isSubmitting}
                            value={formik.values.email}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            isInvalid={Boolean(formik.touched.email && !!formik.errors.email)}
                            required
                        />
                        {formik.touched.email && formik.errors.email && (
                            <Form.Control.Feedback type="invalid">
                                {formik.errors.email}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                    <Form.Group className="mb-3" controlId={`${id}-first_name`}>
                        <Form.Label>First Name</Form.Label>
                        <Form.Control
                            type="text"
                            name="first_name"
                            disabled={formik.isSubmitting}
                            value={formik.values.first_name}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            isInvalid={Boolean(
                                formik.touched.first_name && !!formik.errors.first_name,
                            )}
                        />
                        {formik.touched.first_name && formik.errors.first_name && (
                            <Form.Control.Feedback type="invalid">
                                {formik.errors.first_name}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                    <Form.Group className="mb-3" controlId={`${id}-last_name`}>
                        <Form.Label>Last Name</Form.Label>
                        <Form.Control
                            type="text"
                            name="last_name"
                            disabled={formik.isSubmitting}
                            value={formik.values.last_name}
                            onChange={formik.handleChange}
                            onBlur={formik.handleBlur}
                            isInvalid={Boolean(
                                formik.touched.last_name && !!formik.errors.last_name,
                            )}
                        />
                        {formik.touched.last_name && formik.errors.last_name && (
                            <Form.Control.Feedback type="invalid">
                                {formik.errors.last_name}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                    <Form.Group className="mb-3" controlId={`${id}-phone_number`}>
                        <Form.Label>Phone Number</Form.Label>
                        {phoneField ?? (
                            <Form.Control
                                type="text"
                                name="phone_number"
                                disabled={formik.isSubmitting}
                                value={formik.values.phone_number}
                                onChange={formik.handleChange}
                                onBlur={formik.handleBlur}
                                isInvalid={Boolean(
                                    formik.touched.phone_number && !!formik.errors.phone_number,
                                )}
                            />
                        )}
                        {formik.touched.phone_number && formik.errors.phone_number && (
                            <Form.Control.Feedback type="invalid">
                                {formik.errors.phone_number}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                    <div className="d-flex flex-wrap gap-2">
                        <Button variant="primary" type="submit" disabled={formik.isSubmitting}>
                            {formik.isSubmitting ? 'Saving…' : 'Save Profile'}
                        </Button>
                        {cancelAction}
                    </div>
                </Form>
            </Card.Body>
        </Card>
    );
}
