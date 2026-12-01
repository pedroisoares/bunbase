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
import { useImportRecords } from '../api.js';
import { decodeCsv, saveTemplate } from '../lib/csv.js';
import { errorKey } from '../lib/names.js';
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
 * cannot be; the records are added only when nothing stands in the way, and then all at once.
 */
export function ImportDialog(props: {
  readonly table: DataTableView;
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
    action.mutate(
      { csv, dryRun: true, timeZoneOffset: timeZoneOffset() },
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
    !done;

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
              disabled={!ready || action.isPending || !file}
              onClick={() =>
                file &&
                action.mutate(
                  { csv: file.csv, timeZoneOffset: timeZoneOffset() },
                  {
                    onSuccess: (result) =>
                      result.created ? setDone(result) : setChecked(result),
                  },
                )
              }
            >
              {t('import.submit', { count: checked?.rows ?? 0 })}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
