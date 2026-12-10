import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { useParams, useResolvedPath } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { ExternalRecords } from '../components/external-records.js';
import { Badge } from '../components/ui/badge.js';
import { useExternalDataTable } from '../external-api.js';
import { externalErrorKey } from '../lib/external.js';

/** «Pages» › an external table: its records, read-only, for a person granted reading it. */
export default function ExternalDataPage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const name = useParams().table ?? '';
  const listPath = useResolvedPath('../..', { relative: 'path' }).pathname;
  const table = useExternalDataTable(name);
  usePageBreadcrumb([
    { label: t('openPages.title'), to: listPath },
    { label: table.data?.title ?? name },
  ]);

  if (table.isError)
    return (
      <p role='alert' className='p-4 text-sm text-destructive sm:p-6 md:p-8'>
        {t(externalErrorKey(table.error))}
      </p>
    );
  if (table.isPending)
    return (
      <p
        role='status'
        className='p-4 text-sm text-muted-foreground sm:p-6 md:p-8'
      >
        {t('page.loading')}
      </p>
    );
  return (
    <section className='w-full max-w-5xl space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
      <header>
        <h1 className='flex flex-wrap items-center gap-2 font-heading text-2xl font-semibold tracking-[-0.035em]'>
          {table.data.title}
          <Badge variant='outline'>{t('external.readOnlyBadge')}</Badge>
        </h1>
        {table.data.description ? (
          <p className='mt-1 max-w-3xl text-sm leading-6 text-muted-foreground'>
            {table.data.description}
          </p>
        ) : null}
      </header>
      <section className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'>
        <ExternalRecords table={table.data} />
      </section>
    </section>
  );
}
