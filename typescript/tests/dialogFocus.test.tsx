// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import './domSetup.js';
import { StrictMode, useRef, useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
    captureDialogLauncher,
    DialogLauncherContext,
    trapDialogTab,
    preserveDialogForPopup,
    useDialogFocusRestoration,
    type DialogLauncher,
} from '../src/dialogFocus.js';
import { HistoryDetailDialog } from '../src/HistoryDetailDialog.js';
import { EditorDialog } from '../src/EditorDialog.js';

beforeEach(() => {
    document.addEventListener('keydown', trapDialogTab);
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(() => {
        const rect = new DOMRect(0, 0, 10, 10);
        return Object.assign([rect], { item: (index: number) => (index === 0 ? rect : null) });
    });
});
afterEach(() => {
    document.removeEventListener('keydown', trapDialogTab);
    cleanup();
    vi.restoreAllMocks();
});

it('wraps first/last controls, skips disabled controls and leaves interior Tab alone', () => {
    render(
        <div>
            <div className="editor-dialog" role="dialog" tabIndex={-1}>
                <button>First</button>
                <button disabled>Disabled</button>
                <button>Last</button>
            </div>
        </div>,
    );
    const first = screen.getByRole('button', { name: 'First' }),
        last = screen.getByRole('button', { name: 'Last' });
    last.focus();
    expect(fireEvent.keyDown(last, { key: 'Tab' })).toBe(false);
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();
    first.focus();
    expect(fireEvent.keyDown(first, { key: 'Tab' })).toBe(true);
});
it('keeps nested dialog wrapping local', () => {
    render(
        <div>
            <div className="editor-dialog" role="dialog">
                <button>Parent</button>
                <div className="editor-dialog" role="dialog">
                    <button>Nested first</button>
                    <button>Nested last</button>
                </div>
            </div>
        </div>,
    );
    const last = screen.getByRole('button', { name: 'Nested last' });
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(screen.getByRole('button', { name: 'Nested first' })).toHaveFocus();
});
function Workflow({ generation = 0 }: { generation?: number }) {
    const launcher = useRef<DialogLauncher | null>(null);
    const [open, setOpen] = useState(false);
    return (
        <DialogLauncherContext.Provider value={launcher}>
            <div onClickCapture={(event) => captureDialogLauncher(event, launcher)}>
                {open ? (
                    <EditorDialog title="Edit record">
                        <button onClick={() => setOpen(false)}>Cancel</button>
                    </EditorDialog>
                ) : (
                    <button
                        key={generation}
                        aria-label="Edit retained record"
                        onClick={() => setOpen(true)}
                    >
                        Edit
                    </button>
                )}
            </div>
        </DialogLauncherContext.Provider>
    );
}
it('restores the remounted launcher after editor cancellation, including StrictMode replay', async () => {
    render(
        <StrictMode>
            <Workflow />
        </StrictMode>,
    );
    const opener = screen.getByRole('button', { name: 'Edit retained record' });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Edit retained record' })).toHaveFocus(),
    );
});

it('retains focus when a refreshed table replaces the launcher after cancellation', async () => {
    const view = render(<Workflow generation={0} />);
    const opener = screen.getByRole('button', { name: 'Edit retained record' });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Edit retained record' })).toHaveFocus(),
    );
    view.rerender(<Workflow generation={1} />);
    await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Edit retained record' })).toHaveFocus(),
    );
});

it('does not intercept contenteditable Tab or portaled menu controls outside the dialog', () => {
    render(
        <div>
            <div className="editor-dialog" role="dialog">
                <div role="textbox" contentEditable tabIndex={0} aria-label="Reason" />
            </div>
            <button>Menu control</button>
        </div>,
    );
    const editor = screen.getByRole('textbox');
    editor.focus();
    expect(fireEvent.keyDown(editor, { key: 'Tab' })).toBe(true);
    const menu = screen.getByRole('button', { name: 'Menu control' });
    menu.focus();
    expect(fireEvent.keyDown(menu, { key: 'Tab' })).toBe(true);
});
it('does not steal focus after the user starts another interaction', async () => {
    const view = render(
        <>
            <Workflow generation={0} />
            <button>Other action</button>
        </>,
    );
    const opener = screen.getByRole('button', { name: 'Edit retained record' });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Edit retained record' })).toHaveFocus(),
    );
    const other = screen.getByRole('button', { name: 'Other action' });
    fireEvent.pointerDown(other);
    other.focus();
    view.rerender(
        <>
            <Workflow generation={1} />
            <button>Other action</button>
        </>,
    );
    expect(screen.getByRole('button', { name: 'Other action' })).toHaveFocus();
});

function NestedRestoration({ open }: { open: boolean }) {
    useDialogFocusRestoration(open);
    return open ? (
        <div role="dialog" tabIndex={-1}>
            Inner
        </div>
    ) : null;
}
it('returns focus to the remaining parent when the original launcher is outside it', async () => {
    const row = document.createElement('button');
    row.textContent = 'Original row';
    document.body.append(row);
    row.focus();
    const view = render(
        <>
            <div role="dialog" tabIndex={-1} aria-label="Parent" />
            <NestedRestoration open />
        </>,
    );
    screen.getByText('Inner').focus();
    view.rerender(
        <>
            <div role="dialog" tabIndex={-1} aria-label="Parent" />
            <NestedRestoration open={false} />
        </>,
    );
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Parent' })).toHaveFocus());
    fireEvent.keyDown(document.body, { key: 'Tab' });
    row.remove();
});

it('uses the checked radio as its group tab stop at a dialog boundary', () => {
    render(
        <div className="editor-dialog" role="dialog">
            <input type="radio" name="choice" aria-label="Unchecked" />
            <input type="radio" name="choice" aria-label="Checked" defaultChecked />
            <button>End</button>
        </div>,
    );
    const checked = screen.getByRole('radio', { name: 'Checked' });
    checked.focus();
    fireEvent.keyDown(checked, { key: 'Tab', shiftKey: true });
    expect(screen.getByRole('button', { name: 'End' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('button', { name: 'End' }), { key: 'Tab' });
    expect(checked).toHaveFocus();
});
it('excludes descendant dialog controls from the parent tab boundary', () => {
    render(
        <div className="editor-dialog" role="dialog">
            <button>Parent only</button>
            <div role="dialog">
                <button>Child</button>
            </div>
        </div>,
    );
    const parent = screen.getByRole('button', { name: 'Parent only' });
    parent.focus();
    fireEvent.keyDown(parent, { key: 'Tab' });
    expect(parent).toHaveFocus();
});

it.each(['ag-filter', 'ag-menu', 'ag-select-list'])(
    'lets a nested %s consume Escape before its host modal',
    (className) => {
        const preventDefault = vi.fn();
        const view = render(
            <div className={className}>
                <input aria-label="Filter value" />
            </div>,
        );
        preserveDialogForPopup({
            target: screen.getByRole('textbox', { name: 'Filter value' }),
            preventDefault,
        });
        expect(preventDefault).toHaveBeenCalledOnce();
        view.unmount();
        render(<input aria-label="Ordinary field" />);
        preventDefault.mockClear();
        preserveDialogForPopup({
            target: screen.getByRole('textbox', { name: 'Ordinary field' }),
            preventDefault,
        });
        expect(preventDefault).not.toHaveBeenCalled();
    },
);

it('keeps a real detail modal open for popup Escape while preserving ordinary Escape dismissal', async () => {
    const close = vi.fn();
    const view = render(
        <HistoryDetailDialog title="Record" onClose={close}>
            <div className="ag-filter">
                <input aria-label="Popup filter" />
            </div>
        </HistoryDetailDialog>,
    );
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Popup filter' }), {
        key: 'Escape',
        keyCode: 27,
    });
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Record' })).toBeInTheDocument();
    view.rerender(
        <HistoryDetailDialog title="Record" onClose={close}>
            <input aria-label="Record field" />
        </HistoryDetailDialog>,
    );
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Record field' }), {
        key: 'Escape',
        keyCode: 27,
    });
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
});

afterEach(cleanup);
