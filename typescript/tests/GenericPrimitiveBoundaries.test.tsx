// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import './domSetup.js';
import { useRef } from 'react';
import {
    act,
    cleanup,
    fireEvent,
    render,
    renderHook,
    screen,
    waitFor,
} from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import {
    DetailBreadcrumbContext,
    useDetailBreadcrumb,
    useDetailBreadcrumbs,
} from '../src/detailBreadcrumbs.js';
import { PropertyTable, PropertyRow } from '../src/PropertyTable.js';
import { DetailActionButton, DetailActionGroup } from '../src/DetailActionGroup.js';
import { textColumn, numberColumn, booleanColumn } from '../src/tableColumns.js';
import { useTableActionFocus } from '../src/useTableActionFocus.js';

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});
it('keeps text, numeric and boolean column semantics in the shared table contract', () => {
    const row = { name: 'Name', count: 2, active: true };
    const text = textColumn<typeof row>('name', 'Name', (value) => value.name);
    const number = numberColumn<typeof row>('count', 'Count', (value) => value.count);
    const boolean = booleanColumn<typeof row>('active', 'Active', (value) => value.active);
    expect(text.value(row)).toBe('Name');
    expect(text.kind).toBe('text');
    expect(text.operators).toContain('contains');
    expect(number.value(row)).toBe(2);
    expect(number.integer).toBe(true);
    expect(number.autoSize).toBe(true);
    expect(boolean.value(row)).toBe(true);
    expect(boolean.format?.(true, row, { locale: 'en-US', timeZone: 'UTC' })).toBe('Yes');
    expect(boolean.format?.(false, row, { locale: 'en-US', timeZone: 'UTC' })).toBe('No');
});
it('renders optional property header/row actions with one owner and accessible fallback labels', () => {
    const edit = vi.fn(),
        rowAction = vi.fn();
    const view = render(
        <PropertyTable
            title="Details"
            actions={[{ icon: 'edit', label: 'Header edit', onClick: edit }]}
            className="custom"
        >
            <PropertyRow
                label="State"
                actions={[{ icon: 'refresh', label: 'Refresh state', onClick: rowAction }]}
            >
                Ready
            </PropertyRow>
            <PropertyRow
                label={<em>Other</em>}
                actions={[{ icon: 'edit', label: 'Edit other', onClick: edit }]}
            >
                Other value
            </PropertyRow>
            <PropertyRow label="Empty actions" actions={[]}>
                No action
            </PropertyRow>
        </PropertyTable>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Header edit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh state' }));
    expect(edit).toHaveBeenCalledOnce();
    expect(rowAction).toHaveBeenCalledOnce();
    expect(screen.getByRole('group', { name: 'State actions' })).toBeVisible();
    expect(screen.getByRole('group', { name: 'Field actions' })).toBeVisible();
    view.rerender(
        <PropertyTable title="Empty" actions={[]}>
            <PropertyRow label="Value">Plain</PropertyRow>
        </PropertyTable>,
    );
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    view.rerender(
        <>
            <DetailActionGroup label="Inline" inline align="end">
                <DetailActionButton icon="edit" label="Inline edit" onClick={edit} />
            </DetailActionGroup>
            <PropertyTable title="No header">
                <PropertyRow label="Value">Plain</PropertyRow>
            </PropertyTable>
        </>,
    );
    expect(screen.getByRole('group', { name: 'Inline' }).parentElement).toHaveClass(
        'mb-0',
        'text-end',
    );
});
it('orders path-local nested breadcrumbs, removes stale entries and routes Back to the latest callback', () => {
    const first = vi.fn(),
        second = vi.fn(),
        base = [{ label: 'Home', path: '/' }];
    const { result, rerender } = renderHook(
        ({ path, items }) => useDetailBreadcrumbs(items, path),
        { initialProps: { path: '/current', items: base } },
    );
    expect(result.current.items).toEqual(base);
    act(() => {
        result.current.registry.register('second', {
            label: 'Second',
            collection: 'Items',
            onBack: second,
            level: 2,
            path: '/current',
        });
        result.current.registry.register('first', {
            label: 'First',
            collection: 'Items',
            onBack: first,
            level: 1,
            path: '/current',
        });
        result.current.registry.register('stale', {
            label: 'Stale',
            collection: 'Old',
            onBack: first,
            level: 0,
            path: '/old',
        });
    });
    expect(result.current.items.map((item) => item.label)).toEqual([
        'Home',
        'Items',
        'First',
        'Second',
    ]);
    result.current.items[1]?.onClick?.();
    result.current.items[2]?.onClick?.();
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
    expect(result.current.items[3]?.onClick).toBeUndefined();
    rerender({ path: '/current', items: [] });
    expect(result.current.items).toEqual([]);
    act(() => {
        result.current.registry.register('first', undefined);
        result.current.registry.register('second', undefined);
    });
    rerender({ path: '/current', items: base });
    expect(result.current.items).toEqual(base);
});
it('registers real detail hooks only with labels/provider and updates retained callback refs', () => {
    const oldBack = vi.fn(),
        newBack = vi.fn();
    function Detail({ label, back }: { label?: string; back: () => void }) {
        const enabled = useDetailBreadcrumb(label, 'Items', back);
        return <output>{enabled ? 'registered' : 'unregistered'}</output>;
    }
    const none = render(<Detail back={oldBack} label="No provider" />);
    expect(screen.getByText('unregistered')).toBeVisible();
    none.unmount();
    function Host({ label, back }: { label?: string; back: () => void }) {
        const { registry, items } = useDetailBreadcrumbs([{ label: 'Home', path: '/' }], '/here');
        return (
            <DetailBreadcrumbContext.Provider value={registry}>
                <Detail {...(label ? { label } : {})} back={back} />
                {items.map((item, index) => (
                    <button key={index} onClick={item.onClick}>
                        {item.label}
                    </button>
                ))}
            </DetailBreadcrumbContext.Provider>
        );
    }
    const view = render(<Host back={oldBack} />);
    expect(screen.getByText('unregistered')).toBeVisible();
    view.rerender(<Host label="Record" back={oldBack} />);
    expect(screen.getByText('registered')).toBeVisible();
    view.rerender(<Host label="Record" back={newBack} />);
    fireEvent.click(screen.getByRole('button', { name: 'Items' }));
    expect(newBack).toHaveBeenCalledOnce();
    expect(oldBack).not.toHaveBeenCalled();
    view.rerender(<Host back={newBack} />);
    expect(screen.queryByRole('button', { name: 'Record' })).not.toBeInTheDocument();
});
it('restores row-action focus only after a visible enabled action appears, using the latest callback', async () => {
    const first = vi.fn(),
        latest = vi.fn();
    function Host({
        disabled,
        hidden,
        restored,
    }: {
        disabled: boolean;
        hidden: boolean;
        restored: () => void;
    }) {
        const root = useRef<HTMLDivElement>(null);
        useTableActionFocus(root, 'Open row', restored);
        return (
            <div ref={root}>
                <div hidden={hidden}>
                    <button aria-label="Open row" disabled={disabled}>
                        Open
                    </button>
                </div>
            </div>
        );
    }
    const view = render(<Host disabled hidden={false} restored={first} />);
    expect(first).not.toHaveBeenCalled();
    view.rerender(<Host disabled={false} hidden restored={latest} />);
    expect(latest).not.toHaveBeenCalled();
    view.rerender(<Host disabled={false} hidden={false} restored={latest} />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Open row' })).toHaveFocus());
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledOnce();
});
it('waits for missing row actions and does not report failed focus or absent root/label', async () => {
    const restored = vi.fn();
    renderHook(() => useTableActionFocus({ current: null }, undefined, restored));
    const label = () => 'Arrived';
    function Host({ present }: { present: boolean }) {
        const root = useRef<HTMLDivElement>(null);
        useTableActionFocus(root, label, restored);
        return <div ref={root}>{present && <button aria-label="Arrived">Open</button>}</div>;
    }
    const view = render(<Host present={false} />);
    expect(restored).not.toHaveBeenCalled();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(() => {});
    view.rerender(<Host present />);
    await waitFor(() => expect(focus).toHaveBeenCalled());
    expect(restored).not.toHaveBeenCalled();
    focus.mockRestore();
    view.unmount();
    render(<Host present />);
    expect(restored).toHaveBeenCalledOnce();
});
