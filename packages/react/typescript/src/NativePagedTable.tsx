import type { CheckboxColumn } from '@signalsafe/data-table/row-controls';
import {
    createContext,
    useContext,
    useLayoutEffect,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
} from 'react';
import { QueryClient } from '@tanstack/react-query';
import { DataTable } from '@signalsafe/data-table/DataTable';
import type {
    ServerAdapter,
    TableConfig,
    TablePage,
    TableQuery,
    TableSelection,
    PreferencesStore,
} from '@signalsafe/data-table/configuration';
import { z } from 'zod';
import '@signalsafe/data-table/theme.css';
import './NativePagedTable.css';
import { useTableContentHeight } from './useTableContentHeight.js';

const cachedPage = z.object({
    rows: z.array(z.unknown()),
    total: z.number().int().nonnegative().nullable(),
    hasNext: z.boolean(),
});
/** Hosts retain their existing table preference namespace. */
export const NativeTableApplicationContext = createContext('platform-records');
const MAX_POSITION = 10_000;
const PAGE_SIZES = [10, 20, 50, 100];

export type TableQuerySession = Readonly<{ key: string; preferences: PreferencesStore }>;

type Props<Row> = Readonly<{
    config: TableConfig<Row>;
    checkboxColumn?: CheckboxColumn<Row>;
    selection?: TableSelection;
    onSelection?: (selection: TableSelection) => void;
    read: (
        query: TableQuery,
        signal: AbortSignal,
    ) => Promise<{
        items: readonly Row[];
        total?: number;
        hasNext?: boolean;
    }>;
    parseRow: (value: unknown) => Row;
    onFailure: (error: unknown) => void;
    onLoading?: (loading: boolean) => void;
    onQuery?: (query: TableQuery) => void;
    onRefresh?: () => void | Promise<void>;
    refreshKey?: string | number;
    disabled?: boolean;
    fitRows?: boolean;
    queryControls?: boolean;
    querySession?: TableQuerySession;
}>;

/** Forward the table package’s single validated query to the resource client. */
export function NativePagedTable<Row>({
    config,
    checkboxColumn,
    selection,
    onSelection,
    read,
    parseRow,
    onFailure,
    onLoading,
    onQuery,
    onRefresh,
    refreshKey,
    disabled = false,
    fitRows = true,
    queryControls = false,
    querySession,
}: Props<Row>) {
    const instance = useId();
    const application = useContext(NativeTableApplicationContext);
    const container = useTableContentHeight(fitRows);
    // No shared or persisted cache: unmounting an account/tenant page discards its rows.
    const [queryClient] = useState(() => new QueryClient());
    const callbacks = useRef({ read, parseRow, onFailure, onLoading });
    useLayoutEffect(() => {
        callbacks.current = { read, parseRow, onFailure, onLoading };
    });
    useEffect(() => () => queryClient.clear(), [queryClient]);
    const adapter = useMemo<ServerAdapter<Row>>(
        () => ({
            kind: 'server',
            key: config.id,
            async read(query, signal) {
                const position = query.page * query.pageSize;
                callbacks.current.onLoading?.(true);
                try {
                    if (position > MAX_POSITION)
                        throw new RangeError(
                            'This list’s pagination limit has been reached. Choose an earlier page.',
                        );
                    const page = await callbacks.current.read(query, signal);
                    return {
                        rows: page.items,
                        // Unknown totals stay unknown; do not infer a global count from one page.
                        total: page.total ?? null,
                        hasNext:
                            page.hasNext ??
                            (page.total === undefined
                                ? page.items.length === query.pageSize
                                : position + page.items.length < page.total),
                    };
                } catch (error) {
                    if (!signal.aborted) callbacks.current.onFailure(error);
                    throw error;
                } finally {
                    if (!signal.aborted) callbacks.current.onLoading?.(false);
                }
            },
            decode(value: unknown): TablePage<Row> {
                const page = cachedPage.parse(value);
                return { ...page, rows: page.rows.map(callbacks.current.parseRow) };
            },
        }),
        [config.id],
    );
    const tableConfig = useMemo<TableConfig<Row>>(() => {
        const {
            stableSortColumn: _stableSortColumn,
            preferences: _preferences,
            filterMode,
            ...base
        } = config;
        const effectiveFilterMode = queryControls ? (filterMode ?? 'popup') : filterMode;
        return {
            ...base,
            messages: { ...config.messages, empty: 'No rows', noMatch: 'No rows' },
            defaultSort: queryControls ? (config.defaultSort ?? []) : [],
            ...(effectiveFilterMode === undefined ? {} : { filterMode: effectiveFilterMode }),
            advancedFilters: queryControls ? (config.advancedFilters ?? true) : false,
            persistQuery: querySession !== undefined,
            ...(querySession ? { preferences: querySession.preferences } : {}),
            pageSizes: config.pageSizes ?? PAGE_SIZES,
            columns: config.columns.map(({ description, operators, ...column }) => {
                const effectiveDescription =
                    description ??
                    (queryControls ? undefined : 'Sorting is unavailable for this list.');
                return {
                    ...column,
                    autoSize: column.autoSize ?? true,
                    sortable: queryControls && column.sortable !== false,
                    ...(effectiveDescription === undefined
                        ? {}
                        : { description: effectiveDescription }),
                    ...(queryControls && operators !== undefined ? { operators } : {}),
                };
            }),
        };
    }, [config, queryControls, querySession]);
    return (
        <div
            ref={container}
            className={`native-paged-table${fitRows ? ' native-paged-table--fit-rows' : ''}`}
        >
            <DataTable
                config={tableConfig}
                {...(checkboxColumn === undefined ? {} : { checkboxColumn })}
                {...(selection === undefined ? {} : { selection })}
                {...(onSelection === undefined ? {} : { onSelection })}
                {...(onQuery === undefined ? {} : { onQuery })}
                {...(onRefresh === undefined ? {} : { onRefresh })}
                adapter={adapter}
                queryClient={queryClient}
                scope={{
                    application,
                    user: querySession?.key ?? instance,
                    company: querySession?.key ?? instance,
                }}
                {...(refreshKey === undefined ? {} : { refreshKey })}
                active={!disabled}
                describeError={(error) =>
                    error instanceof RangeError
                        ? error.message
                        : 'Could not load this list. Check the notice above, then retry.'
                }
            />
        </div>
    );
}
