import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { AtSign, Send, Trash2 } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  MAX_COMMENT_LENGTH,
  commentParts,
  mentionOf,
  type CommentView,
} from '../../shared/comments.js';
import type { TableView } from '../../shared/tables.js';
import {
  useCommentAction,
  useMentionOptions,
  useRecordComments,
} from '../api.js';
import { CONTROL_CLASS } from './record-dialog.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';

/** How many comments show at first, and are added each time more are asked for. */
const STEP = 10;

/**
 * The conversation about a record: its comments, oldest of the shown ones first, and a box to add one, in which a
 * person is mentioned by choosing them from a search. It opens on demand, so a record shown without it costs no
 * request.
 */
export function RecordComments(props: {
  readonly table: TableView;
  readonly record: number;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [open, setOpen] = useState(false);
  return (
    <details
      className='rounded-lg border p-3 text-sm'
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className='cursor-pointer font-medium'>
        {t('comments.title')}
      </summary>
      {open ? <Conversation table={props.table} record={props.record} /> : null}
    </details>
  );
}

function Body(props: { readonly body: string }): ReactElement {
  return (
    <p className='whitespace-pre-wrap break-words'>
      {commentParts(props.body).map((part) =>
        'mention' in part ? (
          <span key={part.at} className='font-medium text-primary'>
            @{part.name}
          </span>
        ) : (
          <span key={part.at}>{part.text}</span>
        ),
      )}
    </p>
  );
}

function Conversation(props: {
  readonly table: TableView;
  readonly record: number;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { locale } = useLocale();
  const [size, setSize] = useState(STEP);
  const comments = useRecordComments(props.table.name, props.record, size);
  const action = useCommentAction(props.table.name, props.record);
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const shown: CommentView[] = comments.data
    ? [...comments.data.comments].reverse()
    : [];
  return (
    <div className='mt-2 grid gap-3'>
      {comments.isError ? (
        <p role='alert' className='text-destructive'>
          {t('comments.loadFailed')}
        </p>
      ) : !comments.data ? (
        <p role='status' className='text-muted-foreground'>
          {t('page.loading')}
        </p>
      ) : (
        <>
          {comments.data.total > comments.data.comments.length ? (
            <button
              type='button'
              className='justify-self-start text-sm underline'
              onClick={() => setSize(Math.min(size + STEP, 50))}
              disabled={size >= 50}
            >
              {t('comments.earlier', {
                count: comments.data.total - comments.data.comments.length,
              })}
            </button>
          ) : null}
          {shown.length ? (
            <ol className='grid gap-3'>
              {shown.map((comment) => (
                <li key={comment.id} className='grid gap-1 border-l-2 pl-3'>
                  <div className='flex items-center gap-2'>
                    <span className='font-medium'>{comment.author.name}</span>
                    <span className='text-muted-foreground'>
                      {when.format(new Date(comment.at))}
                    </span>
                    {comment.mine ? (
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        className='ml-auto'
                        aria-label={t('comments.delete')}
                        title={t('comments.delete')}
                        disabled={action.isPending}
                        onClick={() => action.mutate({ remove: comment.id })}
                      >
                        <Trash2 />
                      </Button>
                    ) : null}
                  </div>
                  <Body body={comment.body} />
                </li>
              ))}
            </ol>
          ) : (
            <p className='text-muted-foreground'>{t('comments.empty')}</p>
          )}
        </>
      )}
      <Composer table={props.table} record={props.record} />
    </div>
  );
}

function Composer(props: {
  readonly table: TableView;
  readonly record: number;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const id = useId();
  const [text, setText] = useState('');
  const [mentioning, setMentioning] = useState(false);
  const [search, setSearch] = useState('');
  const action = useCommentAction(props.table.name, props.record);
  const people = useMentionOptions(
    props.table.name,
    props.record,
    mentioning ? search.trim() : '',
  );
  const body = text.trim();
  const mention = (person: string, name: string) => {
    const separator = text === '' || /\s$/u.test(text) ? '' : ' ';
    setText(`${text}${separator}${mentionOf(person, name)} `);
    setMentioning(false);
    setSearch('');
  };
  return (
    <form
      className='grid gap-2'
      onSubmit={(event) => {
        event.preventDefault();
        if (!body || body.length > MAX_COMMENT_LENGTH) return;
        action.mutate({ body }, { onSuccess: () => setText('') });
      }}
    >
      <label htmlFor={id} className='sr-only'>
        {t('comments.new')}
      </label>
      <textarea
        id={id}
        rows={3}
        className={CONTROL_CLASS}
        placeholder={t('comments.placeholder')}
        maxLength={MAX_COMMENT_LENGTH}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {mentioning ? (
        <div className='grid gap-1 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'>
          <Input
            type='search'
            autoFocus
            aria-label={t('comments.mentionSearch')}
            placeholder={t('records.personSearchPlaceholder')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            aria-label={t('comments.mentionChoose')}
            className={`h-8 ${CONTROL_CLASS}`}
            value=''
            onChange={(event) => {
              const chosen = people.data?.find(
                (person) => person.id === event.target.value,
              );
              if (chosen) mention(chosen.id, chosen.label);
            }}
          >
            <option value='' disabled>
              {people.isError
                ? t('comments.mentionUnavailable')
                : search.trim() && people.data && !people.data.length
                  ? t('comments.mentionNone')
                  : t('comments.mentionChoose')}
            </option>
            {(people.data ?? []).map((person) => (
              <option key={person.id} value={person.id}>
                {person.detail
                  ? `${person.label} (${person.detail})`
                  : person.label}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <div className='flex flex-wrap items-center gap-2'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          aria-pressed={mentioning}
          onClick={() => setMentioning(!mentioning)}
        >
          <AtSign data-icon='inline-start' />
          {t('comments.mention')}
        </Button>
        <Button type='submit' size='sm' disabled={!body || action.isPending}>
          <Send data-icon='inline-start' />
          {t('comments.send')}
        </Button>
        {action.isError ? (
          <span role='alert' className='text-destructive'>
            {t('comments.failed')}
          </span>
        ) : null}
        <span className='ml-auto text-xs text-muted-foreground'>
          {text.length}/{MAX_COMMENT_LENGTH}
        </span>
      </div>
    </form>
  );
}
