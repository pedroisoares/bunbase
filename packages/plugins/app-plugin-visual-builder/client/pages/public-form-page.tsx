import { ApiClientError } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { useParams } from 'react-router';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  solveChallenge,
  type FormChallenge,
  type OpenPublicForm,
} from '../../shared/public-forms.js';
import { useOpenPublicForm, useSubmitPublicForm } from '../api.js';
import { FieldControl } from '../components/record-dialog.js';
import { Button } from '../components/ui/button.js';
import { errorKey } from '../lib/names.js';
import {
  inputsOf,
  recordValuesOf,
  type InputValue,
} from '../lib/record-values.js';

/**
 * A public form at `/forms/{name}`, for anyone, signed in or not: its fields, and a thanks once it is sent. The
 * browser answers the form's challenge while the visitor fills it in, so sending it rarely waits.
 */
export default function PublicFormPage(): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const name = useParams().form ?? '';
  const form = useOpenPublicForm(name);
  return (
    <main className='flex min-h-svh justify-center bg-background p-4 text-foreground sm:items-center'>
      <section className='w-full max-w-xl space-y-4 rounded-lg border bg-card p-6 text-card-foreground'>
        {form.isError ? (
          <p role='alert' className='text-sm'>
            {t(
              form.error instanceof ApiClientError &&
                form.error.reason === 'FORM_NOT_FOUND'
                ? 'publicForms.closed'
                : errorKey(form.error),
            )}
          </p>
        ) : form.data ? (
          <FilledForm
            form={form.data}
            onNewChallenge={() => void form.refetch()}
          />
        ) : (
          <p className='text-sm text-muted-foreground'>
            {t('publicForms.loading')}
          </p>
        )}
      </section>
    </main>
  );
}

const answers = new Map<string, Promise<string | undefined>>();

/** The answer to `challenge`, found once in the background and kept while the page is open. */
function answerOf(challenge: FormChallenge): Promise<string | undefined> {
  let found = answers.get(challenge.salt);
  if (!found) {
    found = solveChallenge(challenge);
    answers.set(challenge.salt, found);
  }
  return found;
}

function FilledForm(props: {
  readonly form: OpenPublicForm;
  readonly onNewChallenge: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { form } = props;
  const submit = useSubmitPublicForm(form.name);
  const [inputs, setInputs] = useState<Record<string, InputValue>>(() =>
    inputsOf(form.fields),
  );
  const [website, setWebsite] = useState('');
  const [invalid, setInvalid] = useState<readonly string[]>([]);
  const [waiting, setWaiting] = useState(false);
  const { onNewChallenge } = props;

  // The answer is found while the visitor fills the form in, so sending it rarely waits.
  useEffect(() => {
    void answerOf(form.challenge);
  }, [form.challenge]);

  if (submit.isSuccess)
    return (
      <div role='status' className='flex flex-col items-center gap-3 py-6'>
        <CheckCircle2 className='size-10 text-primary' aria-hidden />
        <h1 className='text-lg font-semibold'>{form.title}</h1>
        <p className='text-center text-sm'>
          {submit.data.message ?? t('publicForms.thanks')}
        </p>
      </div>
    );

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const filled = recordValuesOf(form.fields, inputs);
    setInvalid(filled.invalid);
    if (filled.invalid.length) return;
    submit.reset();
    setWaiting(true);
    const nonce = (await answerOf(form.challenge)) ?? '';
    setWaiting(false);
    submit.mutate(
      {
        values: filled.values,
        challenge: form.challenge,
        nonce,
        ...(website ? { website } : {}),
      },
      {
        onError: (error) => {
          if (
            error instanceof ApiClientError &&
            error.reason === 'CHALLENGE_FAILED'
          )
            onNewChallenge();
        },
      },
    );
  };
  const busy = waiting || submit.isPending;

  return (
    <form
      className='space-y-4'
      noValidate
      onSubmit={(event) => void send(event)}
    >
      <header className='space-y-1'>
        <h1 className='text-xl font-semibold'>{form.title}</h1>
        {form.description ? (
          <p className='whitespace-pre-line text-sm text-muted-foreground'>
            {form.description}
          </p>
        ) : null}
      </header>
      {form.fields.map((field) => (
        <FieldControl
          key={field.name}
          field={field}
          value={inputs[field.name] ?? ''}
          invalid={invalid.includes(field.name)}
          onChange={(value) =>
            setInputs((current) => ({ ...current, [field.name]: value }))
          }
        />
      ))}
      {/* A field people do not see, which only a robot fills in. */}
      <div
        aria-hidden
        className='absolute -left-[9999px] size-px overflow-hidden'
      >
        <label>
          Website
          <input
            tabIndex={-1}
            autoComplete='off'
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </label>
      </div>
      {invalid.length ? (
        <p role='alert' className='text-sm text-destructive'>
          {t('publicForms.fillIn')}
        </p>
      ) : null}
      {submit.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t(errorKey(submit.error))}
        </p>
      ) : null}
      <Button type='submit' disabled={busy}>
        {busy ? t('publicForms.sending') : t('publicForms.send')}
      </Button>
    </form>
  );
}
