import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { FieldView } from '../../shared/tables.js';
import type { LimitsDraft } from '../lib/limits-draft.js';
import { CONTROL_CLASS } from './record-dialog.js';

/**
 * Edits the range a field's values must stay in: the fewest and most characters of a text, the smallest and largest
 * number, or the earliest and latest day of a date, either of which may be today.
 */
export function LimitsEditor(props: {
  readonly field: FieldView;
  readonly value: LimitsDraft;
  /** False when an end does not read as one, or the minimum is above the maximum. */
  readonly valid: boolean;
  readonly onChange: (value: LimitsDraft) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { field, value } = props;
  const isText = field.kind === 'text' || field.kind === 'longText';
  const isDate = field.kind === 'date';
  const labels = isText
    ? [t('limits.minLength'), t('limits.maxLength')]
    : isDate
      ? [t('limits.firstDay'), t('limits.lastDay')]
      : [t('limits.min'), t('limits.max')];
  const end = (which: 'min' | 'max', label: string) => {
    const today = which === 'min' ? value.minToday : value.maxToday;
    return (
      <div className='grid content-start gap-1'>
        <label className='grid gap-1'>
          {label}
          <input
            className={`h-8 ${CONTROL_CLASS}`}
            type={isDate ? 'date' : 'number'}
            step={isText || field.kind === 'integer' ? '1' : 'any'}
            min={isText ? 1 : undefined}
            disabled={today}
            value={today ? '' : value[which]}
            onChange={(event) =>
              props.onChange({ ...value, [which]: event.target.value })
            }
          />
        </label>
        {isDate ? (
          <label className='flex items-center gap-2 text-xs'>
            <input
              type='checkbox'
              className='size-4'
              checked={today}
              onChange={(event) =>
                props.onChange({
                  ...value,
                  [which === 'min' ? 'minToday' : 'maxToday']:
                    event.target.checked,
                })
              }
            />
            {t('limits.today')}
          </label>
        ) : null}
      </div>
    );
  };
  return (
    <fieldset className='grid gap-2 text-sm'>
      <legend className='mb-1'>{t('limits.title')}</legend>
      <div className='grid grid-cols-2 gap-3'>
        {end('min', labels[0] ?? '')}
        {end('max', labels[1] ?? '')}
      </div>
      {props.valid ? (
        <span className='text-xs text-muted-foreground'>
          {t('limits.hint')}
        </span>
      ) : (
        <span className='text-xs text-destructive' role='alert'>
          {t('limits.invalid')}
        </span>
      )}
    </fieldset>
  );
}
