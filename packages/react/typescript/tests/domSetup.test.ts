// @vitest-environment jsdom
import './domSetup.js';
import { expect, it } from 'vitest';

it('supplies grid layout only for connected visible non-fixed anchors', () => {
    const grid = document.createElement('div');
    grid.className = 'data-table-grid';
    const anchor = document.createElement('button');
    grid.append(anchor);
    try {
        expect(anchor.offsetParent).toBeNull();
        document.body.append(grid);
        expect(anchor.offsetParent).toBe(document.body);
        anchor.hidden = true;
        expect(anchor.offsetParent).toBeNull();
        anchor.hidden = false;
        grid.style.display = 'none';
        expect(anchor.offsetParent).toBeNull();
        grid.style.display = '';
        anchor.style.position = 'fixed';
        expect(anchor.offsetParent).toBeNull();
        anchor.style.position = '';
        grid.remove();
        expect(anchor.offsetParent).toBeNull();
    } finally {
        grid.remove();
    }
});
