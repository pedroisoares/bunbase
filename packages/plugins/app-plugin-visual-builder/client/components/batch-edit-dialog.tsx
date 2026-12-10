import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { BatchUpdateResult, DataTableView } from '../../shared/data.js';
import { useBatchUpdate } from '../api.js';
import { errorKey, reasonKey, violatedFields } from '../lib/names.js';
import {
  batchFields,
  inputOf,
  recordValuesOf,
  type InputValue,
} from '../lib/record-values.js';
import { FieldControl } from './record-dialog.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { useDiscardGuard } from '../lib/use-discard-guard.js';

/**
 * Gives the chosen records the same values: the person ticks the fields to change and fills them in, the others stay
 * as each record has them. Each record is changed as if it were edited alone, so one that cannot take the values is
 * listed with the reason, and the others are changed.
 */
export function BatchEditDialog(props: {
  readonly table: DataTableView;
  readonly ids: readonly number[];
  readonly onClose: () => void;
  /** Called with the records changed, so the selection can drop them. */
  readonly onUpdated: (ids: readonly number[]) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const batch = useBatchUpdate(props.table.name);
  const fields = batchFields(props.table.fields, props.ids.length);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set());
  const [inputs, setInputs] = useState<Record<string, InputValue>>(() =>
    Object.fromEntries(
      fields.map((field) => [field.name, inputOf(field, undefined)]),
    ),
  );
  const [touched, setTouched] = useState(false);
  const [result, setResult] = useState<BatchUpdateResult>();
  const changing = fields.filter((field) => chosen.has(field.name));
  const { values, invalid } = recordValuesOf(changing, inputs);
  const refused = violatedFields(batch.error);
  const shown = new Set([...(touched ? invalid : []), ...refused]);

  const toggle = (name: string, on: boolean) => {
    const next = new Set(chosen);
    if (on) next.add(name);
    else next.delete(name);
    setChosen(next);
  };

  // Fields ticked to change are not lost to a stray click outside the dialog; once applied, nothing is left to lose.
  const guard = useDiscardGuard(!result && chosen.size > 0, props.onClose);

  const submit = () => {
    setTouched(true);
    if (invalid.length || !changing.length) return;
    batch.mutate(
      { ids: props.ids, values },
      {
        onSuccess: (answer) => {
          props.onUpdated(answer.updated);
          if (answer.failed.length) setResult(answer);
          else props.onClose();
        },
      },
    );
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => (open ? undefined : guard.requestClose())}
    >
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {t('batch.title', { count: props.ids.length })}
          </DialogTitle>
          <DialogDescription>{t('batch.description')}</DialogDescription>
        </DialogHeader>
        {result ? (
          <div className='grid gap-2 text-sm'>
            <p role='status'>
              {t('batch.updated', { count: result.updated.length })}
            </p>
            <p role='alert' className='text-destructive'>
              {t('batch.failed', { count: result.failed.length })}
            </p>
            <ul className='grid gap-1'>
              {result.failed.map((failure) => (
                <li key={failure.id}>
                  <span className='font-medium'>#{failure.id}</span>{' '}
                  {t(reasonKey(failure.reason))}
                  {failure.fields?.length
                    ? ` (${failure.fields
                        .map(
                          (name) =>
                            props.table.fields.find(
                              (field) => field.name === name,
                            )?.title ?? name,
                        )
                        .join(', ')})`
                    : ''}
                </li>
              ))}
            </ul>
          </div>
        ) : fields.length === 0 ? (
          <p className='text-sm text-muted-foreground'>{t('batch.noFields')}</p>
        ) : (
          <div className='grid gap-3'>
            {fields.map((field) => (
              <div key={field.name} className='grid gap-1'>
                <label className='flex items-center gap-2 text-sm'>
                  <input
                    type='checkbox'
                    className='size-4'
                    checked={chosen.has(field.name)}
                    onChange={(event) =>
                      toggle(field.name, event.target.checked)
                    }
                  />
                  {t('batch.change', { field: field.title })}
                </label>
                {chosen.has(field.name) ? (
                  <FieldControl
                    table={props.table.name}
                    field={field}
                    value={inputs[field.name] ?? ''}
                    invalid={shown.has(field.name)}
                    onChange={(value) =>
                      setInputs({ ...inputs, [field.name]: value })
                    }
                  />
                ) : null}
              </div>
            ))}
          </div>
        )}
        {result ? null : shown.size ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('records.invalid', {
              fields: changing
                .filter((field) => shown.has(field.name))
                .map((field) => field.title)
                .join(', '),
            })}
          </p>
        ) : touched && !changing.length ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('batch.chooseField')}
          </p>
        ) : batch.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(batch.error))}
          </p>
        ) : null}
        {guard.prompt}
        <DialogFooter>
          <Button variant='outline' onClick={guard.requestClose}>
            {result ? t('actions.close') : t('actions.cancel')}
          </Button>
          {result ? null : (
            <Button
              disabled={batch.isPending || fields.length === 0}
              onClick={submit}
            >
              {t('batch.apply', { count: props.ids.length })}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
