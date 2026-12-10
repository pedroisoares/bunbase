import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRight, LayoutTemplate } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, Outlet } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { usePageViews } from '../api.js';
import { useExternalDataTables } from '../external-api.js';

function PageCards(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const pages = usePageViews();
  if (pages.isError)
    return (
      <p role='alert' className='text-sm text-destructive'>
        {t('openPages.loadFailed')}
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
      <div className='flex flex-col items-center gap-2 rounded-lg border bg-card py-10 text-center'>
        <LayoutTemplate aria-hidden className='size-6 text-muted-foreground' />
        <p className='text-sm font-medium'>{t('openPages.empty')}</p>
        <p className='max-w-md text-sm text-muted-foreground'>
          {t('openPages.emptyDescription')}
        </p>
      </div>
    );
  return (
    <ul className='grid gap-3 sm:grid-cols-2'>
      {pages.data.map((page) => (
        <li key={page.name}>
          <Link
            to={encodeURIComponent(page.name)}
            className='flex h-full items-start gap-3 rounded-lg border bg-card p-4 text-card-foreground hover:bg-muted/50'
          >
            <div className='min-w-0 flex-1'>
              <p className='font-medium'>{page.title}</p>
              {page.description ? (
                <p className='mt-1 text-sm text-muted-foreground'>
                  {page.description}
                </p>
              ) : null}
            </div>
            <ChevronRight
              aria-hidden
              className='mt-0.5 size-4 shrink-0 text-muted-foreground'
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The external tables the signed-in person may read, each opening read-only at `external/:table`; nothing when there are none. */
function ExternalTableCards(): ReactElement | null {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const tables = useExternalDataTables();
  if (!tables.data?.length) return null;
  return (
    <section className='space-y-3'>
      <h2 className='text-base font-semibold'>{t('external.openTitle')}</h2>
      <ul className='grid gap-3 sm:grid-cols-2'>
        {tables.data.map((table) => (
          <li key={table.name}>
            <Link
              to={`external/${encodeURIComponent(table.name)}`}
              className='flex h-full items-start gap-3 rounded-lg border bg-card p-4 text-card-foreground hover:bg-muted/50'
            >
              <div className='min-w-0 flex-1'>
                <p className='font-medium'>{table.title}</p>
                {table.description ? (
                  <p className='mt-1 text-sm text-muted-foreground'>
                    {table.description}
                  </p>
                ) : null}
              </div>
              <ChevronRight
                aria-hidden
                className='mt-0.5 size-4 shrink-0 text-muted-foreground'
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** «Pages»: the builder's pages the signed-in person may open, with one opening over the list at `:page`. */
export default function PagesIndexPage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  return (
    <>
      <section className='w-full max-w-4xl space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
        <header>
          <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em]'>
            {t('openPages.title')}
          </h1>
          <p className='mt-1 max-w-3xl text-sm leading-6 text-muted-foreground'>
            {t('openPages.description')}
          </p>
        </header>
        <PageCards />
        <ExternalTableCards />
      </section>
      <Outlet />
    </>
  );
}
