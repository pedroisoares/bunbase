import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link, useNavigate, useParams, useResolvedPath } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  BLOCK_KINDS,
  MAX_BLOCKS,
  type PageBlock,
  type PageView,
} from '../../shared/pages.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import {
  usePage,
  usePageAction,
  useTable,
  useTableViews,
  useTables,
} from '../api.js';
import { OPEN_PAGES_PATH } from '../routes.js';
import { DeletePageDialog } from '../components/page-dialogs.js';
import { ViewsEditor } from '../components/record-query.js';
import { Badge } from '../components/ui/badge.js';
import { buttonVariants } from '../components/ui/button-variants.js';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import { errorKey } from '../lib/names.js';
import {
  blockFieldOptions,
  blockProblems,
  blockTable,
  incomingLinks,
  moved,
  newBlock,
  newRelatedBlock,
  toggledField,
  type IncomingLink,
} from '../lib/page-draft.js';

function fieldTitle(field: FieldView, t: (key: string) => string): string {
  return field.kind === 'system'
    ? t(`table.systemTitles.${field.name}`)
    : field.title;
}

function BlockEditor(props: {
  /** The table the block shows fields from; missing while a related block's table loads. */
  readonly table?: TableView;
  /** For a related block, the links it may list by. */
  readonly links: readonly IncomingLink[];
  readonly block: PageBlock;
  readonly index: number;
  readonly count: number;
  readonly invalid: boolean;
  readonly onChange: (block: PageBlock) => void;
  readonly onMove: (by: -1 | 1) => void;
  readonly onRemove: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { block, table, index } = props;
  const kind = t(`blocks.kinds.${block.kind}`);
  return (
    <li
      className={
        props.invalid
          ? 'rounded-lg border border-destructive p-3'
          : 'rounded-lg border p-3'
      }
      aria-label={t('blocks.label', { index: index + 1, kind })}
    >
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex items-center gap-2'>
          <Badge variant='secondary'>{kind}</Badge>
          <span className='text-xs text-muted-foreground'>
            {t(`blocks.hints.${block.kind}`)}
          </span>
        </div>
        <div className='flex gap-1'>
          <Button
            size='icon-sm'
            variant='ghost'
            disabled={index === 0}
            aria-label={t('blocks.moveUp', { kind })}
            onClick={() => props.onMove(-1)}
          >
            <ArrowUp />
          </Button>
          <Button
            size='icon-sm'
            variant='ghost'
            disabled={index === props.count - 1}
            aria-label={t('blocks.moveDown', { kind })}
            onClick={() => props.onMove(1)}
          >
            <ArrowDown />
          </Button>
          <Button
            size='icon-sm'
            variant='ghost'
            disabled={props.count === 1}
            aria-label={t('blocks.remove', { kind })}
            onClick={props.onRemove}
          >
            <X />
          </Button>
        </div>
      </div>
      {block.kind === 'related' ? (
        <label className='mt-3 grid gap-1 text-sm'>
          {t('blocks.relatedVia')}
          <select
            className='h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'
            value={`${block.table ?? ''}.${block.via ?? ''}`}
            onChange={(event) => {
              const link = props.links.find(
                (item) =>
                  `${item.table.name}.${item.via.name}` === event.target.value,
              );
              if (link)
                props.onChange({
                  ...newRelatedBlock(link),
                  ...(block.title ? { title: block.title } : {}),
                });
            }}
          >
            {props.links.map((link) => (
              <option
                key={`${link.table.name}.${link.via.name}`}
                value={`${link.table.name}.${link.via.name}`}
              >
                {t('blocks.relatedOption', {
                  table: link.table.title,
                  field: link.via.title,
                })}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label className='mt-3 grid gap-1 text-sm'>
        {t('blocks.title')}
        <Input
          value={block.title ?? ''}
          maxLength={100}
          placeholder={t('blocks.titlePlaceholder')}
          onChange={(event) => {
            const { title: _title, ...rest } = block;
            props.onChange(
              event.target.value
                ? { ...rest, title: event.target.value }
                : rest,
            );
          }}
        />
      </label>
      <fieldset className='mt-3'>
        <legend className='text-sm'>{t('blocks.fields')}</legend>
        <div className='mt-1 flex flex-wrap gap-x-4 gap-y-1'>
          {(table ? blockFieldOptions(block.kind, table) : []).map((field) => {
            const locked =
              block.kind === 'form' &&
              field.kind !== 'system' &&
              field.required;
            return (
              <label
                key={field.name}
                className='flex items-center gap-2 text-sm'
              >
                <input
                  type='checkbox'
                  className='size-4'
                  checked={block.fields.includes(field.name)}
                  disabled={locked}
                  onChange={(event) =>
                    props.onChange({
                      ...block,
                      fields: toggledField(
                        table ?? { fields: [] },
                        block.fields,
                        field.name,
                        event.target.checked,
                      ),
                    })
                  }
                />
                {fieldTitle(field, t)}
                {locked ? (
                  <span className='text-xs text-muted-foreground'>
                    {t('blocks.required')}
                  </span>
                ) : null}
              </label>
            );
          })}
        </div>
      </fieldset>
      {block.kind === 'table' && table ? (
        <ViewsEditor
          table={table}
          views={block.views ?? []}
          onChange={(views) => {
            const { views: _views, ...rest } = block;
            props.onChange(views.length ? { ...rest, views } : rest);
          }}
        />
      ) : null}
      {props.invalid ? (
        <p role='alert' className='mt-2 text-sm text-destructive'>
          {t(
            block.kind === 'form' && block.fields.length > 0
              ? 'blocks.missingRequired'
              : 'blocks.noFields',
          )}
        </p>
      ) : null}
    </li>
  );
}

function Editor(props: {
  readonly page: PageView;
  readonly table: TableView;
  readonly listPath: string;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const navigate = useNavigate();
  const action = usePageAction();
  const { page, table } = props;
  const summaries = useTables();
  const others = useTableViews(
    (summaries.data ?? []).map((summary) => summary.name),
  );
  const links = incomingLinks(table.name, others);
  const [title, setTitle] = useState(page.title);
  const [description, setDescription] = useState(page.description ?? '');
  // Each block carries an id of its own while it is edited, so moving or changing one keeps its controls.
  const [items, setItems] = useState<{ id: number; block: PageBlock }[]>(() =>
    page.blocks.map((block, id) => ({
      id,
      // A related block's fields are checked against its table once it loads, when the page is saved.
      block:
        block.kind === 'related'
          ? block
          : {
              ...block,
              fields: block.fields.filter((name) =>
                table.fields.some((field) => field.name === name),
              ),
            },
    })),
  );
  const [nextId, setNextId] = useState(page.blocks.length);
  const blocks = items.map((item) => item.block);
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const problems = blockProblems(table, blocks);
  const ready = title.trim() !== '' && problems.length === 0;

  const change = (next: { id: number; block: PageBlock }[]) => {
    setItems(next);
    setSaved(false);
  };

  return (
    <section className='w-full max-w-4xl space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
      <header className='flex flex-wrap items-start justify-between gap-3'>
        <div className='min-w-0'>
          <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em]'>
            {page.title}
          </h1>
          <p className='mt-1 text-sm text-muted-foreground'>
            <code className='text-xs'>{page.name}</code>
            {' · '}
            {t('pages.showsTable', { table: table.title })}
          </p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <Link
            to={`${OPEN_PAGES_PATH}/${encodeURIComponent(page.name)}`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <ExternalLink data-icon='inline-start' />
            {t('pages.open')}
          </Link>
          <Button
            variant='destructive'
            size='sm'
            onClick={() => setDeleting(true)}
          >
            <Trash2 data-icon='inline-start' />
            {t('pages.delete')}
          </Button>
        </div>
      </header>

      <section className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'>
        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='grid gap-1 text-sm'>
            {t('pages.pageTitle')}
            <Input
              value={title}
              maxLength={100}
              onChange={(event) => {
                setTitle(event.target.value);
                setSaved(false);
              }}
            />
          </label>
          <label className='grid gap-1 text-sm'>
            {t('tables.description')}
            <Input
              value={description}
              maxLength={500}
              onChange={(event) => {
                setDescription(event.target.value);
                setSaved(false);
              }}
            />
          </label>
        </div>
      </section>

      <section className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'>
        <h2 className='text-base font-semibold'>{t('blocks.heading')}</h2>
        <p className='mt-1 text-sm text-muted-foreground'>
          {t('blocks.description')}
        </p>
        <ol className='mt-3 space-y-3'>
          {items.map((item, index) => (
            <BlockEditor
              key={item.id}
              table={blockTable(item.block, table, others)}
              links={links}
              block={item.block}
              index={index}
              count={items.length}
              invalid={problems.includes(index)}
              onChange={(block) =>
                change(
                  items.map((other) =>
                    other.id === item.id ? { id: item.id, block } : other,
                  ),
                )
              }
              onMove={(by) => change(moved(items, index, by))}
              onRemove={() =>
                change(items.filter((other) => other.id !== item.id))
              }
            />
          ))}
        </ol>
        <div className='mt-3 flex flex-wrap items-center gap-2'>
          <span className='text-sm text-muted-foreground'>
            {t('blocks.add')}
          </span>
          {BLOCK_KINDS.map((kind) => (
            <Button
              key={kind}
              variant='outline'
              size='sm'
              disabled={
                blocks.length >= MAX_BLOCKS ||
                (kind === 'related' && links.length === 0)
              }
              title={
                kind === 'related' && links.length === 0
                  ? t('blocks.noLinks')
                  : undefined
              }
              onClick={() => {
                const [link] = links;
                change([
                  ...items,
                  {
                    id: nextId,
                    block:
                      kind === 'related' && link
                        ? newRelatedBlock(link)
                        : newBlock(kind, table),
                  },
                ]);
                setNextId(nextId + 1);
              }}
            >
              <Plus data-icon='inline-start' />
              {t(`blocks.kinds.${kind}`)}
            </Button>
          ))}
        </div>
      </section>

      <div className='flex flex-wrap items-center justify-end gap-3'>
        {action.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(action.error))}
          </p>
        ) : saved ? (
          <p role='status' className='text-sm text-muted-foreground'>
            {t('pages.saved')}
          </p>
        ) : null}
        <Button
          disabled={!ready || action.isPending}
          onClick={() =>
            action.mutate(
              {
                type: 'update',
                name: page.name,
                patch: {
                  title: title.trim(),
                  description: description.trim() || null,
                  blocks,
                },
              },
              { onSuccess: () => setSaved(true) },
            )
          }
        >
          {t('actions.save')}
        </Button>
      </div>

      {deleting ? (
        <DeletePageDialog
          page={page}
          onClose={() => setDeleting(false)}
          onDeleted={() => void navigate(props.listPath)}
        />
      ) : null}
    </section>
  );
}

/** Visual builder › a page: its titles and blocks, which anyone who holds «Use» may change. */
export default function PageEditorPage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const name = useParams().page ?? '';
  const listPath = useResolvedPath('../..', { relative: 'path' }).pathname;
  const page = usePage(name);
  const table = useTable(page.data?.table ?? '', page.isSuccess);
  usePageBreadcrumb([
    { label: t('page.title'), to: listPath },
    { label: page.data?.title ?? name },
  ]);

  if (page.isError || table.isError)
    return (
      <p role='alert' className='p-4 text-sm text-destructive sm:p-6 md:p-8'>
        {t(page.isError ? 'pages.loadFailed' : 'pages.tableMissing')}
      </p>
    );
  if (page.isPending || table.isPending)
    return (
      <p
        role='status'
        className='p-4 text-sm text-muted-foreground sm:p-6 md:p-8'
      >
        {t('page.loading')}
      </p>
    );
  return (
    <Editor
      key={page.data.name}
      page={page.data}
      table={table.data}
      listPath={listPath}
    />
  );
}
