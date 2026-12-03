import failOnConsole from 'vitest-fail-on-console';
import { afterAll, beforeAll } from 'vitest';

failOnConsole();

let transitions: HTMLStyleElement | undefined;
beforeAll(() => {
    if (typeof document === 'undefined') return;
    // Browsers compute these defaults as 0s; jsdom leaves them empty without a stylesheet.
    transitions = document.createElement('style');
    transitions.textContent = '* { transition-duration: 0s; transition-delay: 0s; }';
    document.head.append(transitions);
});
afterAll(() => transitions?.remove());
