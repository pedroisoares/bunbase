import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement, type ReactNode } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { OpenPageView, PageBlock } from '../../shared/pages.js';
import { widthClass } from '../lib/page-grid.js';
import {
  BlockCard,
  DetailsBlock,
  FormBlock,
  RelatedBlock,
  TableBlock,
} from './page-blocks.js';

/**
 * The blocks of a page, top to bottom, as the person sees them. A details or related block follows the row selected in
 * a table block. In `preview`, while the page is being edited, the form adds nothing, and a related block whose
 * table the page cannot show yet (one just added) says it appears once the page is saved. `wrap` puts each block in
 * the editing frame; `keys` keeps a block's state while blocks around it move. The blocks flow through a row of
 * twelve columns, each taking its width.
 */
export function PageBlocks(props: {
  readonly view: OpenPageView;
  readonly blocks: readonly PageBlock[];
  readonly keys: readonly (string | number)[];
  readonly preview?: boolean;
  readonly wrap?: (index: number, block: ReactElement) => ReactNode;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { table, related } = props.view;
  const [selected, setSelected] = useState<number>();
  const selectable = props.blocks.some(
    (block) => block.kind === 'details' || block.kind === 'related',
  );
  const render = (block: PageBlock): ReactElement | null => {
    switch (block.kind) {
      case 'table':
        return (
          <TableBlock
            table={table}
            block={block}
            selectable={selectable}
            selected={selected}
            onSelect={setSelected}
          />
        );
      case 'form':
        return (
          <FormBlock
            table={table}
            block={block}
            {...(props.preview ? { preview: true } : {})}
          />
        );
      case 'details':
        return (
          <DetailsBlock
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
          return props.preview ? (
            <BlockCard title={block.title ?? t('blocks.kinds.related')}>
              <p className='text-sm text-muted-foreground'>
                {t('designer.relatedAfterSave')}
              </p>
            </BlockCard>
          ) : null;
        return (
          <RelatedBlock
            table={other}
            block={block}
            via={via.name}
            selected={selected}
          />
        );
      }
    }
  };
  return (
    <div className='grid grid-cols-12 gap-4'>
      {props.blocks.map((block, index) => {
        const element = render(block);
        if (!element) return null;
        return (
          <div
            key={props.keys[index]}
            className={`min-w-0 ${widthClass(block)}`}
          >
            {props.wrap ? props.wrap(index, element) : element}
          </div>
        );
      })}
    </div>
  );
}
