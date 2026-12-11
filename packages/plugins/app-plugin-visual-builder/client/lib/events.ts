import { LIST_KINDS, type PageBlock } from '../../shared/pages.js';
import type { RuleEvent, RuleView } from '../../shared/rules.js';

/**
 * An event of a component of a page, as the object inspector's Events tab lists it: something a person does on the
 * component, or that happens to the records of its table, and the rules it sets off.
 *
 * - `fires`: the rule event the change it makes sets off; without it, the event changes no record.
 * - `fields`: the fields the change sets, when it sets only those, so only the rules that watch one of them, or no
 *   field at all, are set off.
 * - `opens`: the event opens a page, as a table block's row does; its handler is the block's `opens` property.
 */
export interface ComponentEvent {
  readonly id: string;
  /** The translation key of its name, under `inspector.events.names`. */
  readonly name: string;
  /** The values its name shows, such as a button's title. */
  readonly values?: Readonly<Record<string, string>>;
  readonly fires?: RuleEvent;
  readonly fields?: readonly string[];
  readonly opens?: true;
}

const TABLE_EVENTS: readonly RuleEvent[] = [
  'created',
  'updated',
  'deleted',
  'scheduled',
];

/**
 * The events of a component of a page: of the page itself, every event of its table's records; of a block, what a
 * person does on it. A chart and an external block have none.
 */
export function componentEvents(
  block: PageBlock | undefined,
): ComponentEvent[] {
  if (!block)
    return TABLE_EVENTS.map((event) => ({
      id: event,
      name: event,
      fires: event,
    }));
  const events: ComponentEvent[] = [];
  if (LIST_KINDS.includes(block.kind))
    events.push({ id: 'rowClick', name: 'rowClick', opens: true });
  switch (block.kind) {
    case 'form':
      events.push({ id: 'submit', name: 'submit', fires: 'created' });
      break;
    case 'details':
      events.push(
        { id: 'edit', name: 'edit', fires: 'updated' },
        { id: 'remove', name: 'remove', fires: 'deleted' },
        ...(block.buttons ?? []).map((button, index) => ({
          id: `button:${String(index)}`,
          name: 'button',
          values: { title: button.title },
          fires: 'updated' as const,
          fields: Object.keys(button.set),
        })),
      );
      break;
    case 'related':
      events.push({ id: 'addRelated', name: 'addRelated', fires: 'created' });
      break;
    case 'kanban':
      events.push({
        id: 'cardMove',
        name: 'cardMove',
        fires: 'updated',
        ...(block.groupBy ? { fields: [block.groupBy] } : {}),
      });
      break;
    case 'calendar':
      events.push(
        {
          id: 'dayMove',
          name: 'dayMove',
          fires: 'updated',
          ...(block.dateField ? { fields: [block.dateField] } : {}),
        },
        { id: 'dayAdd', name: 'dayAdd', fires: 'created' },
      );
      break;
    default:
      break;
  }
  return events;
}

/** The table whose records a block changes: a related block's own table, otherwise the page's. */
export function eventTable(block: PageBlock | undefined, page: string): string {
  return block?.kind === 'related' && block.table ? block.table : page;
}

/**
 * The rules of `table` that `event` sets off: those of its rule event and, when it sets only some fields, those that
 * watch one of them or no field at all. A rule that is off is listed too, so it can be turned on.
 */
export function rulesFor(
  event: ComponentEvent,
  rules: readonly RuleView[],
  table: string,
): RuleView[] {
  return rules.filter(
    (rule) =>
      rule.table === table &&
      rule.event === event.fires &&
      (event.fields === undefined ||
        rule.condition === undefined ||
        event.fields.includes(rule.condition.field)),
  );
}
