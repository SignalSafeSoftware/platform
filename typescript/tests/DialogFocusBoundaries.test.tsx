// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import './domSetup.js';
import { cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
    captureDialogLauncher,
    trapDialogTab,
    preserveDialogForPopup,
    useDialogFocusRestoration,
    type DialogLauncher,
} from '../src/dialogFocus.js';

beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(function (
        this: HTMLElement,
    ) {
        const rect = new DOMRect(0, 0, 10, 10);
        return Object.assign(this.dataset.offscreen ? [] : [rect], { item: () => rect });
    });
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});
const tab = (target: EventTarget | null, shiftKey = false) => ({
    key: 'Tab',
    defaultPrevented: false,
    target,
    shiftKey,
    preventDefault: vi.fn(),
});
it('ignores canceled or foreign events and keeps an empty supported dialog focused', () => {
    const empty = document.createElement('div');
    empty.role = 'dialog';
    empty.className = 'editor-dialog';
    empty.tabIndex = -1;
    document.body.append(empty);
    const event = tab(empty);
    trapDialogTab({ ...event, defaultPrevented: true });
    trapDialogTab({ ...event, key: 'Escape' });
    trapDialogTab(tab(null));
    expect(event.preventDefault).not.toHaveBeenCalled();
    trapDialogTab(event);
    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(empty).toHaveFocus();
    empty.className = 'foreign-dialog';
    const foreign = tab(empty);
    trapDialogTab(foreign);
    expect(foreign.preventDefault).not.toHaveBeenCalled();
    empty.remove();
});

it('uses the first unchecked radio per form and wraps from the dialog itself, omitting hidden and inert controls', () => {
    render(
        <div role="dialog" className="confirmation-dialog" tabIndex={-1}>
            <form>
                <input type="radio" name="choice" aria-label="First radio" />
                <input type="radio" name="choice" aria-label="Second radio" />
            </form>
            <form>
                <input type="radio" name="choice" aria-label="Other form" />
            </form>
            <input type="radio" aria-label="Unnamed" />
            <button style={{ visibility: 'hidden' }}>Invisible</button>
            <div inert>
                <button>Inert</button>
            </div>
            <button data-offscreen="true">Not laid out</button>
            <button>Last</button>
        </div>,
    );
    const dialog = screen.getByRole('dialog');
    dialog.focus();
    const backwards = tab(dialog, true);
    trapDialogTab(backwards);
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
    const forwards = tab(screen.getByRole('button', { name: 'Last' }));
    trapDialogTab(forwards);
    expect(screen.getByRole('radio', { name: 'First radio' })).toHaveFocus();
});

it('only snapshots actual launch controls and tolerates absent event targets and nullable DOM text', () => {
    const target: { current: DialogLauncher | null } = { current: null };
    captureDialogLauncher({ target: null }, target);
    expect(target.current).toBeNull();
    const view = render(
        <div>
            <span>Plain text</span>
            <svg aria-label="Vector" />
            <button id="launch">Launch</button>
        </div>,
    );
    captureDialogLauncher({ target: screen.getByText('Plain text') }, target);
    expect(target.current).toBeNull();
    captureDialogLauncher({ target: screen.getByLabelText('Vector') }, target);
    expect(target.current).toBeNull();
    const launch = screen.getByRole('button');
    vi.spyOn(launch, 'textContent', 'get').mockReturnValue(null);
    captureDialogLauncher({ target: launch }, target);
    expect(target.current).toMatchObject({ id: 'launch', text: '' });
    const preventDefault = vi.fn();
    preserveDialogForPopup({ target: null, preventDefault });
    expect(preventDefault).not.toHaveBeenCalled();
    view.unmount();
});

function FocusBoundary({ active }: { active: boolean }) {
    useDialogFocusRestoration(active);
    return active ? (
        <div role="dialog" tabIndex={-1}>
            Active dialog
        </div>
    ) : null;
}
it.each(['id', 'text'] as const)(
    'restores replacement launchers by %s and waits while they are disabled or absent',
    async (mode) => {
        const original = document.createElement('button');
        original.textContent = 'Retained row';
        if (mode === 'id') original.id = 'retained-row';
        document.body.append(original);
        original.focus();
        const view = render(<FocusBoundary active />);
        original.remove();
        view.rerender(<FocusBoundary active={false} />);
        await Promise.resolve();
        const replacement = document.createElement('button');
        replacement.textContent = 'Retained row';
        if (mode === 'id') replacement.id = 'retained-row';
        replacement.disabled = true;
        document.body.append(replacement);
        await Promise.resolve();
        expect(replacement).not.toHaveFocus();
        replacement.disabled = false;
        await waitFor(() => expect(replacement).toHaveFocus());
        replacement.className = 'hydrated';
        await Promise.resolve();
        expect(replacement).toHaveFocus();
        replacement.remove();
        fireEvent.keyDown(document.body, { key: 'Escape' });
    },
);

it('does not override a newly focused external control even without a pointer event', async () => {
    const launcher = document.createElement('button');
    launcher.textContent = 'Launch';
    document.body.append(launcher);
    launcher.focus();
    const other = document.createElement('button');
    other.textContent = 'Other';
    document.body.append(other);
    const view = render(<FocusBoundary active />);
    view.rerender(<FocusBoundary active={false} />);
    other.focus();
    await Promise.resolve();
    expect(other).toHaveFocus();
    launcher.remove();
    other.remove();
});

it('captures a launcher when activation follows an initially inactive mounted boundary', async () => {
    renderHook(() => useDialogFocusRestoration(false));
    const launcher = document.createElement('button');
    launcher.textContent = 'Activate';
    document.body.append(launcher);
    launcher.focus();
    const view = render(<FocusBoundary active={false} />);
    view.rerender(<FocusBoundary active />);
    screen.getByRole('dialog').focus();
    view.rerender(<FocusBoundary active={false} />);
    await waitFor(() => expect(launcher).toHaveFocus());
    fireEvent.keyDown(document.body, { key: 'Escape' });
    launcher.remove();
});
