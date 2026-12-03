import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { Download, FileUp } from 'lucide-react';
import { useId, useRef, useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  MAX_IMPORT_BYTES,
  MAX_IMPORT_ROWS,
  type DataTableView,
  type ImportProblem,
  type ImportResult,
} from '../../shared/data.js';
import { useEmptyPreview, useImportRecords } from '../api.js';
import { decodeCsv, saveTemplate } from '../lib/csv.js';
import { errorKey } from '../lib/names.js';
import { ConfirmName, LinkedRecordsNotice } from './empty-dialog.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';

/**
 * Adds records from a CSV file: the file is checked first and what would be imported is shown, with every cell that
 * cannot be; the records are added only when nothing stands in the way, and then all at once. With `replace`, whoever
 * manages the builder's tables may choose to empty the table first, so that the file's records start again at id 1;
 * that asks for the table's name, like emptying it does.
 */
export function ImportDialog(props: {
  readonly table: DataTableView;
  readonly replace?: boolean;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { locale } = useLocale();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const action = useImportRecords(props.table.name);
  const [file, setFile] = useState<{ name: string; csv: string }>();
  const [checked, setChecked] = useState<ImportResult>();
  const [done, setDone] = useState<ImportResult>();
  const [tooLarge, setTooLarge] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [typed, setTyped] = useState('');
  const emptyPreview = useEmptyPreview(props.table.name, replacing);
  const fields = new Map(
    props.table.fields.map((field) => [field.name, field]),
  );
  const timeZoneOffset = () => new Date().getTimezoneOffset();

  const choose = async (chosen: File) => {
    setChecked(undefined);
    setDone(undefined);
    action.reset();
    setTooLarge(chosen.size > MAX_IMPORT_BYTES);
    if (chosen.size > MAX_IMPORT_BYTES) return;
    const csv = decodeCsv(await chosen.arrayBuffer());
    setFile({ name: chosen.name, csv });
    check(csv, replacing);
  };

  /** Checks the file again, as it would be added to the records or replace them. */
  const check = (csv: string, replace: boolean) => {
    setChecked(undefined);
    action.reset();
    action.mutate(
      {
        csv,
        dryRun: true,
        timeZoneOffset: timeZoneOffset(),
        ...(replace ? { replace } : {}),
      },
      { onSuccess: setChecked },
    );
  };

  const problemText = (problem: ImportProblem) => {
    const field = fields.get(problem.field);
    const kind = field?.kind ?? 'text';
    return problem.code === 'invalid'
      ? t('import.problems.invalid', {
          expected: t(`import.expected.${kind}`),
        })
      : t(`import.problems.${problem.code}`);
  };

  const ready =
    checked !== undefined &&
    checked.problemCount === 0 &&
    checked.rows > 0 &&
    !done &&
    (!replacing ||
      (typed === props.table.name &&
        emptyPreview.isSuccess &&
        emptyPreview.data.linked.length === 0));

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {t('import.title', { table: props.table.title })}
          </DialogTitle>
          <DialogDescription>
            {t('import.description', {
              max: new Intl.NumberFormat(locale).format(MAX_IMPORT_ROWS),
            })}
          </DialogDescription>
        </DialogHeader>
        <div className='flex flex-wrap items-center gap-2'>
          <input
            ref={inputRef}
            id={id}
            type='file'
            accept='.csv,.txt,text/csv,text/plain'
            className='sr-only'
            onChange={(event) => {
              const chosen = event.target.files?.[0];
              event.target.value = '';
              if (chosen) void choose(chosen);
            }}
          />
          <Button
            type='button'
            onClick={() => inputRef.current?.click()}
            disabled={action.isPending}
          >
            <FileUp data-icon='inline-start' />
            {file ? t('import.chooseAnother') : t('import.choose')}
          </Button>
          <Button
            type='button'
            variant='outline'
            onClick={() => saveTemplate(props.table)}
          >
            <Download data-icon='inline-start' />
            {t('import.template')}
          </Button>
          {file ? (
            <span className='min-w-0 truncate text-sm text-muted-foreground'>
              {file.name}
            </span>
          ) : null}
        </div>
        <p className='text-xs text-muted-foreground'>{t('import.formats')}</p>

        {props.replace && !done ? (
          <div className='grid gap-2 rounded-md border border-destructive/40 p-3 text-sm'>
            <label className='flex items-start gap-2'>
              <input
                type='checkbox'
                className='mt-1'
                checked={replacing}
                disabled={action.isPending}
                onChange={(event) => {
                  const next = event.target.checked;
                  setReplacing(next);
                  setTyped('');
                  if (file) check(file.csv, next);
                }}
              />
              <span>
                <span className='font-medium'>{t('import.replace')}</span>
                <span className='block text-muted-foreground'>
                  {t('import.replaceHint')}
                </span>
              </span>
            </label>
            {replacing ? (
              emptyPreview.isPending ? (
                <p role='status' className='text-muted-foreground'>
                  {t('page.loading')}
                </p>
              ) : emptyPreview.isError ? (
                <p role='alert' className='text-destructive'>
                  {t(errorKey(emptyPreview.error))}
                </p>
              ) : (
                <>
                  <p className='font-medium text-destructive'>
                    {t('empty.records', { count: emptyPreview.data.records })}{' '}
                    {emptyPreview.data.restartsIds
                      ? t('empty.restartsIds')
                      : t('empty.keepsIds')}
                  </p>
                  <LinkedRecordsNotice preview={emptyPreview.data} />
                  {emptyPreview.data.linked.length ? null : (
                    <ConfirmName
                      name={props.table.name}
                      value={typed}
                      onChange={setTyped}
                    />
                  )}
                </>
              )
            ) : null}
          </div>
        ) : null}

        {tooLarge ? (
          <p role='alert' className='text-sm text-destructive'>
            {t('errors.IMPORT_TOO_LARGE')}
          </p>
        ) : action.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {t(errorKey(action.error))}
          </p>
        ) : action.isPending ? (
          <p role='status' className='text-sm text-muted-foreground'>
            {checked ? t('import.importing') : t('import.checking')}
          </p>
        ) : null}

        {done ? (
          <p role='status' className='text-sm font-medium text-primary'>
            {done.deleted ? `${t('empty.done', { count: done.deleted })} ` : ''}
            {t('import.done', { count: done.created })}
          </p>
        ) : checked ? (
          <div className='grid gap-3 text-sm'>
            <p>{t('import.rows', { count: checked.rows })}</p>
            <div>
              <h3 className='mb-1 font-medium'>{t('import.columns')}</h3>
              <ul className='grid gap-0.5 sm:grid-cols-2'>
                {checked.columns.map((column) => (
                  <li
                    key={`${column.column}\u0000${column.field ?? ''}`}
                    className='min-w-0'
                  >
                    <span className='font-medium'>{column.column || '—'}</span>{' '}
                    <span className='text-muted-foreground'>
                      →{' '}
                      {column.field
                        ? (fields.get(column.field)?.title ?? column.field)
                        : t('import.ignored')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            {checked.problemCount ? (
              <div role='alert'>
                <h3 className='mb-1 font-medium text-destructive'>
                  {t('import.problemsTitle', { count: checked.problemCount })}
                </h3>
                <div className='overflow-x-auto'>
                  <table className='w-full text-left text-sm'>
                    <thead>
                      <tr className='border-b text-muted-foreground'>
                        <th className='py-1 pr-3 font-medium'>
                          {t('import.line')}
                        </th>
                        <th className='py-1 pr-3 font-medium'>
                          {t('import.field')}
                        </th>
                        <th className='py-1 pr-3 font-medium'>
                          {t('import.value')}
                        </th>
                        <th className='py-1 font-medium'>
                          {t('import.problem')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {checked.problems.map((problem) => (
                        <tr
                          key={`${problem.row}-${problem.field}`}
                          className='border-b last:border-0'
                        >
                          <td className='py-1 pr-3 align-top'>{problem.row}</td>
                          <td className='py-1 pr-3 align-top'>
                            {fields.get(problem.field)?.title ?? problem.field}
                          </td>
                          <td className='max-w-40 truncate py-1 pr-3 align-top'>
                            {problem.value ?? '—'}
                          </td>
                          <td className='py-1 align-top'>
                            {problemText(problem)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {checked.problemCount > checked.problems.length ? (
                  <p className='mt-1 text-xs text-muted-foreground'>
                    {t('import.moreProblems', {
                      count: checked.problemCount - checked.problems.length,
                    })}
                  </p>
                ) : null}
                <p className='mt-2 text-muted-foreground'>
                  {t('import.fixAndRetry')}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {done ? t('import.close') : t('actions.cancel')}
          </Button>
          {done ? null : (
            <Button
              variant={replacing ? 'destructive' : 'default'}
              disabled={!ready || action.isPending || !file}
              onClick={() =>
                file &&
                action.mutate(
                  {
                    csv: file.csv,
                    timeZoneOffset: timeZoneOffset(),
                    ...(replacing ? { replace: true, confirm: typed } : {}),
                  },
                  {
                    onSuccess: (result) =>
                      result.created ? setDone(result) : setChecked(result),
                  },
                )
              }
            >
              {t(replacing ? 'import.submitReplace' : 'import.submit', {
                count: checked?.rows ?? 0,
              })}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
