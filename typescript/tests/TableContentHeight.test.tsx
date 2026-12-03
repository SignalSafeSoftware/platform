// @vitest-environment jsdom
import './domSetup.js';
import { act, cleanup, render, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useTableContentHeight } from '../src/useTableContentHeight.js';

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});
it('leaves disabled, absent, foreign and not-yet-visible table roots untouched', () => {
    renderHook(() => useTableContentHeight(true));
    function Host({ enabled = true, foreign = false }: { enabled?: boolean; foreign?: boolean }) {
        const root = useTableContentHeight(enabled);
        return (
            <div data-testid="root" ref={root}>
                {foreign ? (
                    <svg className="data-table-grid" />
                ) : (
                    <div className="data-table-grid">
                        <div className="ag-header" />
                    </div>
                )}
            </div>
        );
    }
    const view = render(<Host enabled={false} />);
    expect(view.getByTestId('root').style.getPropertyValue('--native-table-content-height')).toBe(
        '',
    );
    view.rerender(<Host foreign />);
    window.dispatchEvent(new Event('resize'));
    expect(view.getByTestId('root').style.getPropertyValue('--native-table-content-height')).toBe(
        '',
    );
    view.rerender(<Host />);
    window.dispatchEvent(new Event('resize'));
    expect(view.getByTestId('root').style.getPropertyValue('--native-table-content-height')).toBe(
        '',
    );
});

it.each(['ag-center-cols-container', 'ag-grid-scrolling-container'])(
    'measures %s body/empty-state heights, removes stale observers and cleans all layout state',
    async (rowClass) => {
        const observe = vi.fn(),
            unobserve = vi.fn(),
            disconnect = vi.fn();
        let resized: () => void = () => {};
        vi.stubGlobal(
            'ResizeObserver',
            class {
                constructor(callback: () => void) {
                    resized = callback;
                }
                observe = observe;
                unobserve = unobserve;
                disconnect = disconnect;
            },
        );
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
            this: HTMLElement,
        ) {
            return new DOMRect(
                0,
                0,
                200,
                this.classList.contains('ag-header')
                    ? 20
                    : this.classList.contains(rowClass)
                      ? 30
                      : this.classList.contains('data-table-empty-state')
                        ? 80
                        : 5,
            );
        });
        function Host({
            rows = true,
            frame = true,
            empty = true,
            scrollbar = true,
        }: {
            rows?: boolean;
            frame?: boolean;
            empty?: boolean;
            scrollbar?: boolean;
        }) {
            const root = useTableContentHeight(true);
            return (
                <div data-testid="root" ref={root}>
                    <div className="data-table-grid">
                        <div className="ag-header" />
                        {rows && (
                            <div className="ag-grid-scrolling-rows">
                                <div className={rowClass} />
                            </div>
                        )}
                        {empty && <div className="data-table-empty-state" />}
                        {scrollbar && <div className="ag-body-horizontal-scroll" />}
                        {frame && (
                            <div
                                className="ag-root-wrapper"
                                style={{
                                    borderStyle: 'solid',
                                    borderTopWidth: '1px',
                                    borderBottomWidth: '2px',
                                }}
                            />
                        )}
                    </div>
                </div>
            );
        }
        const view = render(<Host />),
            root = view.getByTestId('root');
        expect(root.style.getPropertyValue('--native-table-content-height')).toBe('108px');
        expect(observe).toHaveBeenCalledTimes(4);
        act(() => resized());
        expect(observe).toHaveBeenCalledTimes(4);
        view.rerender(<Host rows={false} empty={false} scrollbar={false} frame={false} />);
        await waitFor(() =>
            expect(root.style.getPropertyValue('--native-table-content-height')).toBe('68px'),
        );
        expect(unobserve).toHaveBeenCalledTimes(3);
        view.unmount();
        expect(disconnect).toHaveBeenCalledOnce();
        expect(root.style.getPropertyValue('--native-table-content-height')).toBe('');
    },
);

it('uses mutation/resize measurement even when ResizeObserver is unavailable', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
        () => new DOMRect(0, 0, 200, 20),
    );
    function Host() {
        const root = useTableContentHeight(true);
        return (
            <div data-testid="root" ref={root}>
                <div className="data-table-grid">
                    <div className="ag-header" />
                    <div className="ag-root-wrapper" />
                </div>
            </div>
        );
    }
    const view = render(<Host />);
    expect(view.getByTestId('root').style.getPropertyValue('--native-table-content-height')).toBe(
        '68px',
    );
    act(() => window.dispatchEvent(new Event('resize')));
    expect(view.getByTestId('root').style.getPropertyValue('--native-table-content-height')).toBe(
        '68px',
    );
});
