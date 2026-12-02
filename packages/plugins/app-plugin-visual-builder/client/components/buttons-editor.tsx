import { useTranslation } from '@nocobase/i18n/client';
import { Plus, X } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import {
  BUTTON_COLORS,
  BUTTON_FIELD_KINDS,
  MAX_BUTTON_FIELDS,
  MAX_BUTTONS,
  type BlockButton,
  type ButtonColor,
} from '../../shared/pages.js';
import type { FieldView, TableView } from '../../shared/tables.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';

const SMALL_SELECT =
  'h-7 min-w-0 rounded border border-input bg-transparent px-1 text-xs';

/** A field's value as a select holds it: a choice as itself, yes and no as `true` and `false`, none as empty. */
function optionOf(value: string | boolean | null | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

function valueOf(field: FieldView, option: string): string | boolean | null {
  if (field.kind === 'boolean') return option === 'true';
  return option === '' ? null : option;
}

/** The value a field is first set to when it is added to a button. */
function firstValue(field: FieldView): string | boolean | null {
  return field.kind === 'boolean' ? true : (field.choices?.[0] ?? null);
}

/**
 * The buttons of a details block: each has a title, a colour and the fields it sets, a choice field to one of its
 * choices or to none, a yes or no field to yes or no.
 */
export function ButtonsEditor(props: {
  readonly table: TableView;
  readonly buttons: readonly BlockButton[];
  readonly onChange: (buttons: BlockButton[]) => void;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const fields = props.table.fields.filter((field) =>
    (BUTTON_FIELD_KINDS as readonly string[]).includes(field.kind),
  );
  const change = (index: number, button: BlockButton) =>
    props.onChange(
      props.buttons.map((other, at) => (at === index ? button : other)),
    );
  const [first] = fields;
  // A key for each button that stays with it while its title changes and the buttons before it are removed.
  const [keys, setKeys] = useState(() => props.buttons.map((_, at) => at));
  const keyOf = (index: number) => keys[index] ?? -1 - index;

  return (
    <fieldset className='grid gap-2'>
      <legend className='text-sm'>{t('buttons.title')}</legend>
      <p className='text-xs text-muted-foreground'>
        {fields.length ? t('buttons.hint') : t('buttons.noFields')}
      </p>
      {props.buttons.map((button, index) => {
        const label = button.title || t('buttons.untitled');
        const unused = fields.filter((field) => !(field.name in button.set));
        return (
          <div
            key={keyOf(index)}
            role='group'
            aria-label={t('buttons.label', { index: index + 1 })}
            className='grid gap-2 rounded-lg border p-2'
          >
            <div className='flex items-center gap-1'>
              <Input
                aria-label={t('buttons.buttonTitle', { index: index + 1 })}
                placeholder={t('buttons.titlePlaceholder')}
                value={button.title}
                maxLength={100}
                className='h-7 text-xs'
                onChange={(event) =>
                  change(index, { ...button, title: event.target.value })
                }
              />
              <select
                className={SMALL_SELECT}
                aria-label={t('buttons.color', { button: label })}
                value={button.color ?? 'default'}
                onChange={(event) => {
                  const { color: _color, ...rest } = button;
                  const color = event.target.value as ButtonColor;
                  change(
                    index,
                    color === 'default' ? rest : { ...rest, color },
                  );
                }}
              >
                {BUTTON_COLORS.map((color) => (
                  <option key={color} value={color}>
                    {t(`buttons.colors.${color}`)}
                  </option>
                ))}
              </select>
              <Button
                size='icon-xs'
                variant='ghost'
                aria-label={t('buttons.remove', { button: label })}
                onClick={() => {
                  setKeys(keys.filter((_, at) => at !== index));
                  props.onChange(props.buttons.filter((_, at) => at !== index));
                }}
              >
                <X />
              </Button>
            </div>
            {Object.entries(button.set).map(([name, value]) => {
              const field = fields.find((item) => item.name === name);
              const title = field?.title ?? name;
              return (
                <div key={name} className='flex items-center gap-1 text-xs'>
                  <span className='min-w-0 flex-1 truncate'>
                    {t('buttons.sets', { field: title })}
                  </span>
                  {field ? (
                    <select
                      className={SMALL_SELECT}
                      aria-label={t('buttons.value', {
                        button: label,
                        field: title,
                      })}
                      value={optionOf(value)}
                      onChange={(event) =>
                        change(index, {
                          ...button,
                          set: {
                            ...button.set,
                            [name]: valueOf(field, event.target.value),
                          },
                        })
                      }
                    >
                      {field.kind === 'boolean' ? (
                        <>
                          <option value='true'>{t('records.yes')}</option>
                          <option value='false'>{t('records.no')}</option>
                        </>
                      ) : (
                        <>
                          <option value=''>{t('records.none')}</option>
                          {(field.choices ?? []).map((choice) => (
                            <option key={choice} value={choice}>
                              {choice}
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                  ) : null}
                  <Button
                    size='icon-xs'
                    variant='ghost'
                    disabled={Object.keys(button.set).length === 1}
                    aria-label={t('buttons.removeField', {
                      button: label,
                      field: title,
                    })}
                    onClick={() => {
                      const { [name]: _gone, ...set } = button.set;
                      change(index, { ...button, set });
                    }}
                  >
                    <X />
                  </Button>
                </div>
              );
            })}
            {unused.length &&
            Object.keys(button.set).length < MAX_BUTTON_FIELDS ? (
              <select
                className={SMALL_SELECT}
                aria-label={t('buttons.addField', { button: label })}
                value=''
                onChange={(event) => {
                  const field = unused.find(
                    (item) => item.name === event.target.value,
                  );
                  if (field)
                    change(index, {
                      ...button,
                      set: { ...button.set, [field.name]: firstValue(field) },
                    });
                }}
              >
                <option value=''>{t('buttons.addFieldOption')}</option>
                {unused.map((field) => (
                  <option key={field.name} value={field.name}>
                    {field.title}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        );
      })}
      {first ? (
        <Button
          size='xs'
          variant='outline'
          className='justify-self-start'
          disabled={props.buttons.length >= MAX_BUTTONS}
          onClick={() => {
            setKeys([...keys, Math.max(-1, ...keys) + 1]);
            props.onChange([
              ...props.buttons,
              {
                title: '',
                set: { [first.name]: firstValue(first) },
              },
            ]);
          }}
        >
          <Plus data-icon='inline-start' />
          {t('buttons.add')}
        </Button>
      ) : null}
    </fieldset>
  );
}
