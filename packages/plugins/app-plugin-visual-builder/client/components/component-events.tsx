import { useTranslation } from '@nocobase/i18n/client';
import { Plus, Zap } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { PageBlock } from '../../shared/pages.js';
import type { RuleEvent, RuleView } from '../../shared/rules.js';
import type { TableView } from '../../shared/tables.js';
import { useRuleAction, useRules } from '../api.js';
import {
  componentEvents,
  eventTable,
  rulesFor,
  type ComponentEvent,
} from '../lib/events.js';
import { RuleDialog } from './rule-dialog.js';
import { Badge } from './ui/badge.js';
import { Button } from './ui/button.js';

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

type Editing =
  | { readonly rule: RuleView }
  | { readonly preset: { readonly table: string; readonly event: RuleEvent } };

/** One rule an event sets off: a switch that turns it on or off, its title, which opens it, and its condition. */
function RuleRow(props: {
  readonly rule: RuleView;
  readonly table: TableView | undefined;
  readonly onOpen: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useRuleAction();
  const { rule } = props;
  const field = props.table?.fields.find(
    (item) => item.name === rule.condition?.field,
  );
  return (
    <li className='flex items-start gap-2'>
      <input
        type='checkbox'
        className='mt-0.5 size-4 shrink-0'
        aria-label={t('inspector.events.toggle', { title: rule.title })}
        checked={rule.enabled}
        disabled={action.isPending}
        onChange={(event) =>
          action.mutate({
            type: 'update',
            name: rule.name,
            patch: { enabled: event.target.checked },
          })
        }
      />
      <span className='min-w-0 flex-1'>
        <button
          type='button'
          className='block max-w-full truncate text-left text-sm font-medium text-primary hover:underline'
          title={t('rules.editTitle', { title: rule.title })}
          onClick={props.onOpen}
        >
          {rule.title}
        </button>
        {rule.condition ? (
          <span className='block text-xs text-muted-foreground'>
            {t('inspector.events.onlyWhen', {
              field: field?.title ?? rule.condition.field,
              value: String(rule.condition.equals),
            })}
          </span>
        ) : null}
      </span>
      {rule.enabled ? null : (
        <Badge variant='secondary'>{t('inspector.events.off')}</Badge>
      )}
    </li>
  );
}

/**
 * The Events tab of the object inspector, as an IDE lists a component's events and their handlers: what a person does
 * on the selected block, or what happens to the records of the page's table, each with the handler it has. A row
 * click opens the page the block names; a change to a record sets off the rules of its table, listed here to turn on
 * or off, to open, and to add with the table and the event already chosen. Rules are saved at once, apart from the
 * page.
 */
export function ComponentEvents(props: {
  /** The block selected; without it, the page. */
  readonly block?: PageBlock;
  /** The page's table. */
  readonly table: TableView;
  /** The other tables, for a related block's own. */
  readonly others: readonly TableView[];
  /** The pages of the same table a list block may open on a record. */
  readonly pages: readonly { readonly name: string; readonly title: string }[];
  readonly onChange: (block: PageBlock) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const rules = useRules();
  const [editing, setEditing] = useState<Editing>();
  const { block } = props;
  const events = componentEvents(block);
  const tableName = eventTable(block, props.table.name);
  const table =
    tableName === props.table.name
      ? props.table
      : props.others.find((other) => other.name === tableName);

  const handler = (event: ComponentEvent) => {
    if (event.opens && block)
      return (
        <select
          aria-label={t('blocks.opens')}
          className={SELECT_CLASS}
          value={block.opens ?? ''}
          onChange={(change) => {
            const { opens: _opens, ...rest } = block;
            props.onChange(
              change.target.value
                ? { ...rest, opens: change.target.value }
                : rest,
            );
          }}
        >
          <option value=''>{t('blocks.opensNothing')}</option>
          {props.pages.map((page) => (
            <option key={page.name} value={page.name}>
              {page.title}
            </option>
          ))}
        </select>
      );
    const fires = event.fires;
    if (!fires) return null;
    if (rules.isError)
      return (
        <p role='alert' className='text-xs text-destructive'>
          {t('rules.loadFailed')}
        </p>
      );
    if (rules.isPending)
      return (
        <p role='status' className='text-xs text-muted-foreground'>
          {t('page.loading')}
        </p>
      );
    const listed = rulesFor(event, rules.data, tableName);
    return (
      <>
        {listed.length ? (
          <ul className='grid gap-1.5'>
            {listed.map((rule) => (
              <RuleRow
                key={rule.name}
                rule={rule}
                table={table}
                onOpen={() => setEditing({ rule })}
              />
            ))}
          </ul>
        ) : (
          <p className='text-xs text-muted-foreground'>
            {t('inspector.events.noRules')}
          </p>
        )}
        <Button
          size='xs'
          variant='ghost'
          className='justify-self-start'
          onClick={() =>
            setEditing({ preset: { table: tableName, event: fires } })
          }
        >
          <Plus data-icon='inline-start' />
          {t('rules.new')}
        </Button>
      </>
    );
  };

  return (
    <div className='grid gap-3 px-3 py-3'>
      <p className='text-xs text-muted-foreground'>
        {t('inspector.events.hint')}
      </p>
      {block === undefined || tableName !== props.table.name ? (
        <p className='text-xs font-medium'>
          {t('inspector.events.table', { table: table?.title ?? tableName })}
        </p>
      ) : null}
      {events.length === 0 ? (
        <p className='text-sm text-muted-foreground'>
          {t('inspector.events.noEvents')}
        </p>
      ) : (
        <ul aria-label={t('inspector.tabs.events')} className='grid gap-2'>
          {events.map((event) => {
            const name = t(`inspector.events.names.${event.name}`, {
              ...event.values,
            });
            return (
              <li key={event.id}>
                <section
                  aria-label={name}
                  className='grid gap-2 rounded-md border p-2'
                >
                  <h4 className='flex items-center gap-1.5 text-xs font-semibold'>
                    <Zap aria-hidden className='size-3.5 text-primary' />
                    {name}
                  </h4>
                  {handler(event)}
                </section>
              </li>
            );
          })}
        </ul>
      )}
      {editing ? (
        <RuleDialog
          {...('rule' in editing
            ? { rule: editing.rule }
            : { preset: editing.preset })}
          onClose={() => setEditing(undefined)}
        />
      ) : null}
    </div>
  );
}
