import { useTranslation } from '@nocobase/i18n/client';
import {
  Check,
  ChevronRight,
  BellRing,
  Database,
  Download,
  Info,
  LayoutTemplate,
  Minus,
  Plus,
  Server,
} from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { Link, Outlet, useNavigate } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { RuleView } from '../../shared/rules.js';
import { usePages, useRules, useTables, useVisualBuilderMe } from '../api.js';
import { ExportDialog } from '../components/export-dialog.js';
import { ExternalAddDialog } from '../components/external-add-dialog.js';
import { ExternalSourcesPanel } from '../components/external-sources-panel.js';
import { CreatePageDialog } from '../components/page-dialogs.js';
import { RuleDialog } from '../components/rule-dialog.js';
import { Badge } from '../components/ui/badge.js';
import { CreateTableDialog } from '../components/table-dialogs.js';
import { Button } from '../components/ui/button.js';
import { useExternalTables } from '../external-api.js';
import { externalErrorKey } from '../lib/external.js';

function Permission(props: {
  readonly granted: boolean;
  readonly label: string;
  readonly state: string;
}): ReactElement {
  const Icon = props.granted ? Check : Minus;
  return (
    <li className='flex items-start gap-3 py-2'>
      <Icon
        aria-hidden
        className={
          props.granted
            ? 'mt-0.5 size-4 shrink-0 text-primary'
            : 'mt-0.5 size-4 shrink-0 text-muted-foreground'
        }
      />
      <div className='min-w-0'>
        <p className='text-sm font-medium'>{props.label}</p>
        <p className='text-sm text-muted-foreground'>{props.state}</p>
      </div>
    </li>
  );
}

function Card(props: {
  readonly title: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='text-base font-semibold'>{props.title}</h2>
        {props.action}
      </div>
      <div className='mt-3'>{props.children}</div>
    </section>
  );
}

function TableList(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const tables = useTables();
  if (tables.isError)
    return (
      <p role='alert' className='text-sm text-destructive'>
        {t('tables.loadFailed')}
      </p>
    );
  if (tables.isPending)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        {t('page.loading')}
      </p>
    );
  if (tables.data.length === 0)
    return (
      <div className='flex flex-col items-center gap-2 py-6 text-center'>
        <Database aria-hidden className='size-6 text-muted-foreground' />
        <p className='text-sm font-medium'>{t('tables.empty')}</p>
        <p className='max-w-md text-sm text-muted-foreground'>
          {t('tables.emptyDescription')}
        </p>
      </div>
    );
  return (
    <ul className='divide-y'>
      {tables.data.map((table) => (
        <li key={table.name}>
          <Link
            to={`tables/${encodeURIComponent(table.name)}`}
            className='flex items-center gap-3 rounded-md px-1 py-3 hover:bg-muted/50'
          >
            <div className='min-w-0 flex-1'>
              <p className='text-sm font-medium'>{table.title}</p>
              <p className='truncate text-sm text-muted-foreground'>
                <code className='text-xs'>{table.name}</code>
                {table.description ? ` · ${table.description}` : ''}
              </p>
            </div>
            <ChevronRight
              aria-hidden
              className='size-4 shrink-0 text-muted-foreground'
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ExternalTableList(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const tables = useExternalTables();
  if (tables.isError)
    return (
      <p role='alert' className='text-sm text-destructive'>
        {t(externalErrorKey(tables.error))}
      </p>
    );
  if (tables.isPending)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        {t('page.loading')}
      </p>
    );
  if (tables.data.length === 0)
    return (
      <div className='flex flex-col items-center gap-2 py-6 text-center'>
        <Server aria-hidden className='size-6 text-muted-foreground' />
        <p className='text-sm font-medium'>{t('external.empty')}</p>
        <p className='max-w-md text-sm text-muted-foreground'>
          {t('external.emptyDescription')}
        </p>
      </div>
    );
  return (
    <ul className='divide-y'>
      {tables.data.map((table) => (
        <li key={table.name}>
          <Link
            to={`external/${encodeURIComponent(table.name)}`}
            className='flex items-center gap-3 rounded-md px-1 py-3 hover:bg-muted/50'
          >
            <div className='min-w-0 flex-1'>
              <p className='text-sm font-medium'>{table.title}</p>
              <p className='truncate text-sm text-muted-foreground'>
                <code className='text-xs'>{table.name}</code>
                {' · '}
                {t('external.source', {
                  connection: table.connection,
                  table: table.tableName,
                })}
              </p>
            </div>
            <Badge variant='outline'>{t('external.readOnlyBadge')}</Badge>
            <ChevronRight
              aria-hidden
              className='size-4 shrink-0 text-muted-foreground'
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function PageList(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const pages = usePages();
  const tables = useTables();
  if (pages.isError)
    return (
      <p role='alert' className='text-sm text-destructive'>
        {t('pages.loadFailed')}
      </p>
    );
  if (pages.isPending)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        {t('page.loading')}
      </p>
    );
  if (pages.data.length === 0)
    return (
      <div className='flex flex-col items-center gap-2 py-6 text-center'>
        <LayoutTemplate aria-hidden className='size-6 text-muted-foreground' />
        <p className='text-sm font-medium'>{t('pages.empty')}</p>
        <p className='max-w-md text-sm text-muted-foreground'>
          {t('pages.emptyDescription')}
        </p>
      </div>
    );
  const titles = new Map(
    (tables.data ?? []).map((table) => [table.name, table.title]),
  );
  return (
    <ul className='divide-y'>
      {pages.data.map((page) => (
        <li key={page.name}>
          <Link
            to={`pages/${encodeURIComponent(page.name)}`}
            className='flex items-center gap-3 rounded-md px-1 py-3 hover:bg-muted/50'
          >
            <div className='min-w-0 flex-1'>
              <p className='text-sm font-medium'>{page.title}</p>
              <p className='truncate text-sm text-muted-foreground'>
                <code className='text-xs'>{page.name}</code>
                {' · '}
                {t('pages.showsTable', {
                  table: titles.get(page.table) ?? page.table,
                })}
              </p>
            </div>
            <ChevronRight
              aria-hidden
              className='size-4 shrink-0 text-muted-foreground'
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function RuleList(props: {
  readonly onOpen: (rule: RuleView) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const rules = useRules();
  const tables = useTables();
  if (rules.isError)
    return (
      <p role='alert' className='text-sm text-destructive'>
        {t('rules.loadFailed')}
      </p>
    );
  if (rules.isPending)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        {t('page.loading')}
      </p>
    );
  if (rules.data.length === 0)
    return (
      <div className='flex flex-col items-center gap-2 py-6 text-center'>
        <BellRing aria-hidden className='size-6 text-muted-foreground' />
        <p className='text-sm font-medium'>{t('rules.empty')}</p>
        <p className='max-w-md text-sm text-muted-foreground'>
          {t('rules.emptyDescription')}
        </p>
      </div>
    );
  const titles = new Map(
    (tables.data ?? []).map((table) => [table.name, table.title]),
  );
  return (
    <ul className='divide-y'>
      {rules.data.map((rule) => (
        <li key={rule.name}>
          <button
            type='button'
            onClick={() => props.onOpen(rule)}
            className='flex w-full items-center gap-3 rounded-md px-1 py-3 text-left hover:bg-muted/50'
          >
            <div className='min-w-0 flex-1'>
              <p className='text-sm font-medium'>{rule.title}</p>
              <p className='truncate text-sm text-muted-foreground'>
                {t(`rules.summary.${rule.event}`, {
                  table: titles.get(rule.table) ?? rule.table,
                })}
              </p>
            </div>
            {rule.enabled ? null : (
              <Badge variant='outline'>{t('rules.off')}</Badge>
            )}
            <ChevronRight
              aria-hidden
              className='size-4 shrink-0 text-muted-foreground'
            />
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * System settings › Data › Visual builder: the entry to building systems without code or AI. It shows what the
 * signed-in person may do here, the tables the builder owns (with «Manage tables» it creates them) and the pages it
 * made for the people who use a system, the tables of external databases it reads, and the rules that notify people when records change. A table opens over it at `tables/:table`, an external table at `external/:table`, a page at `pages/:page`.
 */
export default function VisualBuilderPage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const me = useVisualBuilderMe();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [creatingPage, setCreatingPage] = useState(false);
  const [rule, setRule] = useState<RuleView | 'new' | undefined>();
  const [exporting, setExporting] = useState(false);
  const [addingExternal, setAddingExternal] = useState(false);
  const manage = me.data?.manageTables === true;

  return (
    <>
      <section className='w-full max-w-4xl space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
        <header>
          <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em]'>
            {t('page.title')}
          </h1>
          <p className='mt-1 max-w-3xl text-sm leading-6 text-muted-foreground sm:mt-2'>
            {t('page.description')}
          </p>
        </header>

        <div className='flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-sm'>
          <Info aria-hidden className='mt-0.5 size-4 shrink-0' />
          <p>{t('page.restricted')}</p>
        </div>

        <Card
          title={t('tables.title')}
          action={
            manage ? (
              <Button size='sm' onClick={() => setCreating(true)}>
                <Plus data-icon='inline-start' />
                {t('tables.new')}
              </Button>
            ) : null
          }
        >
          <TableList />
        </Card>

        <Card
          title={t('external.title')}
          action={
            manage ? (
              <Button size='sm' onClick={() => setAddingExternal(true)}>
                <Plus data-icon='inline-start' />
                {t('external.add.open')}
              </Button>
            ) : null
          }
        >
          <ExternalTableList />
        </Card>

        {manage ? (
          <Card title={t('external.sources.title')}>
            <ExternalSourcesPanel />
          </Card>
        ) : null}

        <Card
          title={t('pages.heading')}
          action={
            <Button size='sm' onClick={() => setCreatingPage(true)}>
              <Plus data-icon='inline-start' />
              {t('pages.new')}
            </Button>
          }
        >
          <PageList />
        </Card>

        <Card
          title={t('rules.heading')}
          action={
            <Button size='sm' onClick={() => setRule('new')}>
              <Plus data-icon='inline-start' />
              {t('rules.new')}
            </Button>
          }
        >
          <RuleList onOpen={setRule} />
        </Card>

        {manage ? (
          <Card
            title={t('export.heading')}
            action={
              <Button
                size='sm'
                variant='outline'
                onClick={() => setExporting(true)}
              >
                <Download data-icon='inline-start' />
                {t('export.open')}
              </Button>
            }
          >
            <p className='text-sm text-muted-foreground'>
              {t('export.summary')}
            </p>
          </Card>
        ) : null}

        {me.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('page.loadFailed')}
          </p>
        ) : me.isPending ? (
          <p role='status' className='text-sm text-muted-foreground'>
            {t('page.loading')}
          </p>
        ) : (
          <Card title={t('permissions.title')}>
            <ul className='divide-y'>
              <Permission
                granted
                label={t('permissions.use')}
                state={t('permissions.useGranted')}
              />
              <Permission
                granted={me.data.manageTables}
                label={t('permissions.manage')}
                state={
                  me.data.manageTables
                    ? t('permissions.manageGranted')
                    : t('permissions.manageMissing')
                }
              />
            </ul>
          </Card>
        )}
      </section>
      {creating ? (
        <CreateTableDialog
          onClose={() => setCreating(false)}
          onCreated={(table) => {
            setCreating(false);
            void navigate(`tables/${encodeURIComponent(table.name)}`);
          }}
        />
      ) : null}
      {creatingPage ? (
        <CreatePageDialog
          onClose={() => setCreatingPage(false)}
          onCreated={(page) => {
            setCreatingPage(false);
            void navigate(`pages/${encodeURIComponent(page.name)}`);
          }}
        />
      ) : null}
      {rule ? (
        <RuleDialog
          key={rule === 'new' ? 'new' : rule.name}
          {...(rule === 'new' ? {} : { rule })}
          onClose={() => setRule(undefined)}
        />
      ) : null}
      {exporting ? <ExportDialog onClose={() => setExporting(false)} /> : null}
      {addingExternal ? (
        <ExternalAddDialog
          onClose={() => setAddingExternal(false)}
          onAdded={(tables) => {
            setAddingExternal(false);
            const [first] = tables;
            if (tables.length === 1 && first)
              void navigate(`external/${encodeURIComponent(first.name)}`);
          }}
        />
      ) : null}
      <Outlet />
    </>
  );
}
