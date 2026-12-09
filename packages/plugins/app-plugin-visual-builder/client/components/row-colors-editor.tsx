import { useTranslation } from '@nocobase/i18n/client';
import { Plus, X } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  MAX_ROW_COLOR_CONDITIONS,
  MAX_ROW_COLORS,
  type RowColor,
} from '../../shared/list-format.js';
import { BADGE_COLORS, type BadgeColor } from '../../shared/pages.js';
import type { TableView } from '../../shared/tables.js';
import {
  conditionsOf,
  draftOf,
  newCondition,
  type ConditionDraft,
} from '../lib/conditions.js';
import { ConditionsEditor } from './record-query.js';
import { Button } from './ui/button.js';

/** A row colour as it is being chosen. */
interface RowColorDraft {
  readonly key: number;
  readonly color: BadgeColor;
  readonly drafts: readonly ConditionDraft[];
}

let next = 0;

/**
 * The row colours of a table block: each a colour and the conditions a record meets to take it, such as red while the
 * deadline is before today and the ticket is not closed. The first that matches wins; a colour without a complete
 * condition is left out of the block until it has one.
 */
export function RowColorsEditor(props: {
  readonly table: TableView;
  readonly colors: readonly RowColor[];
  readonly onChange: (colors: RowColor[]) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { table } = props;
  const [drafts, setDrafts] = useState<RowColorDraft[]>(() =>
    props.colors.map((color) => ({
      key: (next += 1),
      color: color.color,
      drafts: color.when.map((condition) => draftOf(table, condition)),
    })),
  );
  const update = (changed: RowColorDraft[]) => {
    setDrafts(changed);
    props.onChange(
      changed.flatMap((draft) => {
        const when = conditionsOf(table, [...draft.drafts]).slice(
          0,
          MAX_ROW_COLOR_CONDITIONS,
        );
        return when.length ? [{ color: draft.color, when }] : [];
      }),
    );
  };
  const replace = (index: number, draft: RowColorDraft) =>
    update(drafts.map((item, at) => (at === index ? draft : item)));
  return (
    <fieldset className='mt-3'>
      <legend className='text-sm'>{t('rowColors.title')}</legend>
      <p className='text-xs text-muted-foreground'>{t('rowColors.hint')}</p>
      <div className='mt-2 grid gap-3'>
        {drafts.map((draft, index) => (
          <div key={draft.key} className='grid gap-2 rounded-lg border p-2'>
            <div className='flex items-center justify-between gap-2'>
              <label className='flex items-center gap-2 text-sm'>
                {t('rowColors.color')}
                <select
                  className='h-7 rounded border border-input bg-transparent px-1 text-xs'
                  value={draft.color}
                  onChange={(event) =>
                    replace(index, {
                      ...draft,
                      color: event.target.value as BadgeColor,
                    })
                  }
                >
                  {BADGE_COLORS.map((color) => (
                    <option key={color} value={color}>
                      {t(`blocks.colorNames.${color}`)}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                aria-label={t('rowColors.remove')}
                onClick={() => update(drafts.filter((_, at) => at !== index))}
              >
                <X />
              </Button>
            </div>
            <ConditionsEditor
              table={table}
              drafts={draft.drafts}
              today
              onChange={(changed) =>
                replace(index, {
                  ...draft,
                  drafts: changed.slice(0, MAX_ROW_COLOR_CONDITIONS),
                })
              }
            />
          </div>
        ))}
        {drafts.length < MAX_ROW_COLORS ? (
          <div>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() =>
                update([
                  ...drafts,
                  {
                    key: (next += 1),
                    color: 'red',
                    drafts: [newCondition(table)],
                  },
                ])
              }
            >
              <Plus />
              {t('rowColors.add')}
            </Button>
          </div>
        ) : null}
      </div>
    </fieldset>
  );
}
