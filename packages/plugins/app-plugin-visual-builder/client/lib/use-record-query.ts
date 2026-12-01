import { useEffect, useState } from 'react';

import type {
  RecordCondition,
  RecordQuery,
  RecordSort,
} from '../../shared/data.js';
import type { SavedView } from '../../shared/pages.js';
import type { TableView } from '../../shared/tables.js';
import {
  conditionsOf,
  effectiveQuery,
  type ConditionDraft,
} from './conditions.js';

export interface QueryBarProps {
  readonly table: TableView;
  readonly views: readonly SavedView[];
  readonly view: number;
  readonly onView: (index: number) => void;
  readonly search: string;
  readonly onSearch: (search: string) => void;
  readonly drafts: readonly ConditionDraft[];
  readonly onDrafts: (drafts: ConditionDraft[]) => void;
  readonly open: boolean;
  readonly onOpen: (open: boolean) => void;
}

/** What a list of records is narrowed and ordered by, as the person chooses it, and the query it makes. */
export interface RecordQueryState {
  readonly query: RecordQuery;
  readonly page: number;
  readonly setPage: (page: number) => void;
  readonly sort: RecordSort | undefined;
  readonly setSort: (sort: RecordSort | undefined) => void;
  readonly bar: QueryBarProps;
}

/**
 * The search, conditions, order and view a person chooses over a list, starting on page 1 again whenever any of them
 * changes. `fixed` conditions always hold, such as the link a related block lists by.
 */
export function useRecordQuery(
  table: TableView,
  views: readonly SavedView[] = [],
  fixed: readonly RecordCondition[] = [],
): RecordQueryState {
  const [page, setPage] = useState(1);
  const [view, setView] = useState(-1);
  const [search, setSearch] = useState('');
  const [typed, setTyped] = useState('');
  const [drafts, setDrafts] = useState<ConditionDraft[]>([]);
  const [sort, setSort] = useState<RecordSort>();
  const [open, setOpen] = useState(false);
  // The search is sent once the person stops typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(typed);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [typed]);
  const conditions = conditionsOf(table, drafts);
  const chosen = view >= 0 ? views[view] : undefined;
  return {
    query: effectiveQuery(
      chosen,
      {
        ...(conditions.length ? { conditions } : {}),
        ...(search ? { search } : {}),
        ...(sort ? { sort } : {}),
      },
      fixed,
    ),
    page,
    setPage,
    sort: sort ?? chosen?.sort,
    setSort: (next) => {
      setSort(next);
      setPage(1);
    },
    bar: {
      table,
      views,
      view,
      onView: (index) => {
        setView(index);
        setSort(undefined);
        setPage(1);
      },
      search: typed,
      onSearch: setTyped,
      drafts,
      onDrafts: (next) => {
        setDrafts(next);
        setPage(1);
      },
      open,
      onOpen: setOpen,
    },
  };
}
