import { useTranslation } from '@nocobase/i18n/client';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  MAX_DOCUMENT_LENGTH,
  TODAY,
  isDocumentName,
  renderDocument,
  type DocumentView,
} from '../../shared/documents.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import { useDocumentAction, useDocuments, useTableViews } from '../api.js';
import { errorKey, suggestName } from '../lib/names.js';
import { DocumentSheet } from './document-print.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Input } from './ui/input.js';

const TEXTAREA_CLASS =
  'w-full rounded-lg border border-input bg-transparent px-2.5 py-1 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';
const SELECT_CLASS =
  'h-8 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/**
 * The table page's «Documents» tab: the documents a record of the table prints, such as a work order or a receipt,
 * each written as text with the record's fields in it.
 */
export function DocumentsPanel(props: {
  readonly table: TableView;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const documents = useDocuments(props.table.name);
  const action = useDocumentAction();
  const [open, setOpen] = useState<DocumentView | 'new'>();
  return (
    <div className='space-y-3'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='text-base font-semibold'>{t('documents.title')}</h2>
        <Button size='sm' onClick={() => setOpen('new')}>
          <Plus data-icon='inline-start' />
          {t('documents.new')}
        </Button>
      </div>
      <p className='text-sm text-muted-foreground'>
        {t('documents.description')}
      </p>
      {documents.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(errorKey(documents.error))}
        </p>
      ) : documents.data?.length ? (
        <ul className='divide-y rounded-lg border'>
          {documents.data.map((item) => (
            <li
              key={item.name}
              className='flex items-center justify-between gap-2 px-3 py-2'
            >
              <div className='min-w-0'>
                <p className='font-medium'>{item.title}</p>
                <p className='text-xs text-muted-foreground'>
                  <code>{item.name}</code>
                </p>
              </div>
              <div className='flex gap-1'>
                <Button
                  size='icon-sm'
                  variant='ghost'
                  aria-label={t('documents.edit', { title: item.title })}
                  onClick={() => setOpen(item)}
                >
                  <Pencil />
                </Button>
                <Button
                  size='icon-sm'
                  variant='ghost'
                  aria-label={t('documents.delete', { title: item.title })}
                  disabled={action.isPending}
                  onClick={() =>
                    action.mutate({ type: 'delete', name: item.name })
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : documents.data ? (
        <p className='text-sm text-muted-foreground'>{t('documents.empty')}</p>
      ) : null}
      {open ? (
        <DocumentDialog
          table={props.table}
          {...(open === 'new' ? {} : { document: open })}
          onClose={() => setOpen(undefined)}
        />
      ) : null}
    </div>
  );
}

/** The text a new document starts with: a heading and the table's fields, one a line. */
function starter(table: TableView): string {
  const lines = table.fields
    .filter((field) => field.kind !== 'attachment' && field.kind !== 'system')
    .map((field) => `**${field.title}:** {{${field.name}}}`);
  return `# ${table.title} {{id}}\n\n${lines.join('\n')}\n\n{{${TODAY}}}`;
}

function DocumentDialog(props: {
  readonly table: TableView;
  readonly document?: DocumentView;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const action = useDocumentAction();
  const editing = props.document;
  const [title, setTitle] = useState(editing?.title ?? '');
  const [name, setName] = useState(editing?.name ?? '');
  const [named, setNamed] = useState(false);
  const [body, setBody] = useState(() => editing?.body ?? starter(props.table));
  const textRef = useRef<HTMLTextAreaElement>(null);
  const shownName = editing || named ? name : suggestName(title);
  const fields = props.table.fields.filter(
    (field) => field.kind !== 'attachment',
  );
  const links = fields.filter((field) => field.kind === 'link' && field.target);
  const targets = useTableViews([
    ...new Set(links.map((field) => field.target ?? '')),
  ]);
  // The fields of the records the link fields link to, each written `{{link.field}}`.
  const linkedFields = links.map((link) => ({
    link,
    fields: (
      targets.find((target) => target.name === link.target)?.fields ?? []
    ).filter((field) => field.kind !== 'attachment'),
  }));
  const fieldTitle = (field: FieldView) =>
    field.kind === 'system'
      ? t(`table.systemTitles.${field.name}`)
      : field.title;
  // The preview shows each placeholder by the title of its field.
  const titles = new Map<string, string>([
    ...fields.map((field) => [field.name, fieldTitle(field)] as const),
    ...linkedFields.flatMap(({ link, fields: linked }) =>
      linked.map(
        (field) =>
          [
            `${link.name}.${field.name}`,
            `${link.title} › ${fieldTitle(field)}`,
          ] as const,
      ),
    ),
  ]);
  const preview = renderDocument(body, (placeholder) =>
    placeholder === TODAY
      ? `«${t('documents.today')}»`
      : `«${titles.get(placeholder) ?? placeholder}»`,
  );
  const ready =
    title.trim() !== '' &&
    isDocumentName(shownName) &&
    body.trim() !== '' &&
    body.length <= MAX_DOCUMENT_LENGTH;

  const insert = (placeholder: string) => {
    const area = textRef.current;
    const mark = `{{${placeholder}}}`;
    if (!area) {
      setBody(body + mark);
      return;
    }
    const start = area.selectionStart;
    const end = area.selectionEnd;
    setBody(body.slice(0, start) + mark + body.slice(end));
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(start + mark.length, start + mark.length);
    });
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>
            {editing
              ? t('documents.edit', { title: editing.title })
              : t('documents.new')}
          </DialogTitle>
        </DialogHeader>
        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='grid gap-1 text-sm'>
            {t('fields.title')}
            <Input
              value={title}
              maxLength={100}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className='grid gap-1 text-sm'>
            {t('fields.name')}
            <Input
              value={shownName}
              disabled={!!editing}
              maxLength={40}
              onChange={(event) => {
                setNamed(true);
                setName(event.target.value);
              }}
            />
          </label>
        </div>
        <div className='grid gap-4 md:grid-cols-2'>
          <div className='grid content-start gap-2'>
            <label className='grid gap-1 text-sm'>
              {t('documents.body')}
              <textarea
                ref={textRef}
                rows={16}
                className={TEXTAREA_CLASS}
                value={body}
                maxLength={MAX_DOCUMENT_LENGTH}
                onChange={(event) => setBody(event.target.value)}
              />
            </label>
            <label className='flex flex-wrap items-center gap-2 text-sm'>
              {t('documents.insert')}
              <select
                className={SELECT_CLASS}
                value=''
                onChange={(event) => {
                  if (event.target.value) insert(event.target.value);
                }}
              >
                <option value=''>{t('documents.chooseField')}</option>
                {fields.map((field) => (
                  <option key={field.name} value={field.name}>
                    {fieldTitle(field)}
                  </option>
                ))}
                <option value={TODAY}>{t('documents.today')}</option>
                {linkedFields.map(({ link, fields: linked }) =>
                  linked.length ? (
                    <optgroup key={link.name} label={link.title}>
                      {linked.map((field) => (
                        <option
                          key={field.name}
                          value={`${link.name}.${field.name}`}
                        >
                          {`${link.title} › ${fieldTitle(field)}`}
                        </option>
                      ))}
                    </optgroup>
                  ) : null,
                )}
              </select>
            </label>
            <p className='text-xs text-muted-foreground'>
              {t('documents.syntax', {
                field: `{{${fields.find(({ kind }) => kind !== 'system')?.name ?? 'id'}}}`,
              })}
            </p>
          </div>
          <div className='grid content-start gap-1 text-sm'>
            <span>{t('documents.preview')}</span>
            <DocumentSheet parts={preview} />
          </div>
        </div>
        {action.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(action.error))}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {t('actions.cancel')}
          </Button>
          <Button
            disabled={!ready || action.isPending}
            onClick={() =>
              action.mutate(
                editing
                  ? {
                      type: 'update',
                      name: editing.name,
                      patch: { title: title.trim(), body },
                    }
                  : {
                      type: 'create',
                      document: {
                        name: shownName,
                        title: title.trim(),
                        table: props.table.name,
                        body,
                      },
                    },
                { onSuccess: props.onClose },
              )
            }
          >
            {t('actions.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
