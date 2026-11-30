// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import './domSetup.js';
import { PropertyTable, PropertyRow } from '../src/PropertyTable.js';
import { fireEvent, render, screen, within, cleanup } from '@testing-library/react';
import { expect, it, vi, afterEach } from 'vitest';
import { TableThemeProvider } from '@signalsafe/data-table/TableThemeProvider';
import { DetailActionButton, DetailActionGroup } from '../src/DetailActionGroup.js';

it('uses shared icons, accessible labels, tooltips and inherited table styling in one group', () => {
    const reload = vi.fn();
    render(
        <TableThemeProvider theme={{ border: '#123456' }}>
            <DetailActionGroup label="Course actions">
                <DetailActionButton icon="refresh" label="Reload course" onClick={reload} />
                <DetailActionButton icon="copy" label="Create version" disabled onClick={vi.fn()} />
            </DetailActionGroup>
        </TableThemeProvider>,
    );
    const group = screen.getByRole('group', { name: 'Course actions' });
    expect(group).toHaveClass('data-table-button-group');
    expect(group.parentElement?.style.getPropertyValue('--dt-border')).toBe('#123456');
    const button = within(group).getByRole('button', { name: 'Reload course' });
    expect(button).toHaveAttribute('title', 'Reload course');
    expect(button).toHaveClass('data-table-icon--refresh');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(button.textContent).toBe('');
    fireEvent.click(button);
    expect(reload).toHaveBeenCalledOnce();
    expect(within(group).getByRole('button', { name: 'Create version' })).toBeDisabled();
});

it('joins existing edit and detail controls in the property header without extra toolbars', () => {
    render(
        <PropertyTable
            title="Course properties"
            edit={{ label: 'Edit course', onClick: vi.fn() }}
            headerActions={
                <DetailActionGroup label="Course actions">
                    <DetailActionButton icon="refresh" label="Reload course" onClick={vi.fn()} />
                </DetailActionGroup>
            }
        >
            <PropertyRow label="Status">Published</PropertyRow>
        </PropertyTable>,
    );
    const table = screen.getByRole('table', { name: 'Course properties' });
    const header = table.querySelector('thead');
    expect(header).not.toBeNull();
    const actions = within(table).getByRole('group', { name: 'Course properties actions' });
    expect(actions.closest('thead')).toBe(header);
    expect(within(actions).getByRole('button', { name: 'Reload course' })).toBeVisible();
    expect(within(actions).getByRole('button', { name: 'Edit course' })).toBeVisible();
    expect(within(table).getAllByRole('group')).toHaveLength(1);
});

afterEach(cleanup);
