import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { DepartmentForm, DepartmentSelect } from '../src/DepartmentForm.js';

it('associates department fields with labels and disables all actions while saving', () => {
    const html = renderToStaticMarkup(
        <DepartmentForm
            form={{ name: 'Finance', external_id: 'f1' }}
            busy={true}
            onChange={() => {}}
            onSave={() => {}}
            onCancel={() => {}}
        />,
    );
    const labels = [...html.matchAll(/for="([^"]+)"/g)].map((match) => match[1]);
    expect(labels).toHaveLength(2);
    expect(new Set(labels).size).toBe(2);
    for (const id of labels) expect(html).toContain(`id="${id}"`);
    expect((html.match(/disabled=""/g) ?? []).length).toBe(4);
    expect(html).toContain('flex-wrap');
});

it('keeps full-width string identities and legacy numeric choices in the shared selector', () => {
    const identity = '9223372036854775000';
    const html = renderToStaticMarkup(
        <DepartmentSelect
            value={identity}
            departments={[
                { id: identity, name: 'Current' },
                { id: 2, name: 'Legacy' },
            ]}
            onChange={() => {}}
        />,
    );
    expect(html).toContain(`value="${identity}" selected=""`);
    expect(html).toContain('value="2"');
    expect(html).toContain('Department');
});
