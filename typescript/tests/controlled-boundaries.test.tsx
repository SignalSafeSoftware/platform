// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { DepartmentForm, type DepartmentFormValues } from '../src/DepartmentForm.js';
import { MemberForm, type MemberFormBinding, type MemberFormProps } from '../src/MemberForm.js';

afterEach(cleanup);
const mount = render;
function member(): MemberFormBinding {
    return {
        values: {
            email: 'user@example.test',
            first_name: 'First',
            last_name: 'Last',
            status: 'active',
            area: ['owner'],
        },
        errors: {},
        touched: {},
        isSubmitting: false,
        handleSubmit: vi.fn(),
        handleChange: vi.fn(),
        handleBlur: vi.fn(),
    };
}
function memberProps(formik: MemberFormBinding): MemberFormProps {
    return {
        formik,
        mode: 'edit-invite',
        departments: [{ id: 'department', name: 'Finance' }],
        areaOptions: [
            { value: 'owner', label: 'Owner' },
            { value: 'employee', label: 'Employee' },
        ],
        activeStatus: 'active',
        inactiveStatus: 'inactive',
        statusMessage: '',
        onAreaChange: vi.fn(),
        onCancel: vi.fn(),
    };
}
it('delegates department changes and submission without mutating host form state', async () => {
    const form = { name: 'Finance', external_id: 'finance' };
    const onChange = vi.fn();
    const onSave = vi.fn();
    const onCancel = vi.fn();
    const view = await mount(
        <DepartmentForm
            form={form}
            busy={false}
            onChange={onChange}
            onSave={onSave}
            onCancel={onCancel}
        />,
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), {
        target: { value: 'Operations' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'External ID (optional)' }), {
        target: { value: 'ops' },
    });
    expect(onChange.mock.calls).toEqual([
        [{ ...form, name: 'Operations' }],
        [{ ...form, external_id: 'ops' }],
    ]);
    expect(form).toEqual({ name: 'Finance', external_id: 'finance' });
    const formElement = view.container.querySelector('form');
    if (!formElement) throw new Error('Department form missing');
    const submit = new Event('submit', { bubbles: true, cancelable: true });
    fireEvent(formElement, submit);
    expect(submit.defaultPrevented).toBe(true);
    expect(onSave).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
});
it('keeps blank and incomplete JavaScript department drafts controlled and unsaveable', () => {
    const form: DepartmentFormValues = { name: ' ', external_id: '' };
    const props = { busy: false, onChange: vi.fn(), onSave: vi.fn(), onCancel: vi.fn() };
    expect(renderToStaticMarkup(<DepartmentForm {...props} form={form} />)).toContain(
        'type="submit" disabled=""',
    );
    Reflect.deleteProperty(form, 'name');
    Reflect.deleteProperty(form, 'external_id');
    const html = renderToStaticMarkup(<DepartmentForm {...props} form={form} />);
    expect(html.match(/value=""/g)).toHaveLength(2);
    expect(html).toContain('type="submit" disabled=""');
});
it('delegates member area additions, removals and host field events', async () => {
    const formik = member();
    const props = memberProps(formik);
    const view = await mount(<MemberForm {...props} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Owner' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Employee' }));
    expect(props.onAreaChange).toHaveBeenNthCalledWith(1, []);
    expect(props.onAreaChange).toHaveBeenNthCalledWith(2, ['owner', 'employee']);
    expect(formik.values.area).toEqual(['owner']);
    const email = screen.getByRole('textbox', { name: 'Email' });
    fireEvent.change(email, { target: { value: 'changed@example.test' } });
    fireEvent.blur(email);
    expect(formik.handleChange).toHaveBeenCalledWith(expect.objectContaining({ target: email }));
    expect(formik.handleBlur).toHaveBeenCalledWith(expect.objectContaining({ target: email }));
    const formElement = view.container.querySelector('form');
    if (!formElement) throw new Error('Member form missing');
    fireEvent.submit(formElement);
    expect(formik.handleSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ target: formElement }),
    );
});
it.each(['untouched', 'touched-empty', 'invalid'] as const)(
    'shows only host-validated member feedback: %s',
    (state) => {
        const formik = member();
        for (const field of ['email', 'first_name', 'last_name', 'title', 'status'] as const) {
            formik.touched[field] = state !== 'untouched';
            formik.errors[field] = state === 'touched-empty' ? '' : `Invalid ${field}`;
        }
        const props = memberProps(formik);
        const html = renderToStaticMarkup(<MemberForm {...props} />);
        for (const field of ['email', 'first_name', 'last_name', 'title', 'status']) {
            expect(html.includes(`Invalid ${field}`)).toBe(state === 'invalid');
        }
    },
);
it('preserves member detail slots and pending-state controls', () => {
    const formik = member();
    formik.isSubmitting = true;
    const html = renderToStaticMarkup(
        <MemberForm
            {...memberProps(formik)}
            departmentField={<aside>Host department</aside>}
            statusMessage="Failed"
        />,
    );
    expect(html).toContain('Host department');
    expect(html).not.toContain('<select name="department"');
    expect(html).toContain('Saving…');
    expect(html).toContain('Failed');
});
