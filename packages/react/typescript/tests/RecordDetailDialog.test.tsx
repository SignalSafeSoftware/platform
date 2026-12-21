// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import './domSetup.js';
import { useState } from 'react';
import { DetailBreadcrumbContext, useDetailBreadcrumb } from '../src/detailBreadcrumbs.js';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
    HistoryDetailDialog,
    DetailPageBack,
    DetailPageHeading,
    useDetailDialogNavigationBlock,
} from '../src/HistoryDetailDialog.js';
beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
afterEach(async () => {
    await act(async () => {
        await vi.runOnlyPendingTimersAsync();
    });
    cleanup();
    await act(async () => {
        await vi.runOnlyPendingTimersAsync();
    });
    vi.useRealTimers();
});

function Workflow() {
    const [pending, setPending] = useState(false);
    useDetailDialogNavigationBlock(pending);
    return <button onClick={() => setPending((value) => !value)}>Toggle pending command</button>;
}
it('keeps a detail modal open while a nested workflow owns a pending command', () => {
    const close = vi.fn();
    render(
        <HistoryDetailDialog title="Record details" onClose={close}>
            <Workflow />
        </HistoryDetailDialog>,
    );
    const action = screen.getByRole('button', { name: 'Close' });
    fireEvent.click(screen.getByRole('button', { name: 'Toggle pending command' }));
    expect(action).toBeDisabled();
    fireEvent.click(action);
    expect(close).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Toggle pending command' }));
    fireEvent.click(action);
    expect(close).toHaveBeenCalledOnce();
});

it('lets the dialog own page chrome while preserving section headings and actions', () => {
    render(
        <HistoryDetailDialog title="Selected course" onClose={vi.fn()}>
            <DetailPageHeading>Selected course</DetailPageHeading>
            <DetailPageBack>
                <button>Back to courses</button>
            </DetailPageBack>
            <h3>Course steps</h3>
            <button>Assign this course</button>
        </HistoryDetailDialog>,
    );
    expect(screen.queryByRole('button', { name: 'Back to courses' })).not.toBeInTheDocument();
    expect(screen.getByText('Selected course', { selector: 'h2' })).toHaveClass('visually-hidden');
    expect(screen.getByRole('heading', { name: 'Course steps' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Assign this course' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Close' })).toBeVisible();
});
it('preserves standalone page chrome when no modal is open', () => {
    render(
        <>
            <DetailPageHeading>Selected course</DetailPageHeading>
            <DetailPageBack>
                <button>Back to courses</button>
            </DetailPageBack>
        </>,
    );
    expect(screen.getByRole('heading', { name: 'Selected course' })).not.toHaveClass(
        'visually-hidden',
    );
    expect(screen.getByRole('button', { name: 'Back to courses' })).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

function NestedReturn() {
    const breadcrumbReturn = useDetailBreadcrumb('Course report', 'Courses', () => undefined);
    return breadcrumbReturn ? null : <button>Return to course</button>;
}
it('keeps nested return actions reachable instead of relying on background breadcrumbs', () => {
    render(
        <DetailBreadcrumbContext.Provider value={{ path: '/courses', register: vi.fn() }}>
            <HistoryDetailDialog title="Course" onClose={vi.fn()}>
                <NestedReturn />
            </HistoryDetailDialog>
        </DetailBreadcrumbContext.Provider>,
    );
    expect(screen.getByRole('button', { name: 'Return to course' })).toBeVisible();
});

afterEach(cleanup);
