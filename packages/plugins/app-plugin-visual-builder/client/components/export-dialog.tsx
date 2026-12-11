import { useTranslation } from '@nocobase/i18n/client';
import { Download } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  MAX_MODULE_NAME_LENGTH,
  type ExportResult,
} from '../../shared/export.js';
import { NAME_PATTERN } from '../../shared/tables.js';
import { useExportCode, useTables } from '../api.js';
import { errorKey, suggestName } from '../lib/names.js';
import { zipFiles } from '../lib/zip.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Input } from './ui/input.js';

/** Hands `bytes` to the browser as a download named `name`. */
function download(bytes: Uint8Array, name: string): void {
  const url = URL.createObjectURL(
    new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/zip' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Exports tables, and the pages that show them, as code for an application made from the default template, and
 * downloads it as a ZIP archive. Nothing changes in the application until a developer adds the files and runs the
 * migrations.
 */
export function ExportDialog(props: {
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const tables = useTables();
  const action = useExportCode();
  const moduleId = useId();
  const titleId = useId();
  const [title, setTitle] = useState('');
  const [module, setModule] = useState('');
  const [named, setNamed] = useState(false);
  const [chosen, setChosen] = useState<ReadonlySet<string>>();
  const [result, setResult] = useState<ExportResult>();
  const all = tables.data ?? [];
  const selected = chosen ?? new Set(all.map((table) => table.name));
  const moduleValid =
    NAME_PATTERN.test(module) && module.length <= MAX_MODULE_NAME_LENGTH;
  const ready = moduleValid && title.trim() !== '' && selected.size > 0;

  const submit = () => {
    if (!ready) return;
    action.mutate(
      {
        module,
        title: title.trim(),
        tables: all
          .filter((table) => selected.has(table.name))
          .map((table) => table.name),
      },
      {
        onSuccess: (exported) => {
          download(zipFiles(exported.files), `${module}.zip`);
          setResult(exported);
        },
      },
    );
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{t('export.title')}</DialogTitle>
          <DialogDescription>{t('export.description')}</DialogDescription>
        </DialogHeader>
        {result ? (
          <div className='grid gap-3 text-sm'>
            <p role='status' className='text-primary'>
              {t('export.done', {
                files: result.files.length,
                file: `${module}.zip`,
              })}
            </p>
            <p className='text-muted-foreground'>
              {t('export.next', {
                guide: `EXPORT-${module.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}.md`,
              })}
            </p>
            {result.warnings.length ? (
              <ul className='list-disc space-y-1 pl-5 text-muted-foreground'>
                {result.warnings.map((warning) => (
                  <li key={JSON.stringify(warning)}>
                    {warning.code === 'rulesLeftOut'
                      ? t('export.rulesLeftOut', { rules: warning.rules })
                      : warning.code === 'documentsLeftOut'
                        ? t('export.documentsLeftOut', {
                            documents: warning.documents,
                          })
                        : warning.code === 'publicFormsLeftOut'
                          ? t('export.publicFormsLeftOut', {
                              forms: warning.forms,
                            })
                          : warning.code === 'listFormatLeftOut'
                            ? t('export.listFormatLeftOut', {
                                page: warning.page,
                                blocks: warning.blocks,
                              })
                            : warning.code === 'chartsLeftOut'
                              ? t('export.chartsLeftOut', {
                                  page: warning.page,
                                  blocks: warning.blocks,
                                })
                              : warning.code === 'calendarAsTable'
                                ? t('export.calendarAsTable', {
                                    page: warning.page,
                                    blocks: warning.blocks,
                                  })
                                : warning.code === 'kanbanAsTable'
                                  ? t('export.kanbanAsTable', {
                                      page: warning.page,
                                      blocks: warning.blocks,
                                    })
                                  : warning.code === 'relatedLeftOut'
                                    ? t('export.relatedLeftOut', {
                                        page: warning.page,
                                        blocks: warning.blocks,
                                      })
                                    : warning.code === 'externalLeftOut'
                                      ? t('external.exportLeftOut', {
                                          page: warning.page,
                                          blocks: warning.blocks,
                                        })
                                      : warning.code === 'externalReadOnly'
                                        ? t('external.exportReadOnly', {
                                            table: warning.table,
                                          })
                                        : warning.code ===
                                            'externalRestrictedLeftOut'
                                          ? t('external.exportRestricted', {
                                              table: warning.table,
                                              fields: warning.fields.join(', '),
                                            })
                                          : warning.code ===
                                              'attachmentsLeftOut'
                                            ? t('export.attachmentsLeftOut', {
                                                table: warning.table,
                                                fields:
                                                  warning.fields.join(', '),
                                              })
                                            : warning.code === 'formulasLeftOut'
                                              ? t('export.formulasLeftOut', {
                                                  table: warning.table,
                                                  fields:
                                                    warning.fields.join(', '),
                                                })
                                              : warning.code === 'usersAsText'
                                                ? t('export.usersAsText', {
                                                    table: warning.table,
                                                    fields:
                                                      warning.fields.join(', '),
                                                  })
                                                : warning.code ===
                                                    'behavioursLeftOut'
                                                  ? t(
                                                      'export.behavioursLeftOut',
                                                      {
                                                        table: warning.table,
                                                        fields:
                                                          warning.fields.join(
                                                            ', ',
                                                          ),
                                                      },
                                                    )
                                                  : warning.code ===
                                                      'restrictedLeftOut'
                                                    ? t(
                                                        'export.restrictedLeftOut',
                                                        {
                                                          table: warning.table,
                                                          fields:
                                                            warning.fields.join(
                                                              ', ',
                                                            ),
                                                        },
                                                      )
                                                    : warning.code ===
                                                        'filterLeftOut'
                                                      ? t(
                                                          'export.filterLeftOut',
                                                          {
                                                            page: warning.page,
                                                          },
                                                        )
                                                      : warning.code ===
                                                          'viewsLeftOut'
                                                        ? t(
                                                            'export.viewsLeftOut',
                                                            {
                                                              page: warning.page,
                                                              views:
                                                                warning.titles.join(
                                                                  ', ',
                                                                ),
                                                            },
                                                          )
                                                        : t(
                                                            'export.fieldsLeftOut',
                                                            {
                                                              page: warning.page,
                                                              fields:
                                                                warning.fields.join(
                                                                  ', ',
                                                                ),
                                                            },
                                                          )}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <form
            className='grid gap-4'
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <div className='grid gap-1 text-sm'>
              <label htmlFor={titleId}>{t('export.sectionTitle')}</label>
              <Input
                id={titleId}
                value={title}
                maxLength={100}
                onChange={(event) => {
                  setTitle(event.target.value);
                  if (!named)
                    setModule(
                      suggestName(event.target.value, MAX_MODULE_NAME_LENGTH),
                    );
                }}
              />
              <span className='text-xs text-muted-foreground'>
                {t('export.sectionTitleHint')}
              </span>
            </div>
            <div className='grid gap-1 text-sm'>
              <label htmlFor={moduleId}>{t('export.module')}</label>
              <Input
                id={moduleId}
                value={module}
                maxLength={MAX_MODULE_NAME_LENGTH}
                aria-invalid={(module !== '' && !moduleValid) || undefined}
                onChange={(event) => {
                  setModule(event.target.value);
                  setNamed(true);
                }}
              />
              <span className='text-xs text-muted-foreground'>
                {t('export.moduleHint')}
              </span>
            </div>
            <fieldset className='grid gap-2 text-sm'>
              <legend className='mb-1'>{t('export.tables')}</legend>
              {tables.isError ? (
                <p role='alert' className='text-destructive'>
                  {t('tables.loadFailed')}
                </p>
              ) : all.length === 0 && tables.isSuccess ? (
                <p className='text-muted-foreground'>{t('export.noTables')}</p>
              ) : (
                all.map((table) => (
                  <label key={table.name} className='flex items-center gap-2'>
                    <input
                      type='checkbox'
                      className='size-4'
                      checked={selected.has(table.name)}
                      onChange={(event) => {
                        const next = new Set(selected);
                        if (event.target.checked) next.add(table.name);
                        else next.delete(table.name);
                        setChosen(next);
                      }}
                    />
                    <span>{table.title}</span>
                    <span className='text-muted-foreground'>{table.name}</span>
                  </label>
                ))
              )}
              <span className='text-xs text-muted-foreground'>
                {t('export.tablesHint')}
              </span>
            </fieldset>
            {action.isError ? (
              <p role='alert' className='text-sm text-destructive'>
                {t(errorKey(action.error))}
              </p>
            ) : null}
            <button type='submit' hidden />
          </form>
        )}
        <DialogFooter>
          <Button variant='outline' onClick={props.onClose}>
            {result ? t('actions.close') : t('actions.cancel')}
          </Button>
          {result ? null : (
            <Button disabled={!ready || action.isPending} onClick={submit}>
              <Download data-icon='inline-start' />
              {t('export.download')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
