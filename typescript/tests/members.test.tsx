import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useFormik } from 'formik';
import { expect, it } from 'vitest';
import { MemberForm } from '../src/MemberForm.js';
import type { MemberFormProps, MemberFormValues } from '../src/MemberForm.js';
import { PasswordFormSection } from '../src/PasswordFormSection.js';
import type { PasswordFormValues } from '../src/PasswordFormSection.js';

function Example({ mode, showDetails }: Pick<MemberFormProps, 'mode' | 'showDetails'>) {
    const formik = useFormik<MemberFormValues>({
        initialValues: {
            email: 'person@example.com',
            first_name: 'First',
            last_name: 'Last',
            status: 'active',
            area: ['owner'],
            title: 'Manager',
            department: 2,
        },
        onSubmit: () => {},
    });
    return (
        <MemberForm
            formik={formik}
            mode={mode}
            showDetails={showDetails}
            departments={[{ id: 2, name: 'HR' }]}
            areaOptions={[{ value: 'owner', label: 'Owner' }]}
            activeStatus="active"
            inactiveStatus="inactive"
            statusMessage="Host error"
            onAreaChange={() => {}}
            onCancel={() => {}}
        />
    );
}
it('preserves create, user edit and invite edit field availability', () => {
    const create = renderToStaticMarkup(createElement(Example, { mode: 'create' }));
    const user = renderToStaticMarkup(createElement(Example, { mode: 'edit-user' }));
    const invite = renderToStaticMarkup(createElement(Example, { mode: 'edit-invite' }));
    expect(create).toContain('Send an invite');
    expect(create).not.toMatch(/\sreadonly=/i);
    expect(create).not.toContain('name="department"');
    expect(user).toMatch(/\sreadonly=/i);
    expect(user).toContain('name="department"');
    expect(user).toContain('HR');
    expect(invite).not.toMatch(/\sreadonly=/i);
    expect(invite).not.toContain('name="department"');
    expect(invite).not.toContain('Send an invite');
    for (const html of [create, user, invite]) {
        expect(html).toContain('Owner');
        expect(html).toContain('Host error');
        expect(html).toContain('Cancel');
    }
});
function Password() {
    const formik = useFormik<PasswordFormValues>({
        initialValues: { current_password: '', new_password: '', confirm_password: '' },
        onSubmit: () => {},
    });
    return <PasswordFormSection formik={formik} />;
}
it('preserves the three password fields and host-controlled submission', () => {
    const html = renderToStaticMarkup(createElement(Password));
    expect((html.match(/type="password"/g) ?? []).length).toBe(3);
    expect(html).toContain('Change Password');
});

it('gives invitation fields and role checkboxes unique accessible control identities', () => {
    const html = renderToStaticMarkup(createElement(Example, { mode: 'create' }));
    const ids = [...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
    const labels = [...html.matchAll(/for="([^"]+)"/g)].map((match) => match[1]);
    expect(labels).toHaveLength(5);
    expect(new Set(labels).size).toBe(5);
    for (const id of labels) expect(ids.filter((candidate) => candidate === id)).toHaveLength(1);
    expect(html).toContain('<legend');
});

it('allows hosts to opt invitation forms into the shared title and department fields', () => {
    const html = renderToStaticMarkup(
        createElement(Example, { mode: 'edit-invite', showDetails: true }),
    );
    expect(html).toContain('name="department"');
    expect(html).toContain('name="title"');
    expect(html).toContain('HR');
});
