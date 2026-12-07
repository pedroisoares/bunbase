import { USERS_NAMESPACE } from '../../namespace.js';
import { PendingButton } from '../../components/pending-button.js';
import {
  ApiClientError,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useId, useState, type ReactElement } from 'react';
import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import type { UsersClient } from '../../user-client.js';
import { SettingsError } from './shared.js';

type PasswordField = 'password' | 'confirmation';

/**
 * The Edit user drawer's "Reset password" section: an administrator sets a new password for a user who forgot theirs.
 * The server replaces the password and ends the user's sessions, so they sign in again with the new one.
 */
export function ResetPasswordSection({
  client,
  userId,
  name,
  disabled = false,
}: {
  readonly client: UsersClient;
  readonly userId: string;
  readonly name: string;
  readonly disabled?: boolean;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const toaster = useToaster();
  const id = useId();
  const formId = `${id}-reset-password`;
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState({ password: '', confirmation: '' });
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string>();
  const [error, setError] = useState<unknown>();
  const [requestBusy, setRequestBusy] = useState(false);
  const submission = useSubmission();
  const busy = requestBusy || submission.submitting;

  const fieldError = (field: PasswordField): string | undefined => {
    if (!submitted) return;
    if (!fields[field]) return t('management.required');
    if (field === 'password' && serverError) return serverError;
    if (field === 'confirmation' && fields.confirmation !== fields.password)
      return t('management.passwordMismatch');
    return;
  };
  const reset = () => {
    setFields({ password: '', confirmation: '' });
    setSubmitted(false);
    setServerError(undefined);
    setError(undefined);
  };
  const close = () => {
    if (busy) return;
    setOpen(false);
    reset();
  };
  const submit = async (form: HTMLFormElement) => {
    if (busy) return;
    setSubmitted(true);
    setServerError(undefined);
    if (!fields.password || fields.confirmation !== fields.password) {
      form.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    setRequestBusy(true);
    setError(undefined);
    try {
      const outcome = await submission.run(
        { action: 'resetPassword', id: userId },
        async (key) => {
          await client.resetPassword(userId, fields.password, key);
          return { done: true };
        },
      );
      if (!outcome) return;
      toaster.show({
        type: 'success',
        title: t('management.userActionSaved.resetPassword', { name }),
      });
      setOpen(false);
      reset();
    } catch (next) {
      if (
        next instanceof ApiClientError &&
        ['PASSWORD_TOO_SHORT', 'PASSWORD_TOO_LONG'].includes(next.reason ?? '')
      ) {
        setServerError(t('management.passwordPolicy'));
        form.querySelector<HTMLInputElement>('[name="password"]')?.focus();
      } else setError(next);
    } finally {
      setRequestBusy(false);
    }
  };

  return (
    <div className='flex flex-col gap-2 border-t pt-4'>
      <Label>{t('management.passwordSection')}</Label>
      <p className='text-xs text-muted-foreground'>
        {t('management.resetPasswordSectionHint')}
      </p>
      <div>
        <Button
          type='button'
          variant='outline'
          disabled={disabled}
          onClick={() => setOpen(true)}
        >
          {t('management.resetPassword')}
        </Button>
      </div>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!value) close();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('management.resetPasswordTitle', { name })}
            </DialogTitle>
            <DialogDescription>
              {t('management.resetPasswordHint')}
            </DialogDescription>
          </DialogHeader>
          <form
            id={formId}
            noValidate
            aria-busy={busy}
            className='flex flex-col gap-4'
            onSubmit={(event) => {
              event.preventDefault();
              // The form sits inside the Edit user form's drawer; keep the submit from reaching it.
              event.stopPropagation();
              void submit(event.currentTarget);
            }}
          >
            {(['password', 'confirmation'] as const).map((field) => (
              <div key={field} className='flex flex-col gap-2'>
                <Label htmlFor={`${formId}-${field}`}>
                  {t(
                    field === 'password'
                      ? 'management.newPassword'
                      : 'management.confirmPassword',
                  )}
                  {' *'}
                </Label>
                <Input
                  id={`${formId}-${field}`}
                  name={field}
                  type='password'
                  autoComplete='new-password'
                  required
                  disabled={busy}
                  value={fields[field]}
                  aria-invalid={Boolean(fieldError(field))}
                  aria-describedby={
                    fieldError(field) ? `${formId}-${field}-error` : undefined
                  }
                  onChange={(event) => {
                    const value = event.target.value;
                    setFields((old) => ({ ...old, [field]: value }));
                    if (field === 'password') setServerError(undefined);
                  }}
                />
                {fieldError(field) && (
                  <p
                    data-feedback-field-error
                    id={`${formId}-${field}-error`}
                    className='text-xs text-destructive'
                  >
                    {fieldError(field)}
                  </p>
                )}
              </div>
            ))}
            <SettingsError error={error} />
          </form>
          <DialogFooter>
            <Button variant='outline' disabled={busy} onClick={close}>
              {t('management.cancel')}
            </Button>
            <PendingButton
              busy={busy}
              pendingLabel={t('management.saving')}
              form={formId}
              type='submit'
              disabled={busy}
            >
              {t('management.resetPassword')}
            </PendingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
