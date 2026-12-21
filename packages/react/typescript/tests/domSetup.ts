import { afterAll, beforeAll } from 'vitest';

const originalOffsetParent =
    typeof HTMLElement === 'undefined'
        ? undefined
        : Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent');
beforeAll(() => {
    // jsdom has no layout: a connected static grid has no offsetParent. Browsers
    // use the body here; hidden, fixed and detached anchors retain native null.
    Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
        configurable: true,
        get(this: HTMLElement) {
            const measured = originalOffsetParent?.get?.call(this);
            if (measured || !this.isConnected) return measured ?? null;
            const style = getComputedStyle(this);
            if (style.position === 'fixed' || style.display === 'none') return null;
            for (let element = this.parentElement; element; element = element.parentElement) {
                if (getComputedStyle(element).display === 'none') return null;
            }
            return this.closest('.data-table-grid') !== null ? document.body : null;
        },
    });
    Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
        value: true,
        writable: true,
        configurable: true,
    });
    Object.defineProperty(globalThis, 'matchMedia', {
        value: (media: string) => ({
            matches: false,
            media,
            onchange: null,
            addListener() {},
            removeListener() {},
            addEventListener() {},
            removeEventListener() {},
            dispatchEvent() {
                return false;
            },
        }),
        writable: true,
        configurable: true,
    });
});

afterAll(() => {
    if (originalOffsetParent) {
        Object.defineProperty(HTMLElement.prototype, 'offsetParent', originalOffsetParent);
    }
});
