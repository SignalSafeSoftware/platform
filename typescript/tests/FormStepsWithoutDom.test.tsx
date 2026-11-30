import { create, act, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it } from 'vitest';
import { FormSteps } from '../src/FormSteps.js';

it('keeps staged navigation usable before a renderer supplies its DOM refs', async () => {
    let view: ReactTestRenderer | undefined;
    await act(() => {
        view = create(
            <FormSteps
                steps={[
                    { title: 'First', content: 'Draft' },
                    { title: 'Second', content: 'Review' },
                ]}
                actions={<button>Save</button>}
            />,
        );
    });
    if (!view) throw new Error('Expected renderer');
    const next = view.root.findByType('button');
    await act(() => next.props.onClick({ preventDefault() {} }));
    expect(view.root.findByType('h3').children.join('')).toContain('Step 2 of 2: Second');
    await act(() => view?.unmount());
});
