import { useTranslation } from '@nocobase/i18n/client';
import { Printer } from 'lucide-react';
import { Fragment, useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { BuilderRecord, RecordLabels } from '../../shared/data.js';
import type {
  DocumentPart,
  DocumentSpan,
  DocumentView,
} from '../../shared/documents.js';
import type { TableView } from '../../shared/tables.js';
import { useLinkedRecords, useTableDocuments } from '../api.js';
import {
  documentHtml,
  linksOf,
  printHtml,
  useDocumentFill,
} from '../lib/document-print.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/** `items` with a key each, by position: a printed document never reorders its parts. */
function keyed<T>(items: readonly T[]): { key: string; item: T }[] {
  return items.map((item, index) => ({ key: `k${index}`, item }));
}

function Spans(props: { readonly spans: readonly DocumentSpan[] }) {
  return (
    <>
      {keyed(props.spans).map(({ key, item }) =>
        item.bold ? (
          <strong key={key}>{item.text}</strong>
        ) : (
          <Fragment key={key}>{item.text}</Fragment>
        ),
      )}
    </>
  );
}

/** A document as it prints, on a white sheet. */
export function DocumentSheet(props: {
  readonly parts: readonly DocumentPart[];
}): ReactElement {
  return (
    <div className='rounded-md border bg-white p-6 font-serif text-[15px] leading-relaxed text-black shadow-sm'>
      {keyed(props.parts).map(({ key, item: part }) =>
        part.kind === 'title' ? (
          <h1 key={key} className='mb-3 text-xl font-bold'>
            <Spans spans={part.spans} />
          </h1>
        ) : part.kind === 'heading' ? (
          <h2 key={key} className='mt-4 mb-2 text-base font-bold'>
            <Spans spans={part.spans} />
          </h2>
        ) : part.kind === 'rule' ? (
          <hr key={key} className='my-3 border-black' />
        ) : (
          <p key={key} className='mb-2'>
            {keyed(part.lines).map(({ key: line, item }, number) => (
              <Fragment key={line}>
                {number ? <br /> : null}
                <Spans spans={item} />
              </Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  );
}

/**
 * «Print» for a record: a button, shown when its table has documents, that opens the chosen document filled with the
 * record's values and prints it.
 */
export function PrintButton(props: {
  readonly table: TableView;
  readonly record: BuilderRecord;
  readonly labels?: RecordLabels;
  readonly size?: 'sm' | 'icon-sm';
}): ReactElement | null {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const documents = useTableDocuments(props.table.name);
  const [open, setOpen] = useState(false);
  if (!documents.data?.length) return null;
  return (
    <>
      <Button
        size={props.size ?? 'sm'}
        variant={props.size === 'icon-sm' ? 'ghost' : 'outline'}
        aria-label={
          props.size === 'icon-sm'
            ? t('documents.printRecord', { id: props.record.id })
            : undefined
        }
        onClick={() => setOpen(true)}
      >
        <Printer data-icon='inline-start' />
        {props.size === 'icon-sm' ? null : t('documents.print')}
      </Button>
      {open ? (
        <PrintDialog
          table={props.table}
          record={props.record}
          documents={documents.data}
          {...(props.labels ? { labels: props.labels } : {})}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

function PrintDialog(props: {
  readonly table: TableView;
  readonly record: BuilderRecord;
  readonly labels?: RecordLabels;
  readonly documents: readonly DocumentView[];
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const fill = useDocumentFill(props.table);
  const [chosen, setChosen] = useState(props.documents[0]?.name ?? '');
  const current =
    props.documents.find((item) => item.name === chosen) ?? props.documents[0];
  const linked = useLinkedRecords(
    props.table,
    props.record,
    current ? linksOf(current.body) : [],
  );
  const parts = current
    ? fill(current, props.record, props.labels, linked)
    : [];
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {t('documents.printTitle', { id: props.record.id })}
          </DialogTitle>
        </DialogHeader>
        {props.documents.length > 1 ? (
          <label className='grid gap-1 text-sm'>
            {t('documents.document')}
            <select
              className={SELECT_CLASS}
              value={current?.name ?? ''}
              onChange={(event) => setChosen(event.target.value)}
            >
              {props.documents.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <DocumentSheet parts={parts} />
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            disabled={!current}
            onClick={() =>
              current &&
              printHtml(
                documentHtml(`${current.title} #${props.record.id}`, parts),
              )
            }
          >
            <Printer data-icon='inline-start' />
            {t('documents.print')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
