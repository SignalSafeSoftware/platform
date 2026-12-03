import { expect, it } from 'vitest';
import { validateFormStep } from '../src/formStepValidation.js';

it('permits staged navigation before a renderer supplies its DOM refs', () => {
    expect(validateFormStep(null, 0)).toBe(true);
});
