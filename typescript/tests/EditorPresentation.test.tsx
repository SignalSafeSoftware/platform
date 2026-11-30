// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import './domSetup.js';
import { DialogFooter } from '../src/DialogFooter.js';
import { HistoryDetailDialog } from '../src/HistoryDetailDialog.js';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useState, type FormEvent } from 'react';
import { FormSteps } from '../src/FormSteps.js';
import { EditorDialog } from '../src/EditorDialog.js';
afterEach(cleanup);

it('keeps step drafts mounted and exposes save only on the last step', () => {
    function Example() {
        const [name, setName] = useState('');
        return (
            <FormSteps
                steps={[
                    {
                        title: 'Identity',
                        content: (
                            <label>
                                Name
                                <input
                                    value={name}
                                    onChange={(event) => setName(event.target.value)}
                                />
                            </label>
                        ),
                    },
                    {
                        title: 'Access',
                        content: (
                            <label>
                                Enabled
                                <input type="checkbox" defaultChecked />
                            </label>
                        ),
                    },
                ]}
                actions={<button>Save</button>}
            />
        );
    }
    render(<Example />);
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), {
        target: { value: 'Retained' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Enabled' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Retained');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('checkbox', { name: 'Enabled' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
});

it('validates the current step and uses Enter to advance without submitting', () => {
    const submit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    render(
        <form onSubmit={submit}>
            <FormSteps
                steps={[
                    { title: 'Identity', content: <input aria-label="Name" required /> },
                    { title: 'Access', content: <input aria-label="Role" /> },
                ]}
                actions={<button type="submit">Save</button>}
            />
        </form>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading')).toHaveTextContent('Step 1');
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), {
        target: { value: 'Person' },
    });
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Name' }), { key: 'Enter' });
    expect(screen.getByRole('heading')).toHaveTextContent('Step 2');
    expect(submit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(submit).toHaveBeenCalledOnce();
});

it('locks wizard navigation while a command is pending', () => {
    render(
        <FormSteps
            disabled
            steps={[
                { title: 'First', content: 'One' },
                { title: 'Second', content: 'Two' },
            ]}
            actions={<button>Save</button>}
        />,
    );
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
});

it('leaves dedicated editor exit policy with its existing actions', () => {
    render(
        <EditorDialog title="Recoverable editor">
            <button disabled>Cancel pending operation</button>
        </EditorDialog>,
    );
    expect(screen.getByRole('dialog', { name: 'Recoverable editor' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Cancel pending operation' })).toBeDisabled();
});

it('never submits when a Next click replaces itself with the final submit action', () => {
    const submit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    render(
        <form onSubmit={submit}>
            <FormSteps
                steps={[
                    {
                        title: 'Details',
                        content: <input aria-label="Draft" defaultValue="Retained" />,
                    },
                    { title: 'Review', content: <p>Review before saving.</p> },
                ]}
                actions={<button type="submit">Save reviewed draft</button>}
            />
        </form>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('button', { name: 'Save reviewed draft' })).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Save reviewed draft' }));
    expect(submit).toHaveBeenCalledOnce();
});

it('keeps wizard controls in the modal footer and submits the explicitly owned form', () => {
    const submit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
    const cancel = vi.fn();
    render(
        <EditorDialog title="Author content">
            <form id="owned-wizard" onSubmit={submit}>
                <FormSteps
                    formId="owned-wizard"
                    steps={[
                        {
                            title: 'Details',
                            content: <input aria-label="Title" required defaultValue="Draft" />,
                        },
                        { title: 'Review', content: <p>Review the retained draft.</p> },
                    ]}
                    actions={<button type="submit">Save reviewed content</button>}
                    navigationActions={
                        <button type="button" onClick={cancel}>
                            Cancel authoring
                        </button>
                    }
                />
            </form>
        </EditorDialog>,
    );
    const next = screen.getByRole('button', { name: 'Next' });
    expect(next.closest('.modal-footer')).not.toBeNull();
    fireEvent.click(next);
    expect(submit).not.toHaveBeenCalled();
    const save = screen.getByRole('button', { name: 'Save reviewed content' });
    expect(save.closest('.modal-footer')).not.toBeNull();
    expect(save).toHaveAttribute('form', 'owned-wizard');
    fireEvent.click(save);
    expect(submit).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel authoring' }));
    expect(cancel).toHaveBeenCalledOnce();
});

it('blocks footer form actions while the wizard is disabled', () => {
    render(
        <EditorDialog title="Pending authoring">
            <form id="pending-wizard">
                <FormSteps
                    formId="pending-wizard"
                    disabled
                    steps={[{ title: 'Details', content: <p>Pending request</p> }]}
                    actions={<button type="submit">Save pending content</button>}
                />
            </form>
        </EditorDialog>,
    );
    expect(screen.getByRole('button', { name: 'Save pending content' })).toBeDisabled();
});

it('places recovery actions beside footer Close while preserving the navigation guard', () => {
    const close = vi.fn();
    const retry = vi.fn();
    render(
        <HistoryDetailDialog title="Recovery details" onClose={close} closeDisabled>
            <p>Retained request</p>
            <DialogFooter>
                <button onClick={retry}>Retry exact request</button>
            </DialogFooter>
        </HistoryDetailDialog>,
    );
    const retryButton = screen.getByRole('button', { name: 'Retry exact request' });
    expect(retryButton.closest('.modal-footer')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Close', exact: true })).toBeDisabled();
    fireEvent.click(retryButton);
    expect(retry).toHaveBeenCalledOnce();
    expect(close).not.toHaveBeenCalled();
});

it('reveals the first invalid wizard step and focuses its field instead of the heading', async () => {
    render(
        <FormSteps
            steps={[
                { title: 'First', content: <input aria-label="First value" /> },
                { title: 'Second', content: <input aria-label="Second value" /> },
            ]}
            actions={<button>Save</button>}
        />,
    );
    const first = screen.getByRole('textbox', { name: 'First value' });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.invalid(first);
    await waitFor(() => expect(first).toHaveFocus());
    expect(screen.getByRole('heading')).toHaveTextContent('Step 1');
});

it('keeps focus on a custom-invalid current-step field instead of advancing', () => {
    render(
        <FormSteps
            steps={[
                { title: 'Identity', content: <input aria-label="Name" aria-invalid="true" /> },
                { title: 'Review', content: 'Review' },
            ]}
            actions={<button>Save</button>}
        />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    expect(screen.getByRole('heading')).toHaveTextContent('Step 1');
});

afterEach(cleanup);
