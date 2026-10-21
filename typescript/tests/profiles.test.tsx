import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useFormik } from 'formik';
import { expect, it } from 'vitest';
import { ProfileFormSection } from '../src/ProfileFormSection.js';
import type { ProfileFormValues } from '@signalsafe/platform-core/profiles';
function Example({ customPhone = false }: { customPhone?: boolean }) {
    const formik = useFormik<ProfileFormValues>({
        initialValues: {
            username: 'person',
            email: 'person@example.com',
            first_name: 'First',
            last_name: 'Last',
            phone_number: '123',
        },
        onSubmit: () => {},
    });
    return (
        <ProfileFormSection
            formik={formik}
            cancelAction={<a href="/host">Cancel</a>}
            phoneField={
                customPhone ? <input name="phone_number" aria-label="Host phone" /> : undefined
            }
        />
    );
}
it('retains profile fields and delegates navigation to the host action slot', () => {
    const html = renderToStaticMarkup(createElement(Example));
    expect(html).toContain('Profile Information');
    expect(html).toContain('Save Profile');
    for (const field of ['username', 'email', 'first_name', 'last_name', 'phone_number'])
        expect(html).toContain(`name="${field}"`);
    expect(html).toContain('href="/host"');
});

it('uses a single host phone control while retaining package fields and actions', () => {
    const html = renderToStaticMarkup(createElement(Example, { customPhone: true }));
    expect(html).toContain('aria-label="Host phone"');
    expect((html.match(/name="phone_number"/g) ?? []).length).toBe(1);
    expect(html).toContain('name="username"');
    expect(html).toContain('href="/host"');
    expect(html).toContain('Save Profile');
});

it('associates every default profile label with one unique control', () => {
    const html = renderToStaticMarkup(createElement(Example));
    const ids = [...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
    const labels = [...html.matchAll(/for="([^"]+)"/g)].map((match) => match[1]);
    expect(labels).toHaveLength(5);
    expect(new Set(labels).size).toBe(5);
    for (const id of labels) expect(ids.filter((candidate) => candidate === id)).toHaveLength(1);
});
