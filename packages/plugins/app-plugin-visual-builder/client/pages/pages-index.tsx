import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRight, LayoutTemplate } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, Outlet } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { usePageViews } from '../api.js';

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
      </section>
      <Outlet />
    </>
  );
}
