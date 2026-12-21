import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useFormik } from 'formik';
import { expect, it } from 'vitest';
import { MemberForm, type MemberFormProps, type MemberFormValues } from '../src/MemberForm.js';

function Example({
    mode,
    section,
    actions,
}: Pick<MemberFormProps, 'mode' | 'section' | 'actions'>) {
    const formik = useFormik<MemberFormValues>({
        initialValues: {
            email: 'person@example.test',
            first_name: 'First',
            last_name: 'Last',
            status: 'active',
            area: ['employee'],
            title: 'Manager',
            department: 'dept',
        },
        onSubmit: () => {},
    });
    return (
        <MemberForm
            formik={formik}
            mode={mode}
            {...(section === undefined ? {} : { section })}
            actions={actions}
            departments={[{ id: 'dept', name: 'Finance' }]}
            areaOptions={[{ value: 'employee', label: 'Employee' }]}
            titleHelp={<small>Host title explanation</small>}
            departmentHelp={<small>Host department explanation</small>}
            activeStatus="active"
            inactiveStatus="inactive"
            statusMessage=""
            onAreaChange={() => {}}
            onCancel={() => {}}
        />
    );
}
it('renders explicit wizard sections and delegates actions without hidden duplicate controls', () => {
    const personal = renderToStaticMarkup(
        createElement(Example, { mode: 'create', section: 'personal', actions: null }),
    );
    expect(personal).toContain('name="email"');
    expect(personal).toContain('name="title"');
    expect(personal).not.toContain('name="department"');
    expect(personal).not.toContain('name="status"');
    expect(personal).not.toContain('<button');
    expect(personal).toContain('Host title explanation');
    const membership = renderToStaticMarkup(
        createElement(Example, {
            mode: 'edit-invite',
            section: 'membership',
            actions: <button>Host save</button>,
        }),
    );
    expect(membership).not.toContain('name="email"');
    expect(membership).toContain('name="department"');
    expect(membership).toContain('name="status"');
    expect(membership).toContain('Employee');
    expect(membership).toContain('Host department explanation');
    expect(membership).toContain('Host save');
    expect(membership).not.toContain('Cancel');
});
it('keeps the complete standalone controlled form with unique accessible identities', () => {
    for (const mode of ['create', 'edit-invite'] as const) {
        const html = renderToStaticMarkup(createElement(Example, { mode }));
        expect(html).toContain('name="email"');
        expect(html).toContain('name="department"');
        expect(html.includes('Send an invite')).toBe(mode === 'create');
        expect(html).toContain('Cancel');
        expect(html).toContain('Save');
        const ids = [...html.matchAll(/id="([^" ]+)"/g)].map((match) => match[1]);
        const labels = [...html.matchAll(/for="([^" ]+)"/g)].map((match) => match[1]);
        expect(labels.length).toBeGreaterThan(5);
        expect(new Set(labels).size).toBe(labels.length);
        for (const id of labels)
            expect(ids.filter((candidate) => candidate === id)).toHaveLength(1);
    }
});
