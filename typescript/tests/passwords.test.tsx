import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { PasswordFormSection } from '../src/PasswordFormSection.js';

function render(busy: boolean) {
    return renderToStaticMarkup(
        createElement(PasswordFormSection, {
            formik: {
                values: { current_password: 'old', new_password: 'new', confirm_password: 'new' },
                errors: {},
                touched: {},
                isSubmitting: busy,
                handleSubmit: () => {},
                handleChange: () => {},
                handleBlur: () => {},
            },
        }),
    );
}
it('associates each password label with one control and declares password-manager intent', () => {
    const html = render(false);
    const ids = [...html.matchAll(/<label[^>]*for="([^"]+)"/g)].map((match) => match[1]);
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
    for (const id of ids) expect(html).toContain(`id="${id}"`);
    expect(html).toContain('autoComplete="current-password"');
    expect(html.match(/autoComplete="new-password"/g)).toHaveLength(2);
});
it('disables credential controls and submit while the host owns a pending change', () => {
    const html = render(true);
    expect(html.match(/disabled=""/g)).toHaveLength(4);
    expect(html).toContain('Changing Password...');
});
