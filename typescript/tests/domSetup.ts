import { beforeAll } from 'vitest';
beforeAll(() => {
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
