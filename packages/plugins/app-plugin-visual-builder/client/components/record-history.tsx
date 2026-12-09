import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { RecordChangeView } from '../../shared/data.js';
import type { TableView } from '../../shared/tables.js';
import { useRecordChanges } from '../api.js';
import { useRecordFormat } from '../lib/record-format.js';

/** How many changes the history shows at first, and adds each time more are asked for. */
const STEP = 10;

/**
 * The history of a record, newest first: who changed it (a person, or a rule) and when, and what each field held before
 * and after. It opens on demand, so a record shown without it costs no request.
 */
export function RecordHistory(props: {
  readonly table: TableView;
  readonly record: number;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [open, setOpen] = useState(false);
  return (
    <details
      className='rounded-lg border p-3 text-sm'
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className='cursor-pointer font-medium'>
        {t('history.title')}
      </summary>
      {open ? <HistoryList table={props.table} record={props.record} /> : null}
    </details>
  );
}

function HistoryList(props: {
  readonly table: TableView;
  readonly record: number;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { locale } = useLocale();
  const [size, setSize] = useState(STEP);
  const changes = useRecordChanges(props.table.name, props.record, size);
  const format = useRecordFormat({
    yes: t('records.yes'),
    someone: t('records.someone'),
    no: t('records.no'),
  });
  const fields = new Map(
    props.table.fields.map((field) => [field.name, field]),
  );
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const who = (change: RecordChangeView) =>
    change.actor
      ? change.actor.name
      : change.rule
        ? t('history.byRule', { rule: change.rule })
        : t('history.bySystem');

  if (changes.isError)
    return (
      <p role='alert' className='mt-2 text-destructive'>
        {t('history.loadFailed')}
      </p>
    );
  if (!changes.data)
    return (
      <p role='status' className='mt-2 text-muted-foreground'>
        {t('page.loading')}
      </p>
    );
  if (!changes.data.changes.length)
    return <p className='mt-2 text-muted-foreground'>{t('history.empty')}</p>;
  return (
    <div className='mt-2 grid gap-3'>
      <ol className='grid gap-3'>
        {changes.data.changes.map((change) => (
          <li key={change.id} className='grid gap-1 border-l-2 pl-3'>
            <p>
              <span className='font-medium'>{who(change)}</span>{' '}
              <span className='text-muted-foreground'>
                {t(`history.events.${change.event}`)} ·{' '}
                {when.format(new Date(change.at))}
              </span>
            </p>
            {change.changes.length ? (
              <ul className='grid gap-0.5 text-xs'>
                {change.changes.map((item) => {
                  const field = fields.get(item.field);
                  const show = (
                    value: RecordChangeView['changes'][number]['to'],
                  ) => (field ? format(field, value) : String(value ?? '—'));
                  return (
                    <li key={item.field}>
                      <span className='font-medium'>
                        {field?.title ?? item.field}
                      </span>
                      {': '}
                      {change.event === 'updated'
                        ? t('history.fromTo', {
                            from: show(item.from),
                            to: show(item.to),
                          })
                        : show(
                            change.event === 'deleted' ? item.from : item.to,
                          )}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </li>
        ))}
      </ol>
      {changes.data.total > changes.data.changes.length ? (
        <button
          type='button'
          className='justify-self-start text-sm underline'
          onClick={() => setSize(Math.min(size + STEP, 50))}
          disabled={size >= 50}
        >
          {t('history.more', {
            count: changes.data.total - changes.data.changes.length,
          })}
        </button>
      ) : null}
    </div>
  );
}
