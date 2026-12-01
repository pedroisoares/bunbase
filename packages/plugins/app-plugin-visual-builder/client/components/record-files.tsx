import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { Paperclip, Trash2, Upload, X } from 'lucide-react';
import { useId, useRef, useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { RecordFile } from '../../shared/data.js';
import type { FieldView } from '../../shared/tables.js';
import { useFileAction, useOpenFile } from '../api.js';
import { errorKey } from '../lib/names.js';
import { Button } from './ui/button.js';

function useSize(): (bytes: number) => string {
  const { locale } = useLocale();
  return (bytes) => {
    const [value, unit] =
      bytes >= 1024 * 1024
        ? [bytes / 1024 / 1024, 'megabyte']
        : bytes >= 1024
          ? [bytes / 1024, 'kilobyte']
          : [bytes, 'byte'];
    return new Intl.NumberFormat(locale, {
      style: 'unit',
      unit,
      unitDisplay: 'short',
      maximumFractionDigits: value < 10 ? 1 : 0,
    }).format(value);
  };
}

/** The files of one attachment field, each opened by its name; read only. */
export function FileList(props: {
  readonly table: string;
  readonly record: number;
  readonly files: readonly RecordFile[];
  readonly onRemove?: (file: RecordFile) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const open = useOpenFile(props.table);
  const size = useSize();
  const [failed, setFailed] = useState(false);
  if (!props.files.length)
    return <span className='text-sm text-muted-foreground'>—</span>;
  return (
    <ul className='grid gap-1'>
      {props.files.map((file) => (
        <li key={file.id} className='flex min-w-0 items-center gap-2 text-sm'>
          <Paperclip className='size-3.5 shrink-0 text-muted-foreground' />
          <button
            type='button'
            className='min-w-0 truncate text-left text-primary underline-offset-2 hover:underline'
            title={t('files.download', { name: file.filename })}
            onClick={() => {
              setFailed(false);
              open(props.record, file).catch(() => setFailed(true));
            }}
          >
            {file.filename}
          </button>
          <span className='shrink-0 text-xs text-muted-foreground'>
            {size(file.size)}
          </span>
          {props.onRemove ? (
            <Button
              type='button'
              size='icon-xs'
              variant='ghost'
              aria-label={t('files.remove', { name: file.filename })}
              onClick={() => props.onRemove?.(file)}
            >
              <Trash2 />
            </Button>
          ) : null}
        </li>
      ))}
      {failed ? (
        <li role='alert' className='text-xs text-destructive'>
          {t('files.openFailed')}
        </li>
      ) : null}
    </ul>
  );
}

/**
 * An attachment field in a form. For a saved record its files are listed, and files are uploaded or deleted at once;
 * for a new one they are chosen here and uploaded after the record is created (`useUploadQueued`).
 */
export function FileField(props: {
  readonly table: string;
  readonly field: FieldView;
  /** The saved record, and the files it holds in this field. */
  readonly record?: number;
  readonly files?: readonly RecordFile[];
  readonly queued?: readonly File[];
  readonly onQueue?: (files: readonly File[]) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const action = useFileAction(props.table);
  const [busy, setBusy] = useState(false);
  const queued = props.queued ?? [];

  const add = async (chosen: readonly File[]) => {
    if (props.record === undefined) {
      props.onQueue?.([...queued, ...chosen]);
      return;
    }
    setBusy(true);
    try {
      for (const file of chosen)
        await action.mutateAsync({
          type: 'upload',
          id: props.record,
          field: props.field.name,
          file,
        });
    } catch {
      // Shown below from the action's error.
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className='grid content-start gap-1 text-sm'>
      <label htmlFor={id}>{props.field.title}</label>
      {props.record !== undefined ? (
        <FileList
          table={props.table}
          record={props.record}
          files={props.files ?? []}
          onRemove={(file) =>
            action.mutate({
              type: 'delete',
              id: props.record!,
              fileId: file.id,
            })
          }
        />
      ) : queued.length ? (
        <ul className='grid gap-1'>
          {queued.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${file.lastModified}`}
              className='flex min-w-0 items-center gap-2'
            >
              <Paperclip className='size-3.5 shrink-0 text-muted-foreground' />
              <span className='min-w-0 truncate'>{file.name}</span>
              <Button
                type='button'
                size='icon-xs'
                variant='ghost'
                aria-label={t('files.remove', { name: file.name })}
                onClick={() =>
                  props.onQueue?.(queued.filter((_, at) => at !== index))
                }
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className='flex flex-wrap items-center gap-2'>
        <input
          ref={inputRef}
          id={id}
          type='file'
          multiple
          className='sr-only'
          onChange={(event) => {
            const chosen = [...(event.target.files ?? [])];
            event.target.value = '';
            if (chosen.length) void add(chosen);
          }}
        />
        <Button
          type='button'
          size='sm'
          variant='outline'
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <Upload data-icon='inline-start' />
          {busy ? t('files.uploading') : t('files.add')}
        </Button>
        {props.record === undefined && queued.length ? (
          <span className='text-xs text-muted-foreground'>
            {t('files.afterSave')}
          </span>
        ) : null}
      </div>
      {action.isError ? (
        <p role='alert' className='text-xs text-destructive'>
          {t(errorKey(action.error))}
        </p>
      ) : null}
      {props.field.description ? (
        <span className='text-xs text-muted-foreground'>
          {props.field.description}
        </span>
      ) : null}
    </div>
  );
}
