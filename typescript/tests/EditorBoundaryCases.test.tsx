// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import './domSetup.js';
import { StrictMode, useContext, useEffect } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DialogFooter, DialogFooterContext } from '../src/DialogFooter.js';
import { EditorDialog } from '../src/EditorDialog.js';
import { FormSteps } from '../src/FormSteps.js';

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

it('retains disabled and explicit form ownership for inline actions and nested plain content', () => {
    render(
        <DialogFooter portal={false} disabled formId="owned">
            <div>
                Explanation
                <span />
                <button>Save</button>
                <button form="other">Other</button>
            </div>
        </DialogFooter>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('form', 'owned');
    expect(screen.getByRole('button', { name: 'Other' })).toHaveAttribute('form', 'other');
    expect(screen.getByText('Explanation')).toBeInTheDocument();
});

it('renders every section with explicit headings, header actions and pending footer actions', () => {
    render(
        <FormSteps
            allVisible
            disabled
            formId="sections"
            steps={[
                {
                    title: 'Identity',
                    content: <input aria-label="Identity" />,
                    headerActions: <button>Explain identity</button>,
                },
                {
                    title: 'Hidden heading',
                    hideHeading: true,
                    content: <input aria-label="Membership" />,
                },
                { title: 'Review', content: <p>Review the draft</p> },
            ]}
            actions={<button>Save sections</button>}
            navigationActions={<button>Cancel sections</button>}
        />,
    );
    expect(screen.getByRole('group', { name: 'Form sections' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Identity' })).toHaveFocus();
    expect(screen.queryByRole('heading', { name: 'Hidden heading' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Review' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explain identity' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Save sections' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel sections' })).toHaveAttribute(
        'form',
        'sections',
    );
});

it('ignores validation attempts without invalid fields or a staged page and while disabled', () => {
    const steps = [{ title: 'First', content: <input aria-label="Value" /> }];
    const view = render(
        <FormSteps steps={steps} validationAttempt={1} actions={<button>Save</button>} />,
    );
    expect(screen.getByRole('heading')).toHaveFocus();
    view.rerender(
        <FormSteps
            allVisible
            steps={[{ title: 'First', content: <input aria-label="Value" aria-invalid="true" /> }]}
            validationAttempt={2}
            actions={<button>Save</button>}
        />,
    );
    expect(screen.getByRole('textbox', { name: 'Value' })).not.toHaveFocus();
    view.rerender(
        <FormSteps
            disabled
            steps={[{ title: 'First', content: <input aria-label="Value" aria-invalid="true" /> }]}
            validationAttempt={3}
            actions={<button>Save</button>}
        />,
    );
    expect(screen.getByRole('textbox', { name: 'Value' })).not.toHaveFocus();
});

it('reveals an invalid hidden section on a validation attempt and focuses an already visible invalid field', async () => {
    const steps = [
        { title: 'First', content: <input aria-label="First" /> },
        { title: 'Second', content: <input aria-label="Second" aria-invalid="true" /> },
    ];
    const view = render(<FormSteps steps={steps} actions={<button>Save</button>} />);
    view.rerender(
        <FormSteps steps={steps} validationAttempt={1} actions={<button>Save</button>} />,
    );
    expect(screen.getByRole('textbox', { name: 'Second' })).toHaveFocus();
    screen.getByRole('heading').focus();
    view.rerender(
        <FormSteps steps={steps} validationAttempt={2} actions={<button>Save</button>} />,
    );
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Second' })).toHaveFocus());
});

it('keeps pending steps fixed on Enter, ignores other keys, and advances intercepted intermediate submits', () => {
    const submit = vi.fn((event) => event.preventDefault());
    const steps = [
        { title: 'First', content: <input aria-label="First" /> },
        { title: 'Second', content: <textarea aria-label="Second" /> },
    ];
    const view = render(
        <form onSubmit={submit}>
            <FormSteps disabled steps={steps} actions={<button>Save</button>} />
        </form>,
    );
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'First' }), { key: 'Enter' });
    expect(screen.getByRole('heading')).toHaveTextContent('Step 1');
    view.rerender(
        <form onSubmit={submit}>
            <FormSteps steps={steps} actions={<button>Save</button>} />
        </form>,
    );
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'First' }), { key: 'Escape' });
    fireEvent.keyDown(screen.getByRole('heading'), { key: 'Enter' });
    expect(screen.getByRole('heading')).toHaveTextContent('Step 1');
    fireEvent.submit(screen.getByRole('group', { name: 'Form steps' }));
    expect(screen.getByRole('heading')).toHaveTextContent('Step 2');
    expect(submit).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Second' }), { key: 'Enter' });
    expect(screen.getByRole('heading')).toHaveTextContent('Step 2');
    fireEvent.submit(screen.getByRole('group', { name: 'Form steps' }));
    expect(submit).toHaveBeenCalledOnce();
});

it('focuses only the first native-invalid field while handling an invalid event batch', async () => {
    render(
        <FormSteps
            steps={[
                {
                    title: 'First',
                    content: (
                        <>
                            <input aria-label="First" />
                            <input aria-label="Second" />
                        </>
                    ),
                },
            ]}
            actions={<button>Save</button>}
        />,
    );
    const first = screen.getByRole('textbox', { name: 'First' });
    act(() => {
        fireEvent.invalid(first);
        fireEvent.invalid(screen.getByRole('textbox', { name: 'Second' }));
    });
    await waitFor(() => expect(first).toHaveFocus());
    fireEvent.invalid(screen.getByRole('heading'));
    expect(first).toHaveFocus();
});

function DuplicateRegistration() {
    const context = useContext(DialogFooterContext);
    useEffect(() => {
        context?.register('recoverable-actions', true);
        context?.register('recoverable-actions', true);
        return () => {
            context?.register('recoverable-actions', false);
            context?.register('recoverable-actions', false);
        };
    }, [context?.register]);
    return null;
}
it('keeps footer registration idempotent and hides it after the last action owner unmounts', () => {
    const view = render(
        <StrictMode>
            <EditorDialog title="Registration">
                <DuplicateRegistration />
            </EditorDialog>
        </StrictMode>,
    );
    expect(screen.getByRole('dialog').querySelector('.modal-footer')).not.toHaveClass('d-none');
    view.rerender(
        <StrictMode>
            <EditorDialog title="Registration">
                <p>No footer owner</p>
            </EditorDialog>
        </StrictMode>,
    );
    expect(screen.getByRole('dialog').querySelector('.modal-footer')).toHaveClass('d-none');
});

it('lets step transitions finish a queued focus request without replaying stale validation work', async () => {
    const steps = [
        {
            title: 'First',
            content: (
                <>
                    <span aria-invalid="true">Invalid summary</span>
                    <input aria-label="First value" />
                    <svg aria-label="Non-native control" />
                </>
            ),
        },
        { title: 'Second', content: <p>Review</p> },
    ];
    const view = render(<FormSteps steps={steps} actions={<button>Save</button>} />);
    fireEvent.invalid(screen.getByLabelText('Non-native control'));
    view.rerender(
        <FormSteps steps={steps} validationAttempt={1} actions={<button>Save</button>} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await Promise.resolve();
    expect(screen.getByRole('heading')).toHaveTextContent('Step 2');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.invalid(screen.getByRole('textbox', { name: 'First value' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await Promise.resolve();
    expect(screen.getByRole('heading')).toHaveTextContent('Step 2');
});
