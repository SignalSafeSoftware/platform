import { useEffect, useRef } from 'react';

const MIN_TABLE_BODY_HEIGHT = 48;

/** Bridge the installed grid's measured content into the host's bounded layout. */
export function useTableContentHeight(enabled: boolean): { current: HTMLDivElement | null } {
    const container = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        const root = container.current;
        if (!enabled || !root) return;
        const observed = new Set<Element>();
        const measure = () => {
            for (const node of observed) {
                if (!root.contains(node)) {
                    observer?.unobserve(node);
                    observed.delete(node);
                }
            }
            const grid = root.querySelector('.data-table-grid');
            if (!(grid instanceof HTMLElement)) return;
            const header = grid.querySelector('.ag-header');
            const rows = grid.querySelector(
                '.ag-center-cols-container, .ag-grid-scrolling-rows .ag-grid-scrolling-container',
            );
            const scrollbar = grid.querySelector('.ag-body-horizontal-scroll');
            const frame = grid.querySelector('.ag-root-wrapper');
            const emptyState = grid.querySelector('.data-table-empty-state');
            const border = frame ? getComputedStyle(frame) : undefined;
            const borders = border
                ? (Number.parseFloat(border.borderTopWidth) || 0) +
                  (Number.parseFloat(border.borderBottomWidth) || 0)
                : 0;
            for (const node of [header, rows, scrollbar, emptyState]) {
                if (node && !observed.has(node)) {
                    observer?.observe(node);
                    observed.add(node);
                }
            }
            const headerHeight = header?.getBoundingClientRect().height ?? 0;
            // Hidden or not-yet-laid-out grids must retain their initial usable height.
            if (headerHeight === 0) return;
            const height = Math.ceil(
                headerHeight +
                    Math.max(
                        MIN_TABLE_BODY_HEIGHT,
                        rows?.getBoundingClientRect().height ?? 0,
                        emptyState?.getBoundingClientRect().height ?? 0,
                    ) +
                    (scrollbar?.getBoundingClientRect().height ?? 0) +
                    borders,
            );
            root.style.setProperty('--native-table-content-height', `${height}px`);
        };
        // Changing the grid height during resize delivery can resize the observed rows again.
        let pendingFrame: number | undefined;
        const scheduleMeasure = () => {
            if (pendingFrame !== undefined) return;
            pendingFrame = window.requestAnimationFrame(() => {
                pendingFrame = undefined;
                measure();
            });
        };
        const observer =
            typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(scheduleMeasure);
        const mutations = new MutationObserver(measure);
        mutations.observe(root, { childList: true, subtree: true });
        window.addEventListener('resize', measure);
        measure();
        return () => {
            observer?.disconnect();
            if (pendingFrame !== undefined) window.cancelAnimationFrame(pendingFrame);
            window.removeEventListener('resize', measure);
            mutations.disconnect();
            root.style.removeProperty('--native-table-content-height');
        };
    }, [enabled]);
    return container;
}
