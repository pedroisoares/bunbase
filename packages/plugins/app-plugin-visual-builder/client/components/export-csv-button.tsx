import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { FileDown } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { RecordQuery } from '../../shared/data.js';
import { exportRecords } from '../lib/csv.js';
import { errorKey } from '../lib/names.js';
import { Button } from './ui/button.js';

/**
 * Downloads the records a list shows, with its search, conditions and order, as a CSV file: the columns `fields`, or
 * every field the person may read. The server leaves out what they may not read.
 */
export function ExportCsvButton(props: {
  readonly table: string;
  readonly query: RecordQuery;
  readonly fields?: readonly string[];
  /** Whether the list has records to export. */
  readonly disabled?: boolean;
}): ReactElement {
  const { t, i18n } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const api = useApiClient();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const run = async () => {
    setBusy(true);
    setFailure(undefined);
    try {
      await exportRecords(
        api,
        props.table,
        props.query,
        props.fields,
        i18n.language,
      );
    } catch (error) {
      setFailure(t(errorKey(error)));
    } finally {
      setBusy(false);
    }
  };
  return (
    <span className='inline-flex items-center gap-2'>
      <Button
        size='sm'
        variant='outline'
        disabled={busy || props.disabled === true}
        onClick={() => void run()}
      >
        <FileDown data-icon='inline-start' />
        {busy ? t('exportCsv.busy') : t('exportCsv.button')}
      </Button>
      {failure ? (
        <span role='alert' className='text-sm text-destructive'>
          {failure}
        </span>
      ) : null}
    </span>
  );
}
