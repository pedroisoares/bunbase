import { ApiClientError, usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Lock, PencilRuler } from 'lucide-react';
import type { ReactElement } from 'react';
import {
  useLocation,
  useNavigate,
  useParams,
  useResolvedPath,
  useSearchParams,
} from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { OpenPageView } from '../../shared/pages.js';
import { labelFieldOf } from '../../shared/tables.js';
import { usePageView, useRecord, useVisualBuilderMe } from '../api.js';
import { DESIGN_PARAM, blockKeys } from '../lib/page-draft.js';
import { PageBlocks } from '../components/page-layout.js';
import { PageDesigner } from '../components/page-designer.js';
import { Button } from '../components/ui/button.js';

/** The page a record page was opened from, kept in the navigation's state for its breadcrumb. */
interface OpenedFrom {
  readonly title: string;
  readonly path: string;
}

function openedFrom(state: unknown): OpenedFrom | undefined {
  const from = (state as { from?: Partial<OpenedFrom> } | null)?.from;
  return typeof from?.title === 'string' && typeof from.path === 'string'
    ? { title: from.title, path: from.path }
    : undefined;
}

/** The id in a record page's address, when it is one: a whole number above zero. */
function recordIdOf(param: string | undefined): number | undefined | null {
  if (param === undefined) return undefined;
  const id = Number(param);
  return /^[1-9][0-9]*$/.test(param) && Number.isSafeInteger(id) ? id : null;
}

/** The heading of a page opened on a record: the record's label, or the page's title, and its number. */
function RecordHeading(props: {
  readonly view: OpenPageView;
  readonly record: number;
}): ReactElement {
  const record = useRecord(props.view.table.name, props.record);
  const field = labelFieldOf(props.view.table);
  const label = field ? record.data?.[field] : undefined;
  return (
    <>
      {typeof label === 'string' && label ? label : props.view.page.title}{' '}
      <span className='font-normal text-muted-foreground'>
        (#{props.record})
      </span>
    </>
  );
}

/**
 * A builder page as the people who use it see it: its blocks, as their grants on its table allow. Opened on a record
 * (`/pages/{name}/{id}`), its details and related blocks show that record, under the record's label. Whoever holds
 * «Visual builder · Use» also gets «Edit page», which turns the page into its editing mode in place (`?design=1`).
 */
export default function OpenPage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const params = useParams();
  const name = params.page ?? '';
  const record = recordIdOf(params.record);
  const pagesPath = useResolvedPath(record === undefined ? '..' : '../..', {
    relative: 'path',
  }).pathname.replace(/\/$/u, '');
  const location = useLocation();
  const navigate = useNavigate();
  const from = record === undefined ? undefined : openedFrom(location.state);
  const view = usePageView(name);
  // `GET /me` answers only to the people who hold «Visual builder · Use»; everyone else gets no editing mode.
  const me = useVisualBuilderMe();
  const [search, setSearch] = useSearchParams();
  const designing = me.isSuccess && search.get(DESIGN_PARAM) === '1';
  const setDesigning = (on: boolean) =>
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        if (on) next.set(DESIGN_PARAM, '1');
        else next.delete(DESIGN_PARAM);
        return next;
      },
      { replace: true, state: location.state as unknown },
    );
  const pageTitle = view.data?.page.title ?? name;
  usePageBreadcrumb([
    { label: t('openPages.title'), to: pagesPath },
    ...(from ? [{ label: from.title, to: from.path }] : []),
    ...(typeof record === 'number'
      ? [
          { label: pageTitle, to: `${pagesPath}/${name}` },
          { label: `#${String(record)}` },
        ]
      : [{ label: pageTitle }]),
  ]);
  const shown = typeof record === 'number' ? record : undefined;

  let body: ReactElement;
  if (record === null)
    body = (
      <p role='alert' className='text-sm text-destructive'>
        {t('openPages.recordNotFound')}
      </p>
    );
  else if (view.isError) {
    const status =
      view.error instanceof ApiClientError ? view.error.status : undefined;
    body =
      status === 403 ? (
        <div className='flex flex-col items-center gap-2 rounded-lg border bg-card py-10 text-center'>
          <Lock aria-hidden className='size-6 text-muted-foreground' />
          <p className='text-sm font-medium'>{t('openPages.noAccess')}</p>
          <p className='max-w-md text-sm text-muted-foreground'>
            {t('openPages.noAccessDescription')}
          </p>
        </div>
      ) : (
        <p role='alert' className='text-sm text-destructive'>
          {t(status === 404 ? 'openPages.notFound' : 'openPages.loadFailed')}
        </p>
      );
  } else if (view.isPending)
    body = (
      <p role='status' className='text-sm text-muted-foreground'>
        {t('page.loading')}
      </p>
    );
  else if (designing)
    return (
      <PageDesigner
        view={view.data}
        {...(shown !== undefined ? { record: shown } : {})}
        onClose={() => setDesigning(false)}
      />
    );
  else {
    const here = view.data.page;
    body = (
      <PageBlocks
        view={view.data}
        blocks={here.blocks}
        keys={blockKeys(here.blocks)}
        {...(shown !== undefined ? { record: shown } : {})}
        onOpen={(page, id) =>
          void navigate(`${pagesPath}/${page}/${String(id)}`, {
            state: {
              from: {
                title: here.title,
                path: `${location.pathname}${location.search}`,
              },
            },
          })
        }
        onDeleted={() =>
          void navigate(from?.path ?? `${pagesPath}/${name}`, {
            replace: true,
          })
        }
      />
    );
  }

  return (
    <section
      className={`w-full space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8 ${view.data?.page.wide ? '' : 'max-w-5xl'}`}
    >
      {view.isSuccess && record !== null ? (
        <header className='flex flex-wrap items-start justify-between gap-3'>
          <div className='min-w-0'>
            <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em]'>
              {shown !== undefined ? (
                <RecordHeading view={view.data} record={shown} />
              ) : (
                view.data.page.title
              )}
            </h1>
            {view.data.page.description && shown === undefined ? (
              <p className='mt-1 max-w-3xl text-sm leading-6 text-muted-foreground'>
                {view.data.page.description}
              </p>
            ) : null}
          </div>
          {me.isSuccess ? (
            <Button
              variant='outline'
              size='sm'
              onClick={() => setDesigning(true)}
            >
              <PencilRuler data-icon='inline-start' />
              {t('designer.edit')}
            </Button>
          ) : null}
        </header>
      ) : null}
      {body}
    </section>
  );
}
