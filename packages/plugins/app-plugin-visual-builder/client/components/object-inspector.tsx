import { useTranslation } from '@nocobase/i18n/client';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  ClipboardCopy,
  CopyPlus,
  FileText,
  Folder,
  PanelRightClose,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { MAX_BLOCKS, pageTabs, type PageBlock } from '../../shared/pages.js';
import { Badge } from './ui/badge.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';

/** A block of the page being edited, with the id the editor keeps for it while it moves. */
export interface InspectedItem {
  readonly id: number;
  readonly block: PageBlock;
}

/** A group of properties of the component the inspector shows: its title and the editors of its properties. */
export interface InspectorSection {
  readonly id: string;
  readonly title: string;
  readonly content: ReactNode;
}

/**
 * Lays a section's settings out as a property grid: each setting's name beside its editor, and a hint under both.
 * Written as classes on the section, so the settings a block already has keep their markup.
 */
const PROPERTY_GRID =
  'grid gap-2 text-sm [&_label.grid]:grid-cols-[minmax(0,7rem)_minmax(0,1fr)] [&_label.grid]:items-center [&_label.grid]:gap-x-2 [&_label.grid>span]:col-span-2 [&_label.grid>datalist]:hidden [&_div.grid-cols-2]:grid-cols-1';

/** `text` in lower case without accents, for a search that finds «Título» by «titulo». */
function folded(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** The name the component selector and the structure give a block: its place, its kind and its heading. */
function blockCaption(
  t: (key: string, options?: Record<string, unknown>) => string,
  block: PageBlock,
  index: number,
): string {
  const kind = t(`blocks.kinds.${block.kind}`);
  return block.title
    ? t('inspector.blockOptionTitled', {
        index: index + 1,
        kind,
        title: block.title,
      })
    : t('inspector.blockOption', { index: index + 1, kind });
}

/** One collapsible group of properties, hidden while a search finds nothing in it. */
function SectionPanel(props: {
  readonly section: InspectorSection;
  readonly query: string;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly onMatch: (id: string, matches: boolean) => void;
}): ReactElement {
  const bodyRef = useRef<HTMLDivElement>(null);
  const { section, query, onMatch } = props;
  // A search looks through everything the section shows, its options included, so it finds a property by its name
  // or by a value it offers; the section stays mounted while closed, so there is always something to look through.
  useLayoutEffect(() => {
    const text = folded(
      `${section.title} ${bodyRef.current?.textContent ?? ''}`,
    );
    onMatch(section.id, query === '' || text.includes(folded(query)));
  });
  const searching = query !== '';
  const open = props.open || searching;
  const headingId = `vb-inspector-${section.id}`;
  return (
    <section aria-labelledby={headingId} className='border-t first:border-t-0'>
      <h3 id={headingId} className='m-0'>
        <button
          type='button'
          aria-expanded={open}
          className='flex w-full items-center gap-1 bg-muted/60 px-3 py-1.5 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase hover:bg-muted'
          onClick={props.onToggle}
        >
          {open ? (
            <ChevronDown aria-hidden className='size-3.5' />
          ) : (
            <ChevronRight aria-hidden className='size-3.5' />
          )}
          {section.title}
        </button>
      </h3>
      <div
        ref={bodyRef}
        hidden={!open}
        className={`px-3 py-3 ${PROPERTY_GRID}`}
      >
        {section.content}
      </div>
    </section>
  );
}

/**
 * The page editor's object inspector, as an IDE has one: a selector of the component to inspect, the page or one of
 * its blocks; the structure of the page, its tabs and the blocks on each; and the selected component's properties in
 * collapsible groups that a search narrows. Every change goes through the editor, which keeps the undo history.
 */
export function ObjectInspector(props: {
  readonly pageTitle: string;
  readonly items: readonly InspectedItem[];
  /** The blocks selected: none for the page, one, or several. */
  readonly selectedIds: readonly number[];
  /** The indexes of the blocks that need attention before the page can be saved. */
  readonly problems: readonly number[];
  /** Selects a block, or the page; `additive` adds the block to the selection or takes it out. */
  readonly onSelect: (id: number | undefined, additive?: boolean) => void;
  readonly onDuplicate: (ids: readonly number[]) => void;
  readonly onMove: (id: number, by: -1 | 1) => void;
  readonly onRemove: (ids: readonly number[]) => void;
  /** Copies the selected blocks, for a paste on this page or another. */
  readonly onCopy: () => void;
  /** The properties the selected blocks share, shown in place of the tabs while several are selected. */
  readonly multi?: ReactNode;
  readonly onHide: () => void;
  /** The groups of properties of the selected component: the page's own, or the selected block's. */
  readonly sections: readonly InspectorSection[];
  /** The selected component's events, shown on the Events tab. */
  readonly events: ReactNode;
}): ReactElement {
  const { t } = useTranslation(VISUAL_BUILDER_PACKAGE);
  const { items, selectedIds } = props;
  const selectedId = selectedIds.length === 1 ? selectedIds[0] : undefined;
  const several = selectedIds.length > 1;
  const [query, setQuery] = useState('');
  const [closed, setClosed] = useState<readonly string[]>([]);
  const [structureOpen, setStructureOpen] = useState(true);
  const [tab, setTab] = useState<'properties' | 'events'>('properties');
  const [matches, setMatches] = useState<Readonly<Record<string, boolean>>>({});
  const index = items.findIndex((item) => item.id === selectedId);
  const selected = items[index];
  const tabs = pageTabs(items.map((item) => item.block));
  const groups: { readonly tab: string | undefined; readonly at: number[] }[] =
    [
      {
        tab: undefined,
        at: items.flatMap((item, at) =>
          item.block.tab === undefined ? [at] : [],
        ),
      },
      ...tabs.map((tab) => ({
        tab,
        at: items.flatMap((item, at) => (item.block.tab === tab ? [at] : [])),
      })),
    ];
  const onMatch = (id: string, found: boolean) =>
    setMatches((current) =>
      current[id] === found ? current : { ...current, [id]: found },
    );
  const nothingFound =
    query !== '' &&
    props.sections.length > 0 &&
    props.sections.every((section) => matches[section.id] === false);

  const treeItem = (at: number) => {
    const item = items[at];
    if (!item) return null;
    const current = selectedIds.includes(item.id);
    const invalid = props.problems.includes(at);
    return (
      <li key={item.id}>
        <button
          type='button'
          aria-current={current ? 'true' : undefined}
          className={`flex w-full items-center gap-1.5 rounded px-1.5 py-0.5 text-left text-xs ${current ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
          onClick={(event) =>
            props.onSelect(
              item.id,
              event.ctrlKey || event.metaKey || event.shiftKey,
            )
          }
        >
          <SlidersHorizontal aria-hidden className='size-3 shrink-0' />
          <span className='truncate'>{blockCaption(t, item.block, at)}</span>
          {invalid ? (
            <span
              className='ml-auto size-2 shrink-0 rounded-full bg-destructive'
              title={t('inspector.invalid')}
            />
          ) : null}
        </button>
      </li>
    );
  };

  return (
    <div className='flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground shadow-sm'>
      <div className='flex items-center justify-between gap-2 border-b px-3 py-2'>
        <h2 className='text-sm font-semibold'>{t('inspector.title')}</h2>
        <Button
          size='icon-xs'
          variant='ghost'
          aria-label={t('inspector.hide')}
          title={`${t('inspector.hide')} (F11)`}
          onClick={props.onHide}
        >
          <PanelRightClose />
        </Button>
      </div>

      <div className='border-b px-3 py-2'>
        <select
          aria-label={t('inspector.component')}
          className='h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm font-medium outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'
          value={
            several
              ? 'several'
              : selectedId === undefined
                ? ''
                : String(selectedId)
          }
          onChange={(event) =>
            props.onSelect(
              event.target.value === ''
                ? undefined
                : Number(event.target.value),
            )
          }
        >
          {several ? (
            <option value='several' disabled>
              {t('inspector.multi.title', { count: selectedIds.length })}
            </option>
          ) : null}
          <option value=''>
            {t('inspector.pageOption', { title: props.pageTitle })}
          </option>
          {groups.map((group) =>
            group.at.length ? (
              <optgroup
                key={group.tab ?? ''}
                label={group.tab ?? t('inspector.everyTab')}
              >
                {group.at.map((at) => {
                  const item = items[at];
                  return item ? (
                    <option key={item.id} value={String(item.id)}>
                      {blockCaption(t, item.block, at)}
                    </option>
                  ) : null;
                })}
              </optgroup>
            ) : null,
          )}
        </select>
      </div>

      <section aria-labelledby='vb-inspector-structure' className='border-b'>
        <h3 id='vb-inspector-structure' className='m-0'>
          <button
            type='button'
            aria-expanded={structureOpen}
            className='flex w-full items-center gap-1 px-3 py-1.5 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase hover:bg-muted'
            onClick={() => setStructureOpen(!structureOpen)}
          >
            {structureOpen ? (
              <ChevronDown aria-hidden className='size-3.5' />
            ) : (
              <ChevronRight aria-hidden className='size-3.5' />
            )}
            {t('inspector.structure')}
          </button>
        </h3>
        {structureOpen ? (
          <nav
            aria-label={t('inspector.structure')}
            className='max-h-56 overflow-y-auto px-2 pb-2'
          >
            <button
              type='button'
              aria-current={selectedIds.length === 0 ? 'true' : undefined}
              className={`flex w-full items-center gap-1.5 rounded px-1.5 py-0.5 text-left text-xs font-medium ${selectedIds.length === 0 ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
              onClick={() => props.onSelect(undefined)}
            >
              <FileText aria-hidden className='size-3 shrink-0' />
              <span className='truncate'>
                {t('inspector.page')} · {props.pageTitle}
              </span>
            </button>
            <ul className='ml-3 border-l pl-1.5'>
              {groups[0]?.at.map(treeItem)}
              {groups.slice(1).map((group) => (
                <li key={group.tab}>
                  <span className='flex items-center gap-1.5 px-1.5 py-0.5 text-xs text-muted-foreground'>
                    <Folder aria-hidden className='size-3 shrink-0' />
                    <span className='truncate'>{group.tab}</span>
                  </span>
                  <ul className='ml-3 border-l pl-1.5'>
                    {group.at.map(treeItem)}
                  </ul>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </section>

      {selected ? (
        <div className='flex flex-wrap items-center gap-1 border-b px-3 py-2'>
          <Badge variant='secondary'>
            {t(`blocks.kinds.${selected.block.kind}`)}
          </Badge>
          <span className='text-xs text-muted-foreground'>
            {t('inspector.positionValue', {
              index: index + 1,
              count: items.length,
            })}
          </span>
          <span className='ml-auto flex gap-0.5'>
            <Button
              size='icon-xs'
              variant='ghost'
              aria-label={t('inspector.duplicate')}
              title={`${t('inspector.duplicate')} (Ctrl+D)`}
              disabled={items.length >= MAX_BLOCKS}
              onClick={() => props.onDuplicate([selected.id])}
            >
              <CopyPlus />
            </Button>
            <Button
              size='icon-xs'
              variant='ghost'
              aria-label={t('inspector.multi.copy')}
              title={`${t('inspector.multi.copy')} (Ctrl+C)`}
              onClick={props.onCopy}
            >
              <ClipboardCopy />
            </Button>
            <Button
              size='icon-xs'
              variant='ghost'
              aria-label={t('inspector.moveUp')}
              title={`${t('inspector.moveUp')} (Alt+↑)`}
              disabled={index === 0}
              onClick={() => props.onMove(selected.id, -1)}
            >
              <ArrowUp />
            </Button>
            <Button
              size='icon-xs'
              variant='ghost'
              aria-label={t('inspector.moveDown')}
              title={`${t('inspector.moveDown')} (Alt+↓)`}
              disabled={index === items.length - 1}
              onClick={() => props.onMove(selected.id, 1)}
            >
              <ArrowDown />
            </Button>
            <Button
              size='icon-xs'
              variant='ghost'
              aria-label={t('inspector.remove')}
              title={`${t('inspector.remove')} (Del)`}
              disabled={items.length === 1}
              onClick={() => props.onRemove([selected.id])}
            >
              <Trash2 />
            </Button>
          </span>
        </div>
      ) : null}
      {several ? (
        <div className='flex flex-wrap items-center gap-1 border-b px-3 py-2'>
          <Badge variant='secondary'>
            {t('inspector.multi.title', { count: selectedIds.length })}
          </Badge>
          <span className='ml-auto flex gap-0.5'>
            <Button
              size='icon-xs'
              variant='ghost'
              aria-label={t('inspector.duplicate')}
              title={`${t('inspector.duplicate')} (Ctrl+D)`}
              disabled={items.length >= MAX_BLOCKS}
              onClick={() => props.onDuplicate(selectedIds)}
            >
              <CopyPlus />
            </Button>
            <Button
              size='icon-xs'
              variant='ghost'
              aria-label={t('inspector.multi.copy')}
              title={`${t('inspector.multi.copy')} (Ctrl+C)`}
              onClick={props.onCopy}
            >
              <ClipboardCopy />
            </Button>
            <Button
              size='icon-xs'
              variant='ghost'
              aria-label={t('inspector.remove')}
              title={`${t('inspector.remove')} (Del)`}
              disabled={selectedIds.length >= items.length}
              onClick={() => props.onRemove(selectedIds)}
            >
              <Trash2 />
            </Button>
          </span>
        </div>
      ) : null}
      {several ? props.multi : null}

      {several ? null : (
        <>
          <div
            role='tablist'
            aria-label={t('inspector.title')}
            className='flex border-b px-3'
          >
            {(['properties', 'events'] as const).map((id) => (
              <button
                key={id}
                type='button'
                role='tab'
                id={`vb-inspector-tab-${id}`}
                aria-selected={tab === id}
                aria-controls={`vb-inspector-panel-${id}`}
                className={`-mb-px border-b-2 px-3 py-1.5 text-xs font-medium ${tab === id ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                onClick={() => setTab(id)}
              >
                {t(`inspector.tabs.${id}`)}
              </button>
            ))}
          </div>
          {tab === 'events' ? (
            <div
              role='tabpanel'
              id='vb-inspector-panel-events'
              aria-labelledby='vb-inspector-tab-events'
            >
              {props.events}
            </div>
          ) : (
            <div
              role='tabpanel'
              id='vb-inspector-panel-properties'
              aria-labelledby='vb-inspector-tab-properties'
            >
              <div className='border-b px-3 py-2'>
                <label className='relative block'>
                  <Search
                    aria-hidden
                    className='pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground'
                  />
                  <Input
                    type='search'
                    aria-label={t('inspector.search')}
                    placeholder={t('inspector.search')}
                    value={query}
                    className='h-7 pl-7 text-xs'
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
              </div>

              <div>
                {props.sections.map((section) => (
                  <div
                    key={`${String(selectedId)}:${section.id}`}
                    hidden={query !== '' && matches[section.id] === false}
                  >
                    <SectionPanel
                      section={section}
                      query={query}
                      open={!closed.includes(section.id)}
                      onToggle={() =>
                        setClosed(
                          closed.includes(section.id)
                            ? closed.filter((id) => id !== section.id)
                            : [...closed, section.id],
                        )
                      }
                      onMatch={onMatch}
                    />
                  </div>
                ))}
                {nothingFound ? (
                  <p className='px-3 py-3 text-xs text-muted-foreground'>
                    {t('inspector.noMatch', { query })}
                  </p>
                ) : null}
              </div>
            </div>
          )}
        </>
      )}
      <p className='border-t px-3 py-2 text-[0.7rem] leading-snug text-muted-foreground'>
        {t('inspector.shortcuts')} · {t('inspector.multi.shortcuts')}
      </p>
    </div>
  );
}
