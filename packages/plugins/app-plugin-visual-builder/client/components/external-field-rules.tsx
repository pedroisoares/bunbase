import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import type { ExternalFieldView } from '../../shared/external.js';
import { Badge } from './ui/badge.js';

/** The rules the builder inferred for a column, each a small badge: the kind, then what the database guarantees. */
export function ExternalFieldRules(props: {
  readonly field: ExternalFieldView;
  readonly tables?: ReadonlyMap<string, string>;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { field } = props;
  const rules: string[] = [];
  if (field.primaryKey) rules.push(t('external.rules.primaryKey'));
  if (field.generated) rules.push(t('external.rules.generated'));
  if (field.required) rules.push(t('external.rules.required'));
  if (field.unique && !field.primaryKey) rules.push(t('external.rules.unique'));
  if (field.indexed && !field.primaryKey)
    rules.push(t('external.rules.indexed'));
  if (field.limits?.maxLength !== undefined)
    rules.push(
      t('external.rules.maxLength', { count: field.limits.maxLength }),
    );
  if (field.limits?.maxBytes !== undefined)
    rules.push(t('external.rules.maxBytes', { count: field.limits.maxBytes }));
  if (field.limits?.min !== undefined)
    rules.push(t('external.rules.min', { value: field.limits.min }));
  if (field.limits?.max !== undefined)
    rules.push(t('external.rules.max', { value: field.limits.max }));
  if (field.defaultValue?.value !== undefined)
    rules.push(
      t('external.rules.default', { value: String(field.defaultValue.value) }),
    );
  else if (field.defaultValue?.expression)
    rules.push(t('external.rules.defaultByDatabase'));
  if (field.format) rules.push(t(`behaviour.formats.${field.format}`));
  return (
    <div className='flex flex-wrap items-center gap-1'>
      <Badge variant='secondary'>{t(`external.kinds.${field.kind}`)}</Badge>
      {field.choices?.length ? (
        <Badge variant='outline' title={field.choices.join(', ')}>
          {t('external.rules.choices', { count: field.choices.length })}
        </Badge>
      ) : null}
      {field.link ? (
        <Badge variant='outline'>
          {t('external.rules.link', {
            table:
              (field.link.table && props.tables?.get(field.link.table)) ??
              field.link.tableName,
          })}
        </Badge>
      ) : null}
      {rules.map((rule) => (
        <Badge key={rule} variant='outline'>
          {rule}
        </Badge>
      ))}
      {field.restricted ? (
        <Badge variant='destructive'>{t('external.rules.restricted')}</Badge>
      ) : null}
    </div>
  );
}
