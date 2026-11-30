import { useTranslation } from '@nocobase/i18n/client';
import { Check, Database, Info, Minus } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { useVisualBuilderMe } from '../api.js';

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
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section className='rounded-lg border bg-card p-4 text-card-foreground sm:p-6'>
      <h2 className='text-base font-semibold'>{props.title}</h2>
      <div className='mt-3'>{props.children}</div>
    </section>
  );
}

/**
 * System settings › Data › Visual builder: the entry to building systems without code or AI. It shows what the
 * signed-in person may do here and the tables the builder owns, which it holds none of yet.
 */
export default function VisualBuilderPage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const me = useVisualBuilderMe();

  return (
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

      <Card title={t('tables.title')}>
        <div className='flex flex-col items-center gap-2 py-6 text-center'>
          <Database aria-hidden className='size-6 text-muted-foreground' />
          <p className='text-sm font-medium'>{t('tables.empty')}</p>
          <p className='max-w-md text-sm text-muted-foreground'>
            {t('tables.emptyDescription')}
          </p>
        </div>
      </Card>
    </section>
  );
}
