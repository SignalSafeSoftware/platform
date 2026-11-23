import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { DepartmentForm, type DepartmentFormValues } from '../src/DepartmentForm.js';
import { MemberForm, type MemberFormBinding, type MemberFormProps } from '../src/MemberForm.js';
import { PasswordFormSection, type PasswordFormBinding } from '../src/PasswordFormSection.js';
import { ProfileFormSection, type ProfileFormBinding } from '../src/ProfileFormSection.js';

const mounted: ReactTestRenderer[] = [];
afterEach(async () => {
    await act(() => {
        mounted.splice(0).forEach((renderer) => renderer.unmount());
    });
});
async function mount(element: React.ReactElement): Promise<ReactTestRenderer> {
    let renderer: ReactTestRenderer | undefined;
    await act(() => {
        renderer = create(element);
    });
    if (!renderer) throw new Error('Renderer did not mount');
    mounted.push(renderer);
    return renderer;
}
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
        mode: 'edit-user',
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
function password(): PasswordFormBinding {
    return {
        values: { current_password: 'old', new_password: 'new', confirm_password: 'new' },
        errors: {},
        touched: {},
        isSubmitting: false,
        handleSubmit: vi.fn(),
        handleChange: vi.fn(),
        handleBlur: vi.fn(),
    };
}
function profile(): ProfileFormBinding {
    return {
        values: {
            username: 'user',
            email: 'user@example.test',
            first_name: 'First',
            last_name: 'Last',
            phone_number: '123',
        },
        errors: {},
        touched: {},
        isSubmitting: false,
        handleSubmit: vi.fn(),
        handleChange: vi.fn(),
        handleBlur: vi.fn(),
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
    const inputs = view.root.findAllByType('input');
    const name = inputs[0];
    const external = inputs[1];
    if (!name || !external) throw new Error('Department fields missing');
    name.props.onChange({ target: { value: 'Operations' } });
    external.props.onChange({ target: { value: 'ops' } });
    expect(onChange.mock.calls).toEqual([
        [{ ...form, name: 'Operations' }],
        [{ ...form, external_id: 'ops' }],
    ]);
    expect(form).toEqual({ name: 'Finance', external_id: 'finance' });
    const preventDefault = vi.fn();
    view.root.findByType('form').props.onSubmit({ preventDefault });
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(onSave).toHaveBeenCalledOnce();
    view.root
        .findAllByType('button')
        .find((button) => button.props.type === 'button')
        ?.props.onClick();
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
    const checkboxes = view.root
        .findAllByType('input')
        .filter((input) => input.props.type === 'checkbox');
    const owner = checkboxes[0];
    const employee = checkboxes[1];
    if (!owner || !employee) throw new Error('Area checkboxes missing');
    owner.props.onChange({ target: { checked: false } });
    employee.props.onChange({ target: { checked: true } });
    expect(props.onAreaChange).toHaveBeenNthCalledWith(1, []);
    expect(props.onAreaChange).toHaveBeenNthCalledWith(2, ['owner', 'employee']);
    expect(formik.values.area).toEqual(['owner']);
    const email = view.root.findAllByType('input').find((input) => input.props.name === 'email');
    if (!email) throw new Error('Email input missing');
    const event = { target: { name: 'email', value: 'changed@example.test' } };
    email.props.onChange(event);
    email.props.onBlur(event);
    expect(formik.handleChange).toHaveBeenCalledWith(event);
    expect(formik.handleBlur).toHaveBeenCalledWith(event);
    view.root.findByType('form').props.onSubmit(event);
    expect(formik.handleSubmit).toHaveBeenCalledWith(event);
});
it.each(['untouched', 'touched-empty', 'invalid'] as const)(
    'shows only host-validated member feedback: %s',
    (state) => {
        const formik = member();
        for (const field of ['email', 'first_name', 'last_name', 'status'] as const) {
            formik.touched[field] = state !== 'untouched';
            formik.errors[field] = state === 'touched-empty' ? '' : `Invalid ${field}`;
        }
        const props = memberProps(formik);
        const html = renderToStaticMarkup(<MemberForm {...props} />);
        for (const field of ['email', 'first_name', 'last_name', 'status']) {
            expect(html.includes(`Invalid ${field}`)).toBe(state === 'invalid');
        }
        const invite = renderToStaticMarkup(
            <MemberForm {...props} mode="edit-invite" showDetails={false} />,
        );
        expect(invite).not.toContain('Invalid first_name');
        expect(invite).not.toContain('Invalid last_name');
        expect(invite).not.toContain('Invalid status');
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
it.each(['untouched', 'touched-empty', 'invalid'] as const)(
    'renders password feedback from the host: %s',
    (state) => {
        const formik = password();
        formik.status = 'Change failed';
        for (const field of ['current_password', 'new_password', 'confirm_password'] as const) {
            formik.touched[field] = state !== 'untouched';
            formik.errors[field] = state === 'touched-empty' ? '' : `Invalid ${field}`;
        }
        const html = renderToStaticMarkup(<PasswordFormSection formik={formik} />);
        expect(html).toContain('Change failed');
        for (const field of ['current_password', 'new_password', 'confirm_password'])
            expect(html.includes(`Invalid ${field}`)).toBe(state === 'invalid');
    },
);
it.each(['untouched', 'touched-empty', 'invalid'] as const)(
    'renders profile feedback and host pending state: %s',
    (state) => {
        const formik = profile();
        formik.isSubmitting = true;
        for (const field of [
            'username',
            'email',
            'first_name',
            'last_name',
            'phone_number',
        ] as const) {
            formik.touched[field] = state !== 'untouched';
            formik.errors[field] = state === 'touched-empty' ? '' : `Invalid ${field}`;
        }
        const html = renderToStaticMarkup(
            <ProfileFormSection formik={formik} cancelAction={<button>Host cancel</button>} />,
        );
        expect(html).toContain('Saving…');
        expect(html).toContain('Host cancel');
        for (const field of ['username', 'email', 'first_name', 'last_name', 'phone_number'])
            expect(html.includes(`Invalid ${field}`)).toBe(state === 'invalid');
    },
);
