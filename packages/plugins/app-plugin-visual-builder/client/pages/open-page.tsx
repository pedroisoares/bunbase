import { ApiClientError, usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Lock } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useParams, useResolvedPath } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { OpenPageView } from '../../shared/pages.js';
import { usePageView } from '../api.js';
import { blockKeys } from '../lib/page-draft.js';
import {
  DetailsBlock,
  FormBlock,
  RelatedBlock,
  TableBlock,
} from '../components/page-blocks.js';

function Blocks(props: { readonly view: OpenPageView }): ReactElement {
  const { page, table, related } = props.view;
  const [selected, setSelected] = useState<number>();
  const selectable = page.blocks.some(
    (block) => block.kind === 'details' || block.kind === 'related',
  );
  const keys = blockKeys(page.blocks);
  return (
    <div className='space-y-4'>
      {page.blocks.map((block, index) => {
        switch (block.kind) {
          case 'table':
            return (
              <TableBlock
                key={keys[index]}
                table={table}
                block={block}
                selectable={selectable}
                selected={selected}
                onSelect={setSelected}
              />
            );
          case 'form':
            return <FormBlock key={keys[index]} table={table} block={block} />;
          case 'details':
            return (
              <DetailsBlock
                key={keys[index]}
                table={table}
                block={block}
                selected={selected}
                onDeleted={() => setSelected(undefined)}
              />
            );
          case 'related': {
            // A block whose table the person may not read, or that no longer links here, is not shown.
            const other = related.find((item) => item.name === block.table);
            const via = other?.fields.find((field) => field.name === block.via);
            if (!other || via?.kind !== 'link' || via.target !== table.name)
              return null;
            return (
              <RelatedBlock
                key={keys[index]}
                table={other}
                block={block}
                via={via.name}
                selected={selected}
              />
            );
          }
        }
      })}
    </div>
  );
}

/** A builder page as the people who use it see it: its blocks, as their grants on its table allow. */
export default function OpenPage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const name = useParams().page ?? '';
  const listPath = useResolvedPath('..', { relative: 'path' }).pathname;
  const view = usePageView(name);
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
  else body = <Blocks view={view.data} />;

  return (
    <section className='w-full max-w-5xl space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'>
      {view.isSuccess ? (
        <header>
          <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em]'>
            {view.data.page.title}
          </h1>
          {view.data.page.description ? (
            <p className='mt-1 max-w-3xl text-sm leading-6 text-muted-foreground'>
              {view.data.page.description}
            </p>
          ) : null}
        </header>
      ) : null}
      {body}
    </section>
  );
}
