import { useTranslation } from '@nocobase/i18n/client';
import { Trash2 } from 'lucide-react';
import { useId, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  FIELD_KINDS,
  INDEX_KINDS,
  UNIQUE_KINDS,
  isFieldName,
  type FieldKind,
} from '../../shared/tables.js';
import { useTables } from '../api.js';
import type { FieldDraft } from '../lib/field-draft.js';
import { suggestName } from '../lib/names.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/**
 * One field's title, name, kind, whether it is required and unique, its choices and, for a link, the table it links
 * to. `allowRequired` is false for a field added to an existing table, which is always optional.
 */
export function FieldEditor(props: {
  readonly draft: FieldDraft;
  readonly onChange: (draft: FieldDraft) => void;
  readonly onRemove?: () => void;
  readonly allowRequired: boolean;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const id = useId();
  const tables = useTables();
  const { draft, onChange } = props;
  const nameInvalid = draft.name !== '' && !isFieldName(draft.name);
  return (
    <fieldset className='grid gap-2 rounded-lg border p-3 sm:grid-cols-2'>
      <legend className='sr-only'>{draft.title || t('fields.new')}</legend>
      <label className='grid gap-1 text-sm' htmlFor={`${id}-title`}>
        {t('fields.title')}
        <Input
          id={`${id}-title`}
          value={draft.title}
          maxLength={100}
          onChange={(event) => {
            const title = event.target.value;
            onChange({
              ...draft,
              title,
              ...(draft.nameEdited ? {} : { name: suggestName(title) }),
            });
          }}
        />
      </label>
      <label className='grid gap-1 text-sm' htmlFor={`${id}-kind`}>
        {t('fields.kind')}
        <select
          id={`${id}-kind`}
          className={SELECT_CLASS}
          value={draft.kind}
          onChange={(event) =>
            onChange({ ...draft, kind: event.target.value as FieldKind })
          }
        >
          {FIELD_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {t(`kinds.${kind}`)}
            </option>
          ))}
        </select>
      </label>
      <label className='grid gap-1 text-sm' htmlFor={`${id}-name`}>
        {t('fields.name')}
        <Input
          id={`${id}-name`}
          value={draft.name}
          maxLength={40}
          aria-invalid={nameInvalid || undefined}
          onChange={(event) =>
            onChange({ ...draft, name: event.target.value, nameEdited: true })
          }
        />
        <span
          className={
            nameInvalid
              ? 'text-xs text-destructive'
              : 'text-xs text-muted-foreground'
          }
        >
          {t('fields.nameHint')}
        </span>
      </label>
      <div className='flex flex-wrap items-end justify-between gap-2'>
        <div className='flex flex-wrap items-center gap-x-4'>
          {draft.kind === 'attachment' ? (
            <span className='pb-1.5 text-xs text-muted-foreground'>
              {t('fields.attachmentHint')}
            </span>
          ) : props.allowRequired ? (
            <label className='flex items-center gap-2 pb-1.5 text-sm'>
              <input
                type='checkbox'
                checked={draft.required}
                onChange={(event) =>
                  onChange({ ...draft, required: event.target.checked })
                }
              />
              {t('fields.required')}
            </label>
          ) : (
            <span className='pb-1.5 text-xs text-muted-foreground'>
              {t('fields.optionalWhenAdded')}
            </span>
          )}
          {UNIQUE_KINDS.includes(draft.kind) ? (
            <label className='flex items-center gap-2 pb-1.5 text-sm'>
              <input
                type='checkbox'
                checked={draft.unique}
                onChange={(event) =>
                  onChange({ ...draft, unique: event.target.checked })
                }
              />
              {t('fields.unique')}
            </label>
          ) : null}
          {INDEX_KINDS.includes(draft.kind) &&
          !(draft.unique && UNIQUE_KINDS.includes(draft.kind)) ? (
            <label
              className='flex items-center gap-2 pb-1.5 text-sm'
              title={t('fields.indexedHint')}
            >
              <input
                type='checkbox'
                checked={draft.indexed}
                onChange={(event) =>
                  onChange({ ...draft, indexed: event.target.checked })
                }
              />
              {t('fields.indexed')}
            </label>
          ) : null}
        </div>
        {props.onRemove ? (
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            aria-label={t('fields.remove')}
            onClick={props.onRemove}
          >
            <Trash2 />
          </Button>
        ) : null}
      </div>
      {draft.kind === 'link' ? (
        <label
          className='grid gap-1 text-sm sm:col-span-2'
          htmlFor={`${id}-target`}
        >
          {t('fields.target')}
          <select
            id={`${id}-target`}
            className={SELECT_CLASS}
            aria-invalid={draft.target === '' || undefined}
            value={draft.target}
            onChange={(event) =>
              onChange({ ...draft, target: event.target.value })
            }
          >
            <option value=''>{t('fields.chooseTarget')}</option>
            {(tables.data ?? []).map((table) => (
              <option key={table.name} value={table.name}>
                {table.title}
              </option>
            ))}
          </select>
          <span className='text-xs text-muted-foreground'>
            {t('fields.targetHint')}
          </span>
        </label>
      ) : null}
      {draft.kind === 'choice' ? (
        <label
          className='grid gap-1 text-sm sm:col-span-2'
          htmlFor={`${id}-choices`}
        >
          {t('fields.choices')}
          <textarea
            id={`${id}-choices`}
            rows={3}
            className='w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'
            value={draft.choices}
            onChange={(event) =>
              onChange({ ...draft, choices: event.target.value })
            }
          />
          <span className='text-xs text-muted-foreground'>
            {t('fields.choicesHint')}
          </span>
        </label>
      ) : null}
    </fieldset>
  );
}
