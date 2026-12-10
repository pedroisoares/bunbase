import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { Button } from '../components/ui/button.js';

/** What `useDiscardGuard` gives a dialog: the way to close it, and the question to show while it is asked. */
export interface DiscardGuard {
  /** Closes the dialog at once when nothing was changed; otherwise asks whether to discard the changes. */
  readonly requestClose: () => void;
  /** The question, while it is asked, to show at the foot of the dialog; null otherwise. */
  readonly prompt: ReactElement | null;
}

/**
 * Keeps a dialog with changes nobody saved from closing by a stray click outside it, Escape, its close button or
 * Cancel: while `dirty`, closing asks «Discard the changes?» in the dialog, with the person's work kept until they
 * choose to discard it, and leaving or reloading the page asks the browser's own question.
 */
export function useDiscardGuard(
  dirty: boolean,
  onClose: () => void,
): DiscardGuard {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const requestClose = () => {
    if (dirty) setAsking(true);
    else onClose();
  };

  const prompt =
    asking && dirty ? (
      <div
        role='alertdialog'
        aria-labelledby='visual-builder-discard-question'
        className='grid gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm'
      >
        <p id='visual-builder-discard-question' className='font-medium'>
          {t('discard.question')}
        </p>
        <p className='text-muted-foreground'>{t('discard.description')}</p>
        <div className='flex flex-wrap justify-end gap-2'>
          <Button variant='outline' autoFocus onClick={() => setAsking(false)}>
            {t('discard.keepEditing')}
          </Button>
          <Button variant='destructive' onClick={onClose}>
            {t('discard.confirm')}
          </Button>
        </div>
      </div>
    ) : null;

  return { requestClose, prompt };
}

/** Whether `state`, any value JSON can write, differs from what it was when the component first rendered. */
export function useChangedSince(state: unknown): boolean {
  const now = JSON.stringify(state);
  const [opened] = useState(now);
  return now !== opened;
}
