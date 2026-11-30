// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import './domSetup.js';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { DataTableProps, TableConfig, TableQuery } from '@signalsafe/data-table/configuration';
import { NativePagedTable, NativeTableApplicationContext } from '../src/NativePagedTable.js';

type Row = { id: string };
const captured = vi.hoisted(() => ({ render: vi.fn<(props: DataTableProps<Row>) => void>() }));
vi.mock('@signalsafe/data-table/DataTable', () => ({
    DataTable: (props: DataTableProps<Row>) => {
        captured.render(props);
        return null;
    },
}));
const config: TableConfig<Row> = {
    id: 'adapter-boundary',
    caption: 'Rows',
    getRowId: (row) => row.id,
    columns: [{ id: 'id', label: 'Identifier', kind: 'text', value: (row) => row.id }],
};
const query: TableQuery = { page: 0, pageSize: 20, sort: [], filters: [] };
const parseRow = (value: unknown): Row => {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('id' in value) ||
        typeof value.id !== 'string'
    )
        throw new TypeError('Invalid row');
    return { id: value.id };
};
function props() {
    const value = captured.render.mock.lastCall?.[0];
    if (!value) throw new Error('Missing table');
    return value;
}
function adapter() {
    const value = props().adapter;
    if (value.kind !== 'server') throw new Error('Expected server adapter');
    return value;
}
afterEach(() => {
    cleanup();
    captured.render.mockClear();
});

it('forwards genuine host callbacks, selection, scope and query preferences while retaining package defaults', () => {
    const preferences = { read: () => undefined, write: vi.fn() },
        onQuery = vi.fn(),
        onSelection = vi.fn(),
        onRefresh = vi.fn();
    const checkboxColumn = { label: 'Select row', selectionLabel: (row: Row) => row.id };
    render(
        <NativeTableApplicationContext.Provider value="host-app">
            <NativePagedTable
                config={{
                    ...config,
                    filterMode: 'popup',
                    columns: [
                        {
                            ...config.columns[0]!,
                            description: 'Explicit help',
                            autoSize: false,
                            sortable: false,
                        },
                    ],
                }}
                checkboxColumn={checkboxColumn}
                selection={new Set(['one'])}
                onSelection={onSelection}
                onQuery={onQuery}
                onRefresh={onRefresh}
                refreshKey={1}
                querySession={{ key: 'owner', preferences }}
                disabled
                fitRows={false}
                read={async () => ({ items: [] })}
                parseRow={parseRow}
                onFailure={vi.fn()}
            />
        </NativeTableApplicationContext.Provider>,
    );
    expect(props()).toMatchObject({
        active: false,
        onQuery,
        onSelection,
        onRefresh,
        refreshKey: 1,
        checkboxColumn,
        scope: { application: 'host-app', user: 'owner', company: 'owner' },
    });
    expect(props().config).toMatchObject({
        filterMode: 'popup',
        preferences,
        persistQuery: true,
        pageSizes: [10, 20, 50, 100],
        columns: [{ description: 'Explicit help', autoSize: false, sortable: false }],
    });
});

it('preserves opt-in sorting/filter choices and never invents absent descriptions or operators', () => {
    render(
        <NativePagedTable
            queryControls
            config={config}
            read={async () => ({ items: [] })}
            parseRow={parseRow}
            onFailure={vi.fn()}
        />,
    );
    expect(props().config).toMatchObject({
        defaultSort: [],
        filterMode: 'popup',
        advancedFilters: true,
        persistQuery: false,
    });
    expect(props().config.columns[0]).not.toHaveProperty('description');
    expect(props().config.columns[0]).not.toHaveProperty('operators');
});

it('bounds pagination, exposes the precise range error and reports loading around successful and failed reads', async () => {
    const onFailure = vi.fn(),
        onLoading = vi.fn(),
        read = vi.fn(async () => ({ items: [{ id: 'one' }], total: 1 }));
    render(
        <NativePagedTable
            config={config}
            read={read}
            parseRow={parseRow}
            onFailure={onFailure}
            onLoading={onLoading}
        />,
    );
    const signal = new AbortController().signal;
    await expect(adapter().read(query, signal)).resolves.toEqual({
        rows: [{ id: 'one' }],
        total: 1,
        hasNext: false,
    });
    await expect(adapter().read({ ...query, page: 501 }, signal)).rejects.toThrow(
        'pagination limit',
    );
    expect(read).toHaveBeenCalledOnce();
    expect(onLoading.mock.calls).toEqual([[true], [false], [true], [false]]);
    const error = onFailure.mock.calls[0]?.[0];
    expect(props().describeError?.(error)).toContain('Choose an earlier page');
    expect(props().describeError?.(new Error('Private detail'))).toContain(
        'Check the notice above',
    );
});

it('uses current host callbacks and validates every decoded cached row', async () => {
    const first = vi.fn(async () => ({ items: [{ id: 'old' }] })),
        latest = vi.fn(async () => ({ items: [{ id: 'new' }], hasNext: false })),
        onLoading = vi.fn();
    const view = render(
        <NativePagedTable config={config} read={first} parseRow={parseRow} onFailure={vi.fn()} />,
    );
    const stable = adapter();
    view.rerender(
        <NativePagedTable
            config={config}
            read={latest}
            parseRow={parseRow}
            onFailure={vi.fn()}
            onLoading={onLoading}
        />,
    );
    expect(adapter()).toBe(stable);
    await expect(stable.read(query, new AbortController().signal)).resolves.toEqual({
        rows: [{ id: 'new' }],
        total: null,
        hasNext: false,
    });
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledOnce();
    expect(
        stable.decode({ rows: [{ id: 'cached', extra: true }], total: 1, hasNext: false }),
    ).toEqual({ rows: [{ id: 'cached' }], total: 1, hasNext: false });
    expect(() => stable.decode({ rows: [{ id: 1 }], total: 1, hasNext: false })).toThrow(
        'Invalid row',
    );
    expect(() => stable.decode({ rows: [], total: -1, hasNext: false })).toThrow();
});
