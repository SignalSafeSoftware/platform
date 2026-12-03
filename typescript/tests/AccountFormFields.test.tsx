// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
afterEach(cleanup);
import { AccountFormFields, type AccountField } from '../src/AccountFormFields.js';

it('renders field-owned labels, errors, limits and browser completion metadata', () => {
    const change = vi.fn(),
        blur = vi.fn();
    const html = renderToStaticMarkup(
        <AccountFormFields
            fields={[
                {
                    name: 'email',
                    label: 'Email',
                    value: '',
                    maxLength: 254,
                    required: true,
                    error: 'Check email',
                    onChange: change,
                    onBlur: blur,
                },
                {
                    name: 'password',
                    label: 'Password',
                    value: '',
                    type: 'password',
                    autoComplete: 'new-password',
                    maxLength: 256,
                    onChange: change,
                },
            ]}
        />,
    );
    expect(html).toMatch(/maxlength="254"/i);
    expect(html).toMatch(/autocomplete="new-password"/i);
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('Check email');
    expect(html).toContain('type="password"');
    expect(html).toContain('type="text"');
});
it('focuses the first invalid field once validation finishes and cleans input references', async () => {
    const change = vi.fn();
    const fields = (error?: string): readonly AccountField[] => [
        {
            name: 'first',
            label: 'First',
            value: '',
            maxLength: 20,
            onChange: change,
            ...(error ? { error } : {}),
        },
        { name: 'second', label: 'Second', value: '', maxLength: 20, onChange: change },
    ];
    const view = render(<AccountFormFields fields={fields()} validationAttempt={0} />);
    const first = vi.spyOn(screen.getByLabelText('First'), 'focus');
    const second = vi.spyOn(screen.getByLabelText('Second'), 'focus');
    view.rerender(
        <AccountFormFields fields={fields('Invalid')} validationAttempt={1} validating />,
    );
    expect(first).not.toHaveBeenCalled();
    view.rerender(<AccountFormFields fields={fields('Invalid')} validationAttempt={1} />);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
    view.rerender(<AccountFormFields fields={fields('Invalid')} validationAttempt={1} />);
    expect(first).toHaveBeenCalledTimes(1);
    view.rerender(<AccountFormFields fields={fields()} validationAttempt={2} />);
    expect(first).toHaveBeenCalledTimes(1);
    view.unmount();
});
