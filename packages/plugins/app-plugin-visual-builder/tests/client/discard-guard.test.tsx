import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RecordDialog } from '../../client/components/record-dialog.js';
import { CreateTableDialog } from '../../client/components/table-dialogs.js';
import plugin from '../../client/plugin.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { DataTableView } from '../../shared/data.js';

const table: DataTableView = {
  name: 'tickets',
  collection: 'bbTickets',
  tableName: 'bb_tickets',
  title: 'Tickets',
  permissions: { create: false, update: true, delete: true },
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'summary', kind: 'text', title: 'Summary', required: false },
  ],
};

async function render(children: React.ReactNode): Promise<void> {
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      fetch: answerApi((call) => {
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
}

describe('unsaved changes', () => {
  it('closes a form nobody changed at once', async () => {
    let closed = 0;
    await render(<RecordDialog table={table} onClose={() => (closed += 1)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(closed).toBe(1);
  });

  it('asks before discarding what was typed, and keeps it when the person goes on editing', async () => {
    let closed = 0;
    await render(<RecordDialog table={table} onClose={() => (closed += 1)} />);
    const summary = screen.getByLabelText('Summary') as HTMLInputElement;
    fireEvent.change(summary, { target: { value: 'Printer down' } });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(closed).toBe(0);
    expect(screen.getByRole('alertdialog').textContent).toContain(
      'Discard the changes?',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(summary.value).toBe('Printer down');

    // Escape asks too, instead of closing.
    fireEvent.keyDown(summary, { key: 'Escape' });
    expect(closed).toBe(0);
    fireEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    expect(closed).toBe(1);
  });

  it('closes again without asking once the form is back as it opened', async () => {
    let closed = 0;
    await render(<RecordDialog table={table} onClose={() => (closed += 1)} />);
    const summary = screen.getByLabelText('Summary');
    fireEvent.change(summary, { target: { value: 'x' } });
    fireEvent.change(summary, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(closed).toBe(1);
  });

  it('guards a new table’s draft', async () => {
    let closed = 0;
    await render(
      <CreateTableDialog
        onClose={() => (closed += 1)}
        onCreated={() => undefined}
      />,
    );
    fireEvent.change(screen.getAllByRole('textbox')[0] as HTMLElement, {
      target: { value: 'Chamados' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(closed).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(closed).toBe(1);
  });
});
