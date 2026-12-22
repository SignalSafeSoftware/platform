// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import './domSetup.js';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
    TableConfig,
    TablePreferences,
    TableQuery,
} from '@signalsafe/data-table/configuration';
import { z } from 'zod';
import { NativePagedTable } from '../src/NativePagedTable.js';

const rowSchema = z.object({ id: z.string(), title: z.string() });
type Row = z.infer<typeof rowSchema>;
const config: TableConfig<Row> = {
    id: 'native-table-test',
    caption: 'Native directory',
    getRowId: (row) => row.id,
    pageSize: 20,
    pageSizes: [20],
    defaultSort: [{ column: 'title', direction: 'asc' }],
    columns: [
        {
            id: 'title',
            label: 'Title',
            kind: 'text',
            value: (row) => row.title,
            sortable: true,
            operators: ['contains'],
        },
    ],
    messages: { empty: 'No directory items.' },
};
const rows = Array.from({ length: 21 }, (_, index) => ({
    id: String(index),
    title: `Item ${index}`,
}));
afterEach(cleanup);

describe('native packaged table', () => {
    it('fetches actual server pages without exposing unsupported client filters or sorting', async () => {
        const read = vi.fn(async ({ page: pageNumber, pageSize }: TableQuery) => ({
            items: rows.slice(pageNumber * pageSize, (pageNumber + 1) * pageSize),
            total: rows.length,
        }));
        render(
            <NativePagedTable
                config={config}
                read={read}
                parseRow={rowSchema.parse}
                onFailure={vi.fn()}
            />,
        );
        await screen.findByText('Item 0');
        expect(read).toHaveBeenLastCalledWith(
            expect.objectContaining({ page: 0, sort: [], filters: [] }),
            expect.any(AbortSignal),
        );
        expect(screen.queryByRole('textbox', { name: /filter/i })).not.toBeInTheDocument();
        expect(
            screen.getByRole('combobox', { name: 'Page size' }).querySelectorAll('option'),
        ).toHaveLength(1);
        expect(screen.getByRole('combobox', { name: 'Page size' })).toHaveValue('20');
        expect(screen.getByRole('button', { name: 'Sort Title' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Sort Title' })).toHaveAttribute(
            'title',
            'Sorting is unavailable for this list.',
        );
        fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
        await screen.findByText('Item 20');
        expect(read).toHaveBeenLastCalledWith(
            expect.objectContaining({ page: 1, sort: [], filters: [] }),
            expect.any(AbortSignal),
        );
        expect(screen.queryByText('Item 0')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    });

    it('does not manufacture a total from an items-only server response', async () => {
        const read = vi.fn(async () => ({ items: rows.slice(0, 20) }));
        render(
            <NativePagedTable
                config={config}
                read={read}
                parseRow={rowSchema.parse}
                onFailure={vi.fn()}
            />,
        );
        await screen.findByText('Item 0');
        expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
        expect(screen.getByRole('button', { name: 'Last page' })).toBeDisabled();
    });

    it('presents an empty successful response as information and a failed read as an error', async () => {
        const failure = new Error('Forbidden');
        const read = vi
            .fn()
            .mockResolvedValueOnce({ items: [], total: 0 })
            .mockRejectedValueOnce(failure);
        const onFailure = vi.fn();
        render(
            <NativePagedTable
                config={config}
                read={read}
                parseRow={rowSchema.parse}
                onFailure={onFailure}
            />,
        );
        expect(await screen.findByText('No rows')).not.toHaveClass('alert');
        expect(
            screen.queryByText('Items will appear here when they are added.'),
        ).not.toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this list');
        expect(onFailure).toHaveBeenCalledWith(failure);
        expect(screen.queryByText('No rows')).not.toBeInTheDocument();
    });

    it('aborts an in-flight read on unmount without reporting an account-change failure', async () => {
        let signal: AbortSignal | undefined;
        const onFailure = vi.fn();
        const read = vi.fn((_query: TableQuery, nextSignal: AbortSignal) => {
            signal = nextSignal;
            return new Promise<{ items: Row[]; total: number }>((_resolve, reject) => {
                nextSignal.addEventListener('abort', () =>
                    reject(new DOMException('Aborted', 'AbortError')),
                );
            });
        });
        const { unmount } = render(
            <NativePagedTable
                config={config}
                read={read}
                parseRow={rowSchema.parse}
                onFailure={onFailure}
            />,
        );
        await waitFor(() => expect(signal).toBeDefined());
        unmount();
        expect(signal?.aborted).toBe(true);
        expect(onFailure).not.toHaveBeenCalled();
    });
});

it('retains in-memory query state across a preview remount while fetching rows again and rejecting a different owner', async () => {
    let saved: TablePreferences | undefined;
    const session = {
        key: 'current-owner-group',
        preferences: {
            read: () => saved,
            write: (value: TablePreferences) => {
                saved = value;
            },
        },
    };
    const read = vi.fn(async ({ page: pageNumber, pageSize }: TableQuery) => ({
        items: rows.slice(pageNumber * pageSize, (pageNumber + 1) * pageSize),
        total: rows.length,
    }));
    const view = render(
        <NativePagedTable
            queryControls
            querySession={session}
            config={config}
            read={read}
            parseRow={rowSchema.parse}
            onFailure={vi.fn()}
        />,
    );
    await screen.findByText('Item 0');
    fireEvent.click(screen.getByRole('button', { name: 'Sort Title' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await screen.findByText('Item 20');
    await waitFor(() =>
        expect(saved).toMatchObject({ page: 1, sort: [{ column: 'title', direction: 'desc' }] }),
    );
    view.unmount();
    read.mockClear();
    const again = render(
        <NativePagedTable
            queryControls
            querySession={session}
            config={config}
            read={read}
            parseRow={rowSchema.parse}
            onFailure={vi.fn()}
        />,
    );
    await screen.findByText('Item 20');
    expect(read).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, sort: [{ column: 'title', direction: 'desc' }] }),
        expect.any(AbortSignal),
    );
    again.unmount();
    read.mockClear();
    render(
        <NativePagedTable
            queryControls
            querySession={{ ...session, key: 'different-owner-group' }}
            config={config}
            read={read}
            parseRow={rowSchema.parse}
            onFailure={vi.fn()}
        />,
    );
    await screen.findByText('Item 0');
    expect(read).toHaveBeenCalledWith(
        expect.objectContaining({ page: 0, sort: [{ column: 'title', direction: 'asc' }] }),
        expect.any(AbortSignal),
    );
});

it('uses server navigation through an omitted empty window without manufacturing a visible total', async () => {
    const read = vi.fn(async ({ page }: TableQuery) =>
        page === 0 ? { items: [], hasNext: true } : { items: [rows[20]!], hasNext: false },
    );
    render(
        <NativePagedTable
            config={config}
            read={read}
            parseRow={rowSchema.parse}
            onFailure={vi.fn()}
        />,
    );
    await screen.findByText('No rows');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled());
    expect(screen.getByRole('button', { name: 'Last page' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await screen.findByText('Item 20');
    expect(read.mock.calls.map(([query]) => query.page)).toEqual([0, 1]);
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
});

it.each([
    ['Title', 'text'],
    ['Count', 'number'],
    ['Created', 'date'],
] as const)('names the %s popup controls without committing a filter', async (label, kind) => {
    const read = vi.fn(async () => ({ items: rows.slice(0, 1), total: 1 }));
    render(
        <NativePagedTable
            queryControls
            config={{
                ...config,
                columns: [
                    {
                        id: 'title',
                        label,
                        kind,
                        operators: ['equals'],
                        value: (row) =>
                            kind === 'number' ? 1 : kind === 'date' ? '2026-10-28' : row.title,
                    },
                ],
            }}
            read={read}
            parseRow={rowSchema.parse}
            onFailure={vi.fn()}
        />,
    );
    await screen.findByRole('gridcell', {
        name: kind === 'number' ? '1' : kind === 'date' ? '2026-10-28' : 'Item 0',
    });
    fireEvent.click(screen.getByRole('button', { name: `Filter ${label}` }));
    const operator = await screen.findByRole('combobox', { name: /operator/i });
    expect(operator).toHaveAccessibleName();
    const fields = screen
        .getAllByLabelText(/filter value|filter (title|count|created)/i)
        .filter((element) => element.tagName === 'INPUT');
    expect(fields.length).toBeGreaterThan(0);
    for (const field of fields) expect(field).toHaveAccessibleName();
    expect(read).toHaveBeenCalledTimes(1);
});

it('announces a filtered read failure and reports repeated retries to the host', async () => {
    const failure = new Error('Filtered page unavailable');
    const read = vi.fn(async (query: TableQuery) => {
        if (query.filters.length > 0) throw failure;
        return { items: rows.slice(0, 1), total: 1 };
    });
    const onFailure = vi.fn();
    render(
        <NativePagedTable
            queryControls
            config={config}
            read={read}
            parseRow={rowSchema.parse}
            onFailure={onFailure}
        />,
    );
    await screen.findByText('Item 0');
    fireEvent.click(screen.getByRole('button', { name: 'Filter Title' }));
    fireEvent.input(await screen.findByRole('textbox', { name: 'Title Filter Value' }), {
        target: { value: 'unavailable' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply', exact: true }));
    await waitFor(() => expect(onFailure).toHaveBeenCalledWith(failure), { timeout: 3000 });
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this list');
    const attempts = onFailure.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Refresh', exact: true }));
    await waitFor(() => expect(onFailure.mock.calls.length).toBeGreaterThan(attempts));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this list');
});

it('exposes loading and empty results as polite output without reporting a failure', async () => {
    let finish: ((page: { items: Row[]; total: number }) => void) | undefined;
    const failure = vi.fn();
    const read = vi.fn(
        () =>
            new Promise<{ items: Row[]; total: number }>((resolve) => {
                finish = resolve;
            }),
    );
    render(
        <NativePagedTable
            config={config}
            read={read}
            parseRow={rowSchema.parse}
            onFailure={failure}
        />,
    );
    await waitFor(() =>
        expect(screen.getByText('Loading table…').closest('output')).toHaveAttribute(
            'aria-live',
            'polite',
        ),
    );
    finish?.({ items: [], total: 0 });
    await waitFor(() => expect(screen.getByText('No rows').closest('output')).toHaveRole('status'));
    expect(screen.queryByText('Loading table…')).not.toBeInTheDocument();
    expect(failure).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

afterEach(cleanup);
