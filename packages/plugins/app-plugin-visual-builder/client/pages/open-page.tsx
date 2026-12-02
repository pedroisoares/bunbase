import { ApiClientError, usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Lock, PencilRuler } from 'lucide-react';
import type { ReactElement } from 'react';
import { useParams, useResolvedPath, useSearchParams } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { usePageView, useVisualBuilderMe } from '../api.js';
import { DESIGN_PARAM, blockKeys } from '../lib/page-draft.js';
import { PageBlocks } from '../components/page-layout.js';
import { PageDesigner } from '../components/page-designer.js';
import { Button } from '../components/ui/button.js';

/**
 * A builder page as the people who use it see it: its blocks, as their grants on its table allow. Whoever holds
 * «Visual builder · Use» also gets «Edit page», which turns the page into its editing mode in place (`?design=1`).
 */
export default function OpenPage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const name = useParams().page ?? '';
  const listPath = useResolvedPath('..', { relative: 'path' }).pathname;
  const view = usePageView(name);
  // `GET /me` answers only to the people who hold «Visual builder · Use»; everyone else gets no editing mode.
  const me = useVisualBuilderMe();
  const [params, setParams] = useSearchParams();
  const designing = me.isSuccess && params.get(DESIGN_PARAM) === '1';
  const setDesigning = (on: boolean) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (on) next.set(DESIGN_PARAM, '1');
        else next.delete(DESIGN_PARAM);
        return next;
      },
      { replace: true },
    );
  usePageBreadcrumb([
    { label: t('openPages.title'), to: listPath },
    { label: view.data?.page.title ?? name },
  ]);

  let body: ReactElement;
  if (view.isError) {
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
      <PageDesigner view={view.data} onClose={() => setDesigning(false)} />
    );
  else
    body = (
      <PageBlocks
        view={view.data}
        blocks={view.data.page.blocks}
        keys={blockKeys(view.data.page.blocks)}
      />
    );

  return (
    <section className='w-full max-w-5xl space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
      {view.isSuccess ? (
        <header className='flex flex-wrap items-start justify-between gap-3'>
          <div className='min-w-0'>
            <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em]'>
              {view.data.page.title}
            </h1>
            {view.data.page.description ? (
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
