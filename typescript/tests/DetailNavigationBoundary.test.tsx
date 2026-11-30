// @vitest-environment jsdom
import './domSetup.js';
import { forwardRef, type ReactNode } from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { HistoryDetailDialog } from '../src/HistoryDetailDialog.js';
const captured = vi.hoisted(() => ({ hide: vi.fn<() => void>() }));
vi.mock('react-bootstrap/cjs/Modal.js', () => {
    function Modal({ children, onHide }: { children?: ReactNode; onHide: () => void }) {
        captured.hide = onHide;
        return <div role="dialog">{children}</div>;
    }
    function Part({ children }: { children?: ReactNode }) {
        return <div>{children}</div>;
    }
    return {
        default: Object.assign(Modal, {
            Header: Part,
            Title: Part,
            Body: Part,
            Footer: forwardRef<HTMLDivElement, { children?: ReactNode }>(({ children }, ref) => (
                <div ref={ref}>{children}</div>
            )),
        }),
    };
});
afterEach(cleanup);
it('guards an invoked modal dismissal while the host command forbids navigation', () => {
    const close = vi.fn();
    const view = render(
        <HistoryDetailDialog title="Protected" closeDisabled onClose={close}>
            Retained command
        </HistoryDetailDialog>,
    );
    captured.hide();
    expect(close).not.toHaveBeenCalled();
    view.rerender(
        <HistoryDetailDialog title="Protected" onClose={close}>
            Ready
        </HistoryDetailDialog>,
    );
    captured.hide();
    expect(close).toHaveBeenCalledOnce();
});
