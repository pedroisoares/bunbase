import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import plugin from '../../client/plugin.js';
import OpenPage from '../../client/pages/open-page.js';
import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type {
  BuilderRecord,
  DataTableView,
  TableDataPermissions,
} from '../../shared/data.js';
import type { OpenPageView } from '../../shared/pages.js';
import type { RuleView } from '../../shared/rules.js';

const table = (permissions: TableDataPermissions): DataTableView => ({
  name: 'loanRequests',
  collection: 'bbLoanRequests',
  tableName: 'bb_loan_requests',
  title: 'Loan requests',
  permissions,
  fields: [
    { name: 'id', kind: 'system', title: 'ID', required: true },
    { name: 'borrower', kind: 'text', title: 'Borrower', required: true },
    { name: 'notes', kind: 'longText', title: 'Notes', required: false },
    { name: 'createdAt', kind: 'system', title: 'Created', required: false },
    { name: 'updatedAt', kind: 'system', title: 'Updated', required: false },
  ],
});

const view = (permissions: TableDataPermissions): OpenPageView => ({
  page: {
    name: 'loanDesk',
    title: 'Loan desk',
    description: 'Ask for equipment',
    table: 'loanRequests',
    blocks: [
      { kind: 'table', title: 'Requests', fields: ['borrower'] },
      { kind: 'details', fields: ['borrower', 'notes'] },
      { kind: 'form', title: 'Ask', fields: ['borrower', 'notes'] },
    ],
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  table: table(permissions),
  related: [],
});

const ana: BuilderRecord = {
  id: 7,
  borrower: 'Ana',
  notes: 'Projector',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const rule = (
  name: string,
  title: string,
  event: RuleView['event'],
  extra: Partial<RuleView> = {},
): RuleView => ({
  name,
  title,
  table: 'loanRequests',
  event,
  recipients: { roles: ['member'], users: [] },
  message: { title },
  enabled: true,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ...extra,
});

const rules: RuleView[] = [
  rule('askedForLoan', 'Tell the desk', 'created'),
  rule('notesChanged', 'Notes changed', 'updated', {
    condition: { field: 'notes', equals: 'Returned' },
  }),
  rule('otherTable', 'Another table', 'created', { table: 'loans' }),
];

const denied = () =>
  Response.json(
    { error: { reason: 'AUTHORIZATION_DENIED', message: 'Denied.' } },
    { status: 403 },
  );

async function renderPage(
  answer: OpenPageView | Response,
  {
    builder = false,
    route = '/pages/loanDesk',
    records = [ana] as BuilderRecord[],
  } = {},
) {
  const calls: ApiCall[] = [];
  await renderWithApp(
    <QueryClientProvider client={new QueryClient()}>
      <Routes>
        <Route path='/pages/:page' element={<OpenPage />} />
      </Routes>
    </QueryClientProvider>,
    {
      plugins: [plugin()],
      namespace: VISUAL_BUILDER_PACKAGE,
      route,
      fetch: answerApi((call) => {
        calls.push(call);
        // Only the people who hold «Visual builder · Use» get an answer from the builder's own API.
        if (call.path === 'visualBuilder/me')
          return builder ? { data: { manageTables: false } } : denied();
        if (call.path === 'visualBuilder/tables')
          return builder
            ? {
                data: [
                  {
                    name: 'loanRequests',
                    title: 'Loan requests',
                    collection: 'bbLoanRequests',
                    tableName: 'bb_loan_requests',
                    fieldCount: 5,
                  },
                ],
              }
            : denied();
        if (call.path === 'visualBuilder/tables/loanRequests') {
          const { permissions: _permissions, ...schema } = table({
            create: true,
            update: true,
            delete: true,
          });
          return builder ? { data: schema } : denied();
        }
        if (
          call.path === 'visualBuilder/pages/loanDesk' &&
          call.method === 'PATCH'
        )
          return {
            data: {
              ...view({ create: true, update: true, delete: true }).page,
              ...(call.json as object),
            },
          };
        if (call.path === 'visualBuilder/pageViews/loanDesk')
          return answer instanceof Response ? answer : { data: answer };
        if (call.path === 'visualBuilder/data/loanRequests/records') {
          if (call.method === 'POST')
            return Response.json({ data: { ...ana, id: 8 } }, { status: 201 });
          return {
            data: records,
            meta: { page: 1, pageSize: 20, total: records.length },
          };
        }
        if (call.path === 'visualBuilder/data/loanRequests/records/7')
          return { data: ana };
        if (call.path === 'visualBuilder/rules')
          return {
            data: rules,
            meta: { page: 1, pageSize: rules.length, total: rules.length },
          };
        if (
          call.path.startsWith('visualBuilder/rules/') &&
          call.method === 'PATCH'
        )
          return {
            data: {
              ...rules.find((rule) => call.path.endsWith(`/${rule.name}`)),
              ...(call.json as object),
            },
          };
        throw new Error(`Unexpected ${call.method} ${call.path}`);
      }),
    },
  );
  return { calls };
}

describe('a builder page as the people who use it see it', () => {
  it('lists the records, shows the selected one and adds one through the form', async () => {
    const { calls } = await renderPage(
      view({ create: true, update: false, delete: false }),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Loan desk' }),
    ).toBeInTheDocument();
    const row = await screen.findByRole('row', { name: 'Ana' });
    expect(
      screen.getByText('Select a row in the table to see its details.'),
    ).toBeInTheDocument();

    fireEvent.click(row);
    expect(row).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('Projector')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Edit' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument();

    const form = screen.getByRole('heading', { name: 'Ask' }).parentElement!
      .parentElement!;
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }));
    expect(within(form).getByRole('alert')).toHaveTextContent(
      'Check these fields: Borrower.',
    );
    fireEvent.change(within(form).getByLabelText(/Borrower/), {
      target: { value: 'Bruno' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }));
    expect(await within(form).findByRole('status')).toHaveTextContent(
      'Record 8 added.',
    );
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.json).toEqual({
        values: { borrower: 'Bruno', notes: null },
      }),
    );
  });

  it('offers no form, edit or delete without the grants', async () => {
    await renderPage(view({ create: false, update: true, delete: true }));
    fireEvent.click(await screen.findByRole('row', { name: 'Ana' }));
    expect(
      await screen.findByRole('button', { name: 'Edit' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    expect(
      screen.getByText('Your role cannot add records here.'),
    ).toBeInTheDocument();
  });

  it('explains a page whose table the role may not read', async () => {
    await renderPage(denied());
    expect(
      await screen.findByText('Your role cannot open this page'),
    ).toBeInTheDocument();
  });
});

describe('editing a builder page in place', () => {
  it('offers no editing mode to people without the builder, even by its address', async () => {
    await renderPage(view({ create: true, update: false, delete: false }), {
      route: '/pages/loanDesk?design=1',
    });
    await screen.findByRole('row', { name: 'Ana' });
    expect(
      screen.queryByRole('button', { name: 'Edit page' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Editing this page')).not.toBeInTheDocument();
  });

  it('changes the page where it shows and saves what the people will see', async () => {
    const { calls } = await renderPage(
      view({ create: true, update: false, delete: false }),
      { builder: true },
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Edit page' }));
    expect(await screen.findByText('Editing this page')).toBeInTheDocument();
    // The blocks keep showing the page's own records while it is edited.
    expect(await screen.findByRole('row', { name: 'Ana' })).toBeInTheDocument();

    // The title is changed where it shows, and the object inspector shows the page's title as it is.
    const inspector = screen.getByRole('complementary', {
      name: 'Object inspector',
    });
    const [inline] = screen
      .getAllByRole('textbox', { name: 'Title' })
      .filter((element) => !inspector.contains(element));
    fireEvent.change(inline as HTMLElement, {
      target: { value: 'Loan counter' },
    });
    expect(
      within(inspector).getByRole('textbox', { name: 'Title' }),
    ).toHaveValue('Loan counter');

    // The form shows as it will, but adds nothing while the page is edited.
    const form = screen.getByRole('group', { name: 'Block 3: Form' });
    expect(within(form).getByRole('button', { name: 'Add' })).toBeDisabled();
    fireEvent.click(
      screen.getByRole('button', { name: 'Move the Form block up' }),
    );
    expect(
      screen.getByRole('group', { name: 'Block 2: Form' }),
    ).toBeInTheDocument();

    // A block is configured in the panel beside the page, and the page follows at once.
    const requests = screen.getByRole('group', { name: 'Block 1: Table' });
    fireEvent.click(
      within(requests).getByRole('button', {
        name: 'Configure the Table block',
      }),
    );
    const panel = screen.getByRole('complementary', {
      name: 'Object inspector',
    });
    fireEvent.click(within(panel).getByRole('checkbox', { name: 'Notes' }));
    expect(
      await within(requests).findByRole('columnheader', { name: /Notes/ }),
    ).toBeInTheDocument();
    fireEvent.change(within(panel).getByRole('textbox', { name: 'Heading' }), {
      target: { value: 'Open requests' },
    });
    expect(
      within(requests).getByRole('heading', { name: 'Open requests' }),
    ).toBeInTheDocument();

    // A block is added where it should show.
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Add a block here' })[0]!,
    );
    fireEvent.click(
      within(
        screen.getByRole('group', { name: 'Choose the kind of block' }),
      ).getByRole('button', { name: 'Details' }),
    );
    expect(
      screen.getByRole('group', { name: 'Block 1: Details' }),
    ).toBeInTheDocument();
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Block 1: Details' })).getByRole(
        'button',
        { name: 'Remove the Details block' },
      ),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        title: 'Loan counter',
        description: 'Ask for equipment',
        blocks: [
          {
            kind: 'table',
            title: 'Open requests',
            fields: ['borrower', 'notes'],
          },
          { kind: 'form', title: 'Ask', fields: ['borrower', 'notes'] },
          { kind: 'details', fields: ['borrower', 'notes'] },
        ],
      }),
    );
    // Saved, the page leaves its editing mode.
    await waitFor(() =>
      expect(screen.queryByText('Editing this page')).not.toBeInTheDocument(),
    );
  });

  it('asks for the kind of chart when a chart block is added', async () => {
    await renderPage(view({ create: true, update: true, delete: true }), {
      builder: true,
      route: '/pages/loanDesk?design=1',
    });
    fireEvent.click(
      (await screen.findAllByRole('button', { name: 'Add a block here' }))[0]!,
    );
    fireEvent.click(
      within(
        screen.getByRole('group', { name: 'Choose the kind of block' }),
      ).getByRole('button', { name: 'Chart' }),
    );
    const kinds = screen.getByRole('group', {
      name: 'Choose the kind of chart',
    });
    // Every kind of chart is offered; the ones this table has no field for are disabled, with the reason.
    expect(within(kinds).getAllByRole('button')).toHaveLength(15);
    const scatter = within(kinds).getByRole('button', { name: 'Scatter' });
    expect(scatter).toBeDisabled();
    expect(scatter).toHaveAttribute(
      'title',
      'This table has no field this chart can use.',
    );
    // Back returns to the kinds of block.
    fireEvent.click(
      within(kinds).getByRole('button', { name: 'Back to the kinds of block' }),
    );
    fireEvent.click(
      within(
        screen.getByRole('group', { name: 'Choose the kind of block' }),
      ).getByRole('button', { name: 'Chart' }),
    );
    fireEvent.click(
      within(
        screen.getByRole('group', { name: 'Choose the kind of chart' }),
      ).getByRole('button', { name: 'Gauge' }),
    );
    expect(
      screen.getByRole('group', { name: 'Block 1: Chart' }),
    ).toBeInTheDocument();
    const panel = screen.getByRole('complementary', {
      name: 'Object inspector',
    });
    expect(
      within(panel).getByRole('combobox', { name: 'Show as' }),
    ).toHaveValue('gauge');
  });

  it('shows the fields a details block shows on the newest record while it is built', async () => {
    await renderPage(view({ create: true, update: true, delete: true }), {
      builder: true,
      route: '/pages/loanDesk?design=1',
    });
    const details = await screen.findByRole('group', {
      name: 'Block 2: Details',
    });
    expect(
      await within(details).findByText(
        "Sample: record 7, the newest. Opened from a table row, the page shows that row's record.",
      ),
    ).toBeInTheDocument();
    expect(within(details).getByText('Projector')).toBeInTheDocument();
    // Nothing changes the sample record while the page is edited.
    expect(
      within(details).getByRole('button', { name: 'Edit' }),
    ).toBeDisabled();
    expect(
      within(details).getByRole('button', { name: 'Delete' }),
    ).toBeDisabled();

    // A field checked in the panel appears in the block at once.
    fireEvent.click(
      within(details).getByRole('button', {
        name: 'Configure the Details block',
      }),
    );
    const panel = screen.getByRole('complementary', {
      name: 'Object inspector',
    });
    fireEvent.click(within(panel).getByRole('checkbox', { name: 'ID' }));
    expect(within(details).getByText('ID')).toBeInTheDocument();
  });

  it('lists the fields of a details block with empty values when the table has no records', async () => {
    await renderPage(view({ create: true, update: true, delete: true }), {
      builder: true,
      route: '/pages/loanDesk?design=1',
      records: [],
    });
    const details = await screen.findByRole('group', {
      name: 'Block 2: Details',
    });
    expect(
      await within(details).findByText(
        'No records yet: the fields show their values once the table has one.',
      ),
    ).toBeInTheDocument();
    expect(within(details).getByText('Borrower')).toBeInTheDocument();
    expect(within(details).getByText('Notes')).toBeInTheDocument();
  });

  it('sets blocks side by side, lays a form out in columns and moves a block by dragging it', async () => {
    const { calls } = await renderPage(
      view({ create: true, update: false, delete: false }),
      { builder: true },
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Edit page' }));
    await screen.findByText('Editing this page');

    const table = screen.getByRole('group', { name: 'Block 1: Table' });
    fireEvent.click(table);
    const panel = screen.getByRole('complementary', {
      name: 'Object inspector',
    });
    expect(
      within(panel).queryByRole('combobox', { name: 'Field columns' }),
    ).not.toBeInTheDocument();
    fireEvent.change(within(panel).getByRole('combobox', { name: 'Width' }), {
      target: { value: '8' },
    });
    // The page follows at once: the block now takes two thirds of the row.
    expect(table.parentElement?.parentElement).toHaveClass('md:col-span-8');

    fireEvent.click(screen.getByRole('group', { name: 'Block 3: Form' }));
    fireEvent.change(within(panel).getByRole('combobox', { name: 'Width' }), {
      target: { value: '4' },
    });
    fireEvent.change(
      within(panel).getByRole('combobox', { name: 'Field columns' }),
      { target: { value: '1' } },
    );

    // The form is dragged by its handle onto the details block's place.
    const dataTransfer = { setData: () => undefined, effectAllowed: '' };
    fireEvent.dragStart(
      screen.getByRole('button', { name: 'Drag the Form block' }),
      { dataTransfer },
    );
    const details = screen.getByRole('group', { name: 'Block 2: Details' });
    fireEvent.dragOver(details, { dataTransfer });
    fireEvent.drop(details, { dataTransfer });
    expect(
      screen.getByRole('group', { name: 'Block 2: Form' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        title: 'Loan desk',
        description: 'Ask for equipment',
        blocks: [
          { kind: 'table', title: 'Requests', fields: ['borrower'], width: 8 },
          {
            kind: 'form',
            title: 'Ask',
            fields: ['borrower', 'notes'],
            width: 4,
            columns: 1,
          },
          { kind: 'details', fields: ['borrower', 'notes'] },
        ],
      }),
    );
  });
});

describe('the object inspector of a page being edited', () => {
  it('selects a component, edits its properties by group, and undoes and redoes the changes', async () => {
    const { calls } = await renderPage(
      view({ create: true, update: true, delete: true }),
      { builder: true, route: '/pages/loanDesk?design=1' },
    );
    const inspector = await screen.findByRole('complementary', {
      name: 'Object inspector',
    });
    // Nothing selected, the inspector shows the page's own properties.
    const component = within(inspector).getByRole('combobox', {
      name: 'Component',
    });
    expect(component).toHaveValue('');
    expect(
      within(inspector).getByRole('textbox', { name: 'Description' }),
    ).toHaveValue('Ask for equipment');

    // The structure lists the blocks, and selecting one shows its properties by group.
    const structure = within(inspector).getByRole('navigation', {
      name: 'Structure',
    });
    fireEvent.click(
      within(structure).getByRole('button', { name: '1. Table · Requests' }),
    );
    expect(
      screen.getByRole('group', { name: 'Block 1: Table' }),
    ).toHaveAttribute('aria-current', 'true');
    for (const group of ['General', 'Data', 'Appearance'])
      expect(
        within(inspector).getByRole('button', { name: group }),
      ).toHaveAttribute('aria-expanded', 'true');
    fireEvent.change(
      within(inspector).getByRole('textbox', { name: 'Heading' }),
      { target: { value: 'Open requests' } },
    );
    expect(
      screen.getByRole('heading', { name: 'Open requests' }),
    ).toBeInTheDocument();

    // A search keeps only the groups that hold what it looks for.
    fireEvent.change(
      within(inspector).getByRole('searchbox', { name: 'Search properties' }),
      { target: { value: 'notes' } },
    );
    expect(
      within(inspector).queryByRole('button', { name: 'General' }),
    ).not.toBeInTheDocument();
    expect(
      within(inspector).getByRole('button', { name: 'Data' }),
    ).toBeInTheDocument();
    fireEvent.change(
      within(inspector).getByRole('searchbox', { name: 'Search properties' }),
      { target: { value: '' } },
    );

    // The block is duplicated from the inspector, and the copy is selected.
    fireEvent.click(
      within(inspector).getByRole('button', { name: 'Duplicate' }),
    );
    expect(
      screen.getByRole('group', { name: 'Block 2: Table' }),
    ).toHaveAttribute('aria-current', 'true');

    // Undo takes the copy away and then the heading; redo brings the heading back.
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(
      screen.queryByRole('group', { name: 'Block 4: Form' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(
      screen.queryByRole('heading', { name: 'Open requests' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
    expect(
      screen.getByRole('heading', { name: 'Open requests' }),
    ).toBeInTheDocument();

    // The keys act on the selected block: Alt+↓ moves it, Escape selects the page.
    fireEvent.click(
      within(structure).getByRole('button', {
        name: '1. Table · Open requests',
      }),
    );
    fireEvent.keyDown(window, { key: 'ArrowDown', altKey: true });
    expect(
      screen.getByRole('group', { name: 'Block 2: Table' }),
    ).toHaveAttribute('aria-current', 'true');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(component).toHaveValue('');

    // F11 hides the inspector and shows it again.
    fireEvent.keyDown(window, { key: 'F11' });
    expect(
      screen.queryByRole('complementary', { name: 'Object inspector' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Object inspector' }));
    expect(
      screen.getByRole('complementary', { name: 'Object inspector' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.json).toEqual({
        title: 'Loan desk',
        description: 'Ask for equipment',
        blocks: [
          { kind: 'details', fields: ['borrower', 'notes'] },
          { kind: 'table', title: 'Open requests', fields: ['borrower'] },
          { kind: 'form', title: 'Ask', fields: ['borrower', 'notes'] },
        ],
      }),
    );
  });
});

describe('the component palette of a page being edited', () => {
  it('adds a component by a click or by dragging it onto the page', async () => {
    const { calls } = await renderPage(
      view({ create: true, update: true, delete: true }),
      { builder: true, route: '/pages/loanDesk?design=1' },
    );
    const palette = await screen.findByRole('region', {
      name: 'Component palette',
    });
    // A kind the table has nothing for is offered, but disabled.
    expect(
      within(palette).getByRole('button', { name: 'Add Kanban' }),
    ).toBeDisabled();
    // A search narrows the components.
    fireEvent.change(
      within(palette).getByRole('searchbox', { name: 'Search components' }),
      { target: { value: 'kpi' } },
    );
    expect(
      within(palette).queryByRole('button', { name: 'Add Table' }),
    ).not.toBeInTheDocument();
    fireEvent.change(
      within(palette).getByRole('searchbox', { name: 'Search components' }),
      { target: { value: '' } },
    );

    // Clicked, a component joins the end of the page, selected in the inspector.
    fireEvent.click(
      within(palette).getByRole('button', { name: 'Add Details' }),
    );
    expect(
      screen.getByRole('group', { name: 'Block 4: Details' }),
    ).toHaveAttribute('aria-current', 'true');

    // Dragged, it shows where it can land, and lands where it is dropped.
    const dataTransfer = {
      effectAllowed: '',
      dropEffect: '',
      setData: () => undefined,
    };
    fireEvent.dragStart(
      within(palette).getByRole('button', { name: 'Add Form' }),
      { dataTransfer },
    );
    const [first] = screen.getAllByText('Drop here');
    expect(
      screen.queryByRole('button', { name: 'Add a block here' }),
    ).not.toBeInTheDocument();
    fireEvent.dragOver(first!, { dataTransfer });
    fireEvent.drop(first!, { dataTransfer });
    expect(
      screen.getByRole('group', { name: 'Block 1: Form' }),
    ).toHaveAttribute('aria-current', 'true');
    expect(screen.queryByText('Drop here')).not.toBeInTheDocument();

    // Dropped on a block, it lands right after it.
    fireEvent.dragStart(
      within(palette).getByRole('button', { name: 'Add Table' }),
      { dataTransfer },
    );
    const details = screen.getByRole('group', { name: 'Block 5: Details' });
    fireEvent.dragOver(details, { dataTransfer });
    fireEvent.drop(details, { dataTransfer });
    expect(
      screen.getByRole('group', { name: 'Block 6: Table' }),
    ).toHaveAttribute('aria-current', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(
        (
          calls.find((call) => call.method === 'PATCH')?.json as {
            blocks: { kind: string }[];
          }
        ).blocks.map((block) => block.kind),
      ).toEqual(['form', 'table', 'details', 'form', 'details', 'table']),
    );
  });
});

describe('the events of a page being edited', () => {
  it('lists the rules each event sets off, turns one off and starts a new one', async () => {
    const { calls } = await renderPage(
      view({ create: true, update: true, delete: true }),
      { builder: true, route: '/pages/loanDesk?design=1' },
    );
    const inspector = await screen.findByRole('complementary', {
      name: 'Object inspector',
    });
    // The page's events are those of its table's records, each with the rules it sets off.
    fireEvent.click(within(inspector).getByRole('tab', { name: 'Events' }));
    const changed = await within(inspector).findByRole('region', {
      name: 'When a record changes',
    });
    expect(
      within(changed).getByRole('button', { name: 'Notes changed' }),
    ).toBeInTheDocument();
    expect(
      within(changed).getByText('only when Notes is Returned'),
    ).toBeInTheDocument();
    expect(
      within(inspector).queryByRole('button', { name: 'Another table' }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      within(changed).getByRole('checkbox', {
        name: 'Turn the rule Notes changed on',
      }),
    );
    await waitFor(() =>
      expect(
        calls.find(
          (call) =>
            call.method === 'PATCH' &&
            call.path === 'visualBuilder/rules/notesChanged',
        )?.json,
      ).toEqual({ enabled: false }),
    );

    // A form's event is sending it, which sets off the rules of a new record.
    fireEvent.click(
      within(
        within(inspector).getByRole('navigation', { name: 'Structure' }),
      ).getByRole('button', { name: '3. Form · Ask' }),
    );
    const sent = within(inspector).getByRole('region', {
      name: 'When the form is sent',
    });
    expect(
      within(sent).getByRole('button', { name: 'Tell the desk' }),
    ).toBeInTheDocument();
    // A table block's row click opens a page.
    fireEvent.click(
      within(
        within(inspector).getByRole('navigation', { name: 'Structure' }),
      ).getByRole('button', { name: '1. Table · Requests' }),
    );
    expect(
      within(inspector).getByRole('region', { name: 'When a row is clicked' }),
    ).toBeInTheDocument();
    fireEvent.click(
      within(
        within(inspector).getByRole('navigation', { name: 'Structure' }),
      ).getByRole('button', { name: '3. Form · Ask' }),
    );
    // A new rule starts on the table and the event it was added from.
    fireEvent.click(
      within(
        within(inspector).getByRole('region', {
          name: 'When the form is sent',
        }),
      ).getByRole('button', { name: 'New rule' }),
    );
    expect(
      await screen.findByRole('dialog', { name: 'New rule' }),
    ).toBeInTheDocument();
  });
});

describe('several blocks of a page being edited', () => {
  it('selects several blocks, changes what they share, and copies and pastes them', async () => {
    window.localStorage.clear();
    const { calls } = await renderPage(
      view({ create: true, update: true, delete: true }),
      { builder: true, route: '/pages/loanDesk?design=1' },
    );
    const inspector = await screen.findByRole('complementary', {
      name: 'Object inspector',
    });
    const structure = within(inspector).getByRole('navigation', {
      name: 'Structure',
    });
    // Ctrl+click adds a block to the selection, on the page or in the structure.
    fireEvent.click(screen.getByRole('group', { name: 'Block 2: Details' }));
    fireEvent.click(screen.getByRole('group', { name: 'Block 3: Form' }), {
      ctrlKey: true,
    });
    expect(
      within(inspector).getByText('2 blocks selected', { selector: 'span' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'Block 2: Details' }),
    ).toHaveAttribute('aria-current', 'true');
    expect(
      within(structure).getByRole('button', { name: '3. Form · Ask' }),
    ).toHaveAttribute('aria-current', 'true');

    // A shared property changes every selected block.
    fireEvent.change(
      within(inspector).getByRole('combobox', { name: 'Field columns' }),
      { target: { value: '1' } },
    );
    fireEvent.change(
      within(inspector).getByRole('combobox', { name: 'Width' }),
      {
        target: { value: '6' },
      },
    );

    // Copied, the blocks paste after the last one selected, selected in turn.
    fireEvent.keyDown(window, { key: 'c', ctrlKey: true });
    expect(
      screen.getByText(
        '2 blocks copied. Paste them on this page or another one with Ctrl+V.',
      ),
    ).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Paste 2 blocks' }));
    expect(screen.getByText('2 blocks pasted.')).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'Block 5: Form' }),
    ).toHaveAttribute('aria-current', 'true');

    // Ctrl+A selects every block, and Delete would leave none, so it removes nothing.
    fireEvent.keyDown(window, { key: 'a', ctrlKey: true });
    expect(
      within(inspector).getByText('5 blocks selected', { selector: 'span' }),
    ).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Delete' });
    expect(
      screen.getByRole('group', { name: 'Block 5: Form' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(
        (
          calls.find((call) => call.method === 'PATCH')?.json as {
            blocks: unknown[];
          }
        ).blocks,
      ).toEqual([
        { kind: 'table', title: 'Requests', fields: ['borrower'] },
        {
          kind: 'details',
          fields: ['borrower', 'notes'],
          width: 6,
          columns: 1,
        },
        {
          kind: 'form',
          title: 'Ask',
          fields: ['borrower', 'notes'],
          width: 6,
          columns: 1,
        },
        {
          kind: 'details',
          fields: ['borrower', 'notes'],
          width: 6,
          columns: 1,
        },
        {
          kind: 'form',
          title: 'Ask',
          fields: ['borrower', 'notes'],
          width: 6,
          columns: 1,
        },
      ]),
    );
  });
});
