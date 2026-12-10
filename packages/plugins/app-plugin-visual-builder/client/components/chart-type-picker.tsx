import { useTranslation } from '@nocobase/i18n/client';
import { ArrowLeft, Plus } from 'lucide-react';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { CHART_TYPES, type ChartType } from '../../shared/pages.js';
import type { TableView } from '../../shared/tables.js';
import { canChart } from '../lib/page-draft.js';
import { Button } from './ui/button.js';

/**
 * The kinds of chart a new chart block can start as, so the person picks one when adding the block instead of
 * finding the others in its settings. A kind the table has no field for is offered but disabled, with the reason.
 */
export function ChartTypePicker(props: {
  readonly table: TableView;
  readonly size?: 'sm' | 'xs';
  readonly onPick: (type: ChartType) => void;
  readonly onBack: () => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  return (
    <div
      role='group'
      aria-label={t('designer.chooseChart')}
      className='flex flex-wrap items-center justify-center gap-2'
    >
      <Button size={props.size ?? 'sm'} variant='ghost' onClick={props.onBack}>
        <ArrowLeft data-icon='inline-start' />
        {t('designer.backToKinds')}
      </Button>
      {CHART_TYPES.map((type) => {
        const usable = canChart(props.table, type);
        return (
          <Button
            key={type}
            size={props.size ?? 'sm'}
            variant='outline'
            disabled={!usable}
            title={usable ? undefined : t('charts.unavailable')}
            onClick={() => props.onPick(type)}
          >
            <Plus data-icon='inline-start' />
            {t(`charts.types.${type}`)}
          </Button>
        );
      })}
    </div>
  );
}
