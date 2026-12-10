import { useApiClient } from '@nocobase/app-client';

import type { ChartPoints } from '../shared/charts.js';
import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import {
  VISUAL_BUILDER_NAMESPACE,
  type VisualBuilderMe,
} from '../shared/access.js';
import type {
  BatchUpdateResult,
  BuilderRecord,
  DataTableView,
  EmptyTablePreview,
  EmptyTableResult,
  ImportRequest,
  ImportResult,
  LinkOption,
  PersonOption,
  RecordFile,
  RecordChangeView,
  RecordQuery,
  RecordLabels,
  RecordValues,
  TrashEntry,
} from '../shared/data.js';
import type {
  TemplateInput,
  TemplatePatch,
  TemplateView,
} from '../shared/templates.js';
import type {
  DocumentInput,
  DocumentPatch,
  DocumentView,
} from '../shared/documents.js';
import type { CommentView } from '../shared/comments.js';
import type {
  WebhookDelivery,
  WebhookInput,
  WebhookPatch,
  WebhookView,
} from '../shared/webhooks.js';
import type {
  FormSubmission,
  OpenPublicForm,
  PublicFormInput,
  PublicFormPatch,
  PublicFormView,
} from '../shared/public-forms.js';
import type { ExportRequest, ExportResult } from '../shared/export.js';
import type { FieldDefault } from '../shared/defaults.js';
import type { TextFormat } from '../shared/formats.js';
import type { FieldLimits } from '../shared/limits.js';
import type { FieldFormula } from '../shared/formulas.js';
import type {
  BlockTotals,
  RecordTotals,
  TotalsGrouping,
} from '../shared/list-format.js';
import type { FieldSequence } from '../shared/sequences.js';
import type {
  OpenPageView,
  PageInput,
  PagePatch,
  PageView,
} from '../shared/pages.js';
import type {
  RecipientOptions,
  RuleInput,
  RulePatch,
  RuleRun,
  RuleView,
} from '../shared/rules.js';
import type {
  ChangePreview,
  FieldCondition,
  FieldInput,
  FieldTransitions,
  TableChange,
  TableSummary,
  TableView,
  TitlesPatch,
  FieldRenameResult,
} from '../shared/tables.js';

const base = VISUAL_BUILDER_NAMESPACE;

/** Reads `GET /api/visualBuilder/me`: what the signed-in person may do in the builder beyond opening it. */
export function useVisualBuilderMe(): UseQueryResult<VisualBuilderMe> {
  const api = useApiClient();
  return useQuery({
    queryKey: ['visualBuilder', 'me'],
    queryFn: async () =>
      (await api.request<{ data: VisualBuilderMe }>({ path: `${base}/me` }))
        .data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Reads `GET /api/visualBuilder/tables`. */
export function useTables(): UseQueryResult<readonly TableSummary[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: ['visualBuilder', 'tables'],
    queryFn: async () =>
      (await api.request<{ data: TableSummary[] }>({ path: `${base}/tables` }))
        .data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Reads `GET /api/visualBuilder/tables/{table}`. */
export function useTable(
  name: string,
  enabled = true,
): UseQueryResult<TableView> {
  const api = useApiClient();
  return useQuery({
    queryKey: ['visualBuilder', 'tables', name],
    enabled,
    queryFn: async () =>
      (
        await api.request<{ data: TableView }>({
          path: `${base}/tables/${encodeURIComponent(name)}`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Reads `GET /api/visualBuilder/tables/{table}` for each of `names`, as the tables load. */
export function useTableViews(names: readonly string[]): TableView[] {
  const api = useApiClient();
  return useQueries({
    queries: names.map((name) => ({
      queryKey: ['visualBuilder', 'tables', name],
      queryFn: async () =>
        (
          await api.request<{ data: TableView }>({
            path: `${base}/tables/${encodeURIComponent(name)}`,
          })
        ).data,
      retry: false,
      refetchOnWindowFocus: false,
    })),
    combine: (results) => results.flatMap((result) => result.data ?? []),
  });
}

/** What the builder pages change, each a request that refreshes the tables once it succeeds. */
export type TableAction =
  | {
      readonly type: 'createTable';
      readonly change: Extract<TableChange, { type: 'createTable' }>;
    }
  | {
      readonly type: 'updateTable';
      readonly table: string;
      readonly patch: TitlesPatch;
    }
  | {
      readonly type: 'dropTable';
      readonly table: string;
      readonly confirm: string;
    }
  | {
      readonly type: 'addField';
      readonly table: string;
      readonly field: FieldInput;
    }
  | {
      readonly type: 'updateField';
      readonly table: string;
      readonly field: string;
      readonly patch: TitlesPatch & {
        readonly choices?: readonly string[];
        readonly indexed?: boolean;
        readonly transitions?: FieldTransitions | null;
        readonly requiredWhen?: FieldCondition | null;
        readonly format?: TextFormat | null;
        readonly limits?: FieldLimits | null;
        readonly defaultValue?: FieldDefault | null;
        readonly sequence?: FieldSequence | null;
        readonly formula?: FieldFormula | null;
        readonly restricted?: boolean;
      };
    }
  | {
      readonly type: 'dropField';
      readonly table: string;
      readonly field: string;
      readonly confirm: string;
    };

export function useTableAction(): UseMutationResult<
  TableView | undefined,
  Error,
  TableAction
> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: TableAction) => {
      const table = (name: string) =>
        `${base}/tables/${encodeURIComponent(name)}`;
      switch (action.type) {
        case 'createTable': {
          const { type: _type, ...json } = action.change;
          return (
            await api.request<{ data: TableView }>({
              path: `${base}/tables`,
              method: 'POST',
              json,
            })
          ).data;
        }
        case 'updateTable':
          return (
            await api.request<{ data: TableView }>({
              path: table(action.table),
              method: 'PATCH',
              json: action.patch,
            })
          ).data;
        case 'dropTable':
          await api.request({
            path: table(action.table),
            method: 'DELETE',
            query: { confirm: action.confirm },
          });
          return undefined;
        case 'addField':
          return (
            await api.request<{ data: TableView }>({
              path: `${table(action.table)}/fields`,
              method: 'POST',
              json: action.field,
            })
          ).data;
        case 'updateField':
          return (
            await api.request<{ data: TableView }>({
              path: `${table(action.table)}/fields/${encodeURIComponent(action.field)}`,
              method: 'PATCH',
              json: action.patch,
            })
          ).data;
        case 'dropField':
          await api.request({
            path: `${table(action.table)}/fields/${encodeURIComponent(action.field)}`,
            method: 'DELETE',
            query: { confirm: action.confirm },
          });
          return undefined;
      }
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['visualBuilder', 'tables'] }),
  });
}

/**
 * `POST /api/visualBuilder/tables/{table}/fields/{field}/rename`: renames a field, which rewrites the pages, rules and
 * documents that name it, so everything the builder shows is read again once it succeeds.
 */
export function useRenameField(): UseMutationResult<
  FieldRenameResult,
  Error,
  { readonly table: string; readonly field: string; readonly name: string }
> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ table, field, name }) =>
      (
        await api.request<{ data: FieldRenameResult }>({
          path: `${base}/tables/${encodeURIComponent(table)}/fields/${encodeURIComponent(field)}/rename`,
          method: 'POST',
          json: { name },
        })
      ).data,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['visualBuilder'] }),
  });
}

/** Reads `POST /api/visualBuilder/previewChange`: what a change would do, before it is made. */
export function useChangePreview(
  change: TableChange | undefined,
): UseQueryResult<ChangePreview> {
  const api = useApiClient();
  return useQuery({
    queryKey: ['visualBuilder', 'preview', change],
    enabled: change !== undefined,
    queryFn: async () =>
      (
        await api.request<{ data: ChangePreview }>({
          path: `${base}/previewChange`,
          method: 'POST',
          json: change,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
}

/** The page size the records page lists. */
export const RECORDS_PAGE_SIZE = 20;

const dataKey = (table: string) => ['visualBuilder', 'tables', table, 'data'];

/** Reads `GET /api/visualBuilder/data/{table}`: the fields, and what the caller may do with the records. */
export function useDataTable(
  name: string,
  enabled = true,
): UseQueryResult<DataTableView> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...dataKey(name), 'table'],
    enabled,
    queryFn: async () =>
      (
        await api.request<{ data: DataTableView }>({
          path: `${base}/data/${encodeURIComponent(name)}`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export interface RecordsPage {
  readonly records: readonly BuilderRecord[];
  readonly total: number;
  /** The labels of the records the link fields link to. */
  readonly labels: RecordLabels;
}

/**
 * Reads `GET /api/visualBuilder/data/{table}/records`, one page at a time, of the records that meet the query's
 * conditions and contain its search, in its order and then newest first.
 */
export function useRecords(
  name: string,
  page: number,
  enabled = true,
  query: RecordQuery = {},
  pageSize: number = RECORDS_PAGE_SIZE,
): UseQueryResult<RecordsPage> {
  const api = useApiClient();
  const conditions = query.conditions?.length ? query.conditions : undefined;
  const search = query.search?.trim() || undefined;
  return useQuery({
    queryKey: [
      ...dataKey(name),
      'records',
      page,
      conditions ?? null,
      search ?? null,
      query.sort ?? null,
      pageSize,
    ],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const answer = await api.request<{
        data: BuilderRecord[];
        meta: { total: number; labels?: RecordLabels };
      }>({
        path: `${base}/data/${encodeURIComponent(name)}/records`,
        query: {
          page: String(page),
          pageSize: String(pageSize),
          ...(conditions ? { filter: JSON.stringify(conditions) } : {}),
          ...(search ? { search } : {}),
          ...(query.sort
            ? {
                sort: `${query.sort.direction === 'desc' ? '-' : ''}${query.sort.field}`,
              }
            : {}),
        },
      });
      return {
        records: answer.data,
        total: answer.meta.total,
        labels: answer.meta.labels ?? {},
      };
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/**
 * How many records meet each of `queries`, read as `GET /api/visualBuilder/data/{table}/records` with a page of one
 * record; `undefined` while a count loads or when it could not be read.
 */
export function useRecordCounts(
  name: string,
  queries: readonly RecordQuery[],
  enabled = true,
): (number | undefined)[] {
  const api = useApiClient();
  return useQueries({
    queries: queries.map((query) => {
      const conditions = query.conditions?.length
        ? query.conditions
        : undefined;
      return {
        queryKey: [...dataKey(name), 'records', 'count', conditions ?? null],
        enabled,
        queryFn: async () =>
          (
            await api.request<{
              data: BuilderRecord[];
              meta: { total: number };
            }>({
              path: `${base}/data/${encodeURIComponent(name)}/records`,
              query: {
                page: '1',
                pageSize: '1',
                ...(conditions ? { filter: JSON.stringify(conditions) } : {}),
              },
            })
          ).meta.total,
        retry: false,
        refetchOnWindowFocus: false,
      };
    }),
  }).map((result) => result.data);
}

/**
 * Reads `GET /api/visualBuilder/data/{table}/records/totals`: how many records meet the query, the totals `totals`
 * asks for over all of them, and with `groupBy` the same for each of its values.
 */
export function useRecordTotals(
  name: string,
  query: RecordQuery,
  totals: BlockTotals | undefined,
  groupBy: string | undefined,
  enabled = true,
  grouping: TotalsGrouping = {},
): UseQueryResult<RecordTotals> {
  const api = useApiClient();
  const conditions = query.conditions?.length ? query.conditions : undefined;
  const search = query.search?.trim() || undefined;
  const asked = Object.entries(totals ?? {})
    .map(([field, kind]) => `${kind}.${field}`)
    .join(',');
  const { bucket, seriesBy, timeZone } = grouping;
  return useQuery({
    queryKey: [
      ...dataKey(name),
      'records',
      'totals',
      conditions ?? null,
      search ?? null,
      asked,
      groupBy ?? null,
      bucket ?? null,
      seriesBy ?? null,
      timeZone ?? null,
    ],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () =>
      (
        await api.request<{ data: RecordTotals }>({
          path: `${base}/data/${encodeURIComponent(name)}/records/totals`,
          query: {
            ...(conditions ? { filter: JSON.stringify(conditions) } : {}),
            ...(search ? { search } : {}),
            ...(asked ? { totals: asked } : {}),
            ...(groupBy ? { groupBy } : {}),
            ...(bucket ? { bucket } : {}),
            ...(seriesBy ? { seriesBy } : {}),
            ...(timeZone ? { timeZone } : {}),
          },
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** The values of the number fields `x` and `y` of the records that meet `query`, for a scatter chart. */
export function useChartPoints(
  name: string,
  query: RecordQuery,
  x: string,
  y: string,
  enabled = true,
): UseQueryResult<ChartPoints> {
  const api = useApiClient();
  const conditions = query.conditions?.length ? query.conditions : undefined;
  return useQuery({
    queryKey: [...dataKey(name), 'records', 'points', conditions ?? null, x, y],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () =>
      (
        await api.request<{ data: ChartPoints }>({
          path: `${base}/data/${encodeURIComponent(name)}/records/points`,
          query: {
            ...(conditions ? { filter: JSON.stringify(conditions) } : {}),
            x,
            y,
          },
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Reads `GET /api/visualBuilder/data/{table}/records/{id}`. */
export function useRecord(
  name: string,
  id: number | undefined,
): UseQueryResult<BuilderRecord> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...dataKey(name), 'records', 'one', id],
    enabled: id !== undefined,
    queryFn: async () =>
      (
        await api.request<{ data: BuilderRecord }>({
          path: `${base}/data/${encodeURIComponent(name)}/records/${String(id)}`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Reads `GET /api/visualBuilder/data/{table}/records/{id}/labels`, for a record that has link fields. */
export function useRecordLabels(
  name: string,
  id: number | undefined,
  enabled = true,
): UseQueryResult<RecordLabels> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...dataKey(name), 'records', 'labels', id],
    enabled: enabled && id !== undefined,
    queryFn: async () =>
      (
        await api.request<{ data: RecordLabels }>({
          path: `${base}/data/${encodeURIComponent(name)}/records/${String(id)}/labels`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** A record a link field links to, as its reader may read it, with its table and the names of its own links. */
export interface LinkedRecord {
  readonly table: DataTableView;
  readonly record: BuilderRecord;
  readonly labels: RecordLabels;
}

/**
 * Reads the records that the link fields `links` of `record` link to, each with its table and labels, through the
 * data routes, so that only what the caller may read is answered; a record they may not read is left out.
 */
export function useLinkedRecords(
  table: TableView,
  record: BuilderRecord,
  links: readonly string[],
): ReadonlyMap<string, LinkedRecord> {
  const api = useApiClient();
  const wanted = links.flatMap((name) => {
    const field = table.fields.find((item) => item.name === name);
    const id = record[name];
    return field?.kind === 'link' && field.target && typeof id === 'number'
      ? [{ name, target: field.target, id }]
      : [];
  });
  return useQueries({
    queries: wanted.map(({ target, id }) => ({
      queryKey: [...dataKey(target), 'records', 'linked', id],
      queryFn: async (): Promise<LinkedRecord | null> => {
        const path = `${base}/data/${encodeURIComponent(target)}`;
        try {
          const [view, linked, labels] = await Promise.all([
            api.request<{ data: DataTableView }>({ path }),
            api.request<{ data: BuilderRecord }>({
              path: `${path}/records/${String(id)}`,
            }),
            api.request<{ data: RecordLabels }>({
              path: `${path}/records/${String(id)}/labels`,
            }),
          ]);
          return { table: view.data, record: linked.data, labels: labels.data };
        } catch {
          return null;
        }
      },
      retry: false,
      refetchOnWindowFocus: false,
    })),
    combine: (results) =>
      new Map(
        results.flatMap((result, index) => {
          const name = wanted[index]?.name;
          return result.data && name ? [[name, result.data] as const] : [];
        }),
      ),
  });
}

/** One page of a record's history, newest first, and how many changes it has. */
export interface RecordChangesPage {
  readonly changes: readonly RecordChangeView[];
  readonly total: number;
}

/** Reads `GET /api/visualBuilder/data/{table}/records/{id}/changes`: the latest changes of one record. */
export function useRecordChanges(
  name: string,
  id: number | undefined,
  pageSize = 20,
): UseQueryResult<RecordChangesPage> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...dataKey(name), 'records', 'changes', id, pageSize],
    enabled: id !== undefined,
    queryFn: async () => {
      const answer = await api.request<{
        data: RecordChangeView[];
        meta: { total: number };
      }>({
        path: `${base}/data/${encodeURIComponent(name)}/records/${String(id)}/changes`,
        query: { pageSize: String(pageSize) },
      });
      return { changes: answer.data, total: answer.meta.total };
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** One page of a table's trash. */
export interface TrashPage {
  readonly entries: readonly TrashEntry[];
  readonly total: number;
}

/** The deleted records the trash lists a page at a time. */
export const TRASH_PAGE_SIZE = 20;

/** Reads `GET /api/visualBuilder/data/{table}/trash`: the deleted records that can be restored, last deleted first. */
export function useTrash(
  name: string,
  page: number,
  enabled = true,
): UseQueryResult<TrashPage> {
  const api = useApiClient();
  return useQuery({
    // Under the records, so that deleting or restoring one reads the trash again.
    queryKey: [...dataKey(name), 'records', 'trash', page],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const answer = await api.request<{
        data: TrashEntry[];
        meta: { total: number };
      }>({
        path: `${base}/data/${encodeURIComponent(name)}/trash`,
        query: { page: String(page), pageSize: String(TRASH_PAGE_SIZE) },
      });
      return { entries: answer.data, total: answer.meta.total };
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** `POST /api/visualBuilder/data/{table}/trash/{id}/restore`: brings a deleted record back. */
export function useRestoreRecord(
  table: string,
): UseMutationResult<BuilderRecord, Error, number> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) =>
      (
        await api.request<{ data: BuilderRecord }>({
          path: `${base}/data/${encodeURIComponent(table)}/trash/${String(id)}/restore`,
          method: 'POST',
        })
      ).data,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: [...dataKey(table), 'records'],
      }),
  });
}

/** Calls `POST /api/visualBuilder/data/{table}/records/batchUpdate`: gives the records `ids` the same `values`. */
export function useBatchUpdate(table: string): UseMutationResult<
  BatchUpdateResult,
  Error,
  {
    readonly ids: readonly number[];
    readonly values: RecordValues;
  }
> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (request) =>
      (
        await api.request<{ data: BatchUpdateResult }>({
          path: `${base}/data/${encodeURIComponent(table)}/records/batchUpdate`,
          method: 'POST',
          json: request,
        })
      ).data,
    // A rule may fill in fields or add records to other tables, so every table's records are read again.
    onSuccess: () =>
      queryClient.invalidateQueries({
        predicate: ({ queryKey }) =>
          queryKey[0] === 'visualBuilder' &&
          queryKey[1] === 'tables' &&
          queryKey[3] === 'data' &&
          queryKey[4] === 'records',
      }),
  });
}

/** Reads `GET /api/visualBuilder/data/{table}/options`: the records a link to `table` may choose, by label. */
export function useLinkOptions(
  table: string,
  search: string,
): UseQueryResult<readonly LinkOption[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...dataKey(table), 'records', 'options', search],
    queryFn: async () =>
      (
        await api.request<{ data: LinkOption[] }>({
          path: `${base}/data/${encodeURIComponent(table)}/options`,
          query: search ? { search } : {},
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
    placeholderData: (previous) => previous,
  });
}

/** Searches the people a user field of `table` may hold; asks nothing without a search. */
export function usePeopleOptions(
  table: string,
  search: string,
): UseQueryResult<readonly PersonOption[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...dataKey(table), 'people', search],
    queryFn: async () =>
      (
        await api.request<{ data: PersonOption[] }>({
          path: `${base}/data/${encodeURIComponent(table)}/people`,
          query: { search },
        })
      ).data,
    enabled: search !== '',
    retry: false,
    refetchOnWindowFocus: false,
    placeholderData: (previous) => previous,
  });
}

/** Reads `GET /api/visualBuilder/data/{table}/records/{id}/comments`: the newest comments on a record. */
export function useRecordComments(
  table: string,
  id: number,
  pageSize: number,
  enabled = true,
): UseQueryResult<{ comments: CommentView[]; total: number }> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...dataKey(table), 'records', 'comments', id, pageSize],
    enabled,
    queryFn: async () => {
      const answer = await api.request<{
        data: CommentView[];
        meta: { total: number };
      }>({
        path: `${base}/data/${encodeURIComponent(table)}/records/${String(id)}/comments`,
        query: { pageSize: String(pageSize) },
      });
      return { comments: answer.data, total: answer.meta.total };
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Adds (`body`) or deletes (`remove`) a comment on a record, then reads its comments again. */
export function useCommentAction(
  table: string,
  id: number,
): UseMutationResult<
  void,
  Error,
  { readonly body: string } | { readonly remove: number }
> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const path = `${base}/data/${encodeURIComponent(table)}/records/${String(id)}/comments`;
  return useMutation({
    mutationFn: async (action) => {
      if ('remove' in action)
        await api.request({
          path: `${path}/${String(action.remove)}`,
          method: 'DELETE',
        });
      else
        await api.request({
          path,
          method: 'POST',
          json: { body: action.body },
        });
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: [...dataKey(table), 'records', 'comments', id],
      }),
  });
}

/** Reads `GET /api/visualBuilder/data/{table}/records/{id}/comments/people`: whom a comment may mention. */
export function useMentionOptions(
  table: string,
  id: number,
  search: string,
): UseQueryResult<readonly PersonOption[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...dataKey(table), 'records', 'mentions', id, search],
    queryFn: async () =>
      (
        await api.request<{ data: PersonOption[] }>({
          path: `${base}/data/${encodeURIComponent(table)}/records/${String(id)}/comments/people`,
          query: { search },
        })
      ).data,
    enabled: search !== '',
    retry: false,
    refetchOnWindowFocus: false,
    placeholderData: (previous) => previous,
  });
}

export type RecordAction =
  | { readonly type: 'create'; readonly values: RecordValues }
  | {
      readonly type: 'update';
      readonly id: number;
      readonly values: RecordValues;
    }
  | { readonly type: 'delete'; readonly id: number };

/** Creates, changes or deletes a record of `table`, then refreshes its records. */
export function useRecordAction(
  table: string,
): UseMutationResult<BuilderRecord | undefined, Error, RecordAction> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: RecordAction) => {
      const records = `${base}/data/${encodeURIComponent(table)}/records`;
      switch (action.type) {
        case 'create':
          return (
            await api.request<{ data: BuilderRecord }>({
              path: records,
              method: 'POST',
              json: { values: action.values },
            })
          ).data;
        case 'update':
          return (
            await api.request<{ data: BuilderRecord }>({
              path: `${records}/${action.id}`,
              method: 'PATCH',
              json: { values: action.values },
            })
          ).data;
        case 'delete':
          await api.request({
            path: `${records}/${action.id}`,
            method: 'DELETE',
          });
          return undefined;
      }
    },
    // A rule may fill in fields or add records to other tables, so every table's records are read again.
    onSuccess: () =>
      queryClient.invalidateQueries({
        predicate: ({ queryKey }) =>
          queryKey[0] === 'visualBuilder' &&
          queryKey[1] === 'tables' &&
          queryKey[3] === 'data' &&
          queryKey[4] === 'records',
      }),
  });
}

/** Reads `GET /api/visualBuilder/data/{table}/records/{id}/files`: the files of every attachment field of a record. */
export function useRecordFiles(
  name: string,
  id: number | undefined,
  enabled = true,
): UseQueryResult<readonly RecordFile[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...dataKey(name), 'records', 'files', id],
    enabled: enabled && id !== undefined,
    queryFn: async () =>
      (
        await api.request<{ data: RecordFile[] }>({
          path: `${base}/data/${encodeURIComponent(name)}/records/${String(id)}/files`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export type FileAction =
  | {
      readonly type: 'upload';
      readonly id: number;
      readonly field: string;
      readonly file: File;
    }
  | { readonly type: 'delete'; readonly id: number; readonly fileId: string };

/** Uploads a file to a record's attachment field, or deletes one, then refreshes the record's files and the records. */
export function useFileAction(
  table: string,
): UseMutationResult<RecordFile | undefined, Error, FileAction> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: FileAction) => {
      const record = `${base}/data/${encodeURIComponent(table)}/records/${action.id}`;
      if (action.type === 'delete') {
        await api.request({
          path: `${record}/files/${encodeURIComponent(action.fileId)}`,
          method: 'DELETE',
        });
        return undefined;
      }
      const body = new FormData();
      body.append('file', action.file);
      return (
        await api.request<{ data: RecordFile }>({
          path: `${record}/files/${encodeURIComponent(action.field)}`,
          method: 'POST',
          body,
        })
      ).data;
    },
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: [...dataKey(table), 'records'],
      }),
  });
}

/** Downloads a record's file, or opens an image in a new tab, through the signed-in request. */
export function useOpenFile(
  table: string,
): (id: number, file: RecordFile) => Promise<void> {
  const api = useApiClient();
  return async (id, file) => {
    const stream = await api.stream({
      path: `${base}/data/${encodeURIComponent(table)}/records/${id}/files/${encodeURIComponent(file.id)}/content`,
      query: { download: 'true' },
    });
    const blob = new Blob([await new Response(stream).arrayBuffer()], {
      type: file.mimeType,
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.filename;
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
}

/** Imports records into `table` from CSV with `POST /api/visualBuilder/data/{table}/records/import`. */
/** Reads `GET /api/visualBuilder/tables/{table}/emptyPreview`: what emptying the table would delete, and what keeps it from it. */
export function useEmptyPreview(
  table: string,
  enabled = true,
): UseQueryResult<EmptyTablePreview> {
  const api = useApiClient();
  return useQuery({
    queryKey: ['visualBuilder', 'tables', table, 'emptyPreview'],
    enabled,
    queryFn: async () =>
      (
        await api.request<{ data: EmptyTablePreview }>({
          path: `${base}/tables/${encodeURIComponent(table)}/emptyPreview`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
}

/** `POST /api/visualBuilder/tables/{table}/empty`: deletes every record of the table, confirmed by its name. */
export function useEmptyTable(
  table: string,
): UseMutationResult<EmptyTableResult, Error, { confirm: string }> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { confirm: string }) =>
      (
        await api.request<{ data: EmptyTableResult }>({
          path: `${base}/tables/${encodeURIComponent(table)}/empty`,
          method: 'POST',
          json: body,
        })
      ).data,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: dataKey(table) }),
  });
}

export function useImportRecords(
  table: string,
): UseMutationResult<ImportResult, Error, ImportRequest> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (request: ImportRequest) =>
      (
        await api.request<{ data: ImportResult }>({
          path: `${base}/data/${encodeURIComponent(table)}/records/import`,
          method: 'POST',
          json: request,
        })
      ).data,
    onSuccess: (result) =>
      result.created
        ? queryClient.invalidateQueries({
            queryKey: result.deleted
              ? dataKey(table)
              : [...dataKey(table), 'records'],
          })
        : undefined,
  });
}

const pagesKey = ['visualBuilder', 'pages'];

/** Reads `GET /api/visualBuilder/pages`: every page the builder made. */
export function usePages(): UseQueryResult<readonly PageView[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...pagesKey, 'all'],
    queryFn: async () =>
      (await api.request<{ data: PageView[] }>({ path: `${base}/pages` })).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Reads `GET /api/visualBuilder/pages/{page}`. */
export function usePage(name: string): UseQueryResult<PageView> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...pagesKey, 'all', name],
    queryFn: async () =>
      (
        await api.request<{ data: PageView }>({
          path: `${base}/pages/${encodeURIComponent(name)}`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export type PageAction =
  | { readonly type: 'create'; readonly page: PageInput }
  | {
      readonly type: 'update';
      readonly name: string;
      readonly patch: PagePatch;
    }
  | { readonly type: 'delete'; readonly name: string };

/** Creates, changes or deletes a page, then refreshes the pages. */
export function usePageAction(): UseMutationResult<
  PageView | undefined,
  Error,
  PageAction
> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: PageAction) => {
      switch (action.type) {
        case 'create':
          return (
            await api.request<{ data: PageView }>({
              path: `${base}/pages`,
              method: 'POST',
              json: action.page,
            })
          ).data;
        case 'update':
          return (
            await api.request<{ data: PageView }>({
              path: `${base}/pages/${encodeURIComponent(action.name)}`,
              method: 'PATCH',
              json: action.patch,
            })
          ).data;
        case 'delete':
          await api.request({
            path: `${base}/pages/${encodeURIComponent(action.name)}`,
            method: 'DELETE',
          });
          return undefined;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pagesKey }),
  });
}

/** Reads `GET /api/visualBuilder/pageViews`: the pages the signed-in person may open. */
export function usePageViews(): UseQueryResult<readonly PageView[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...pagesKey, 'views'],
    queryFn: async () =>
      (await api.request<{ data: PageView[] }>({ path: `${base}/pageViews` }))
        .data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Reads `GET /api/visualBuilder/pageViews/{page}`: a page to show, with its table and what the person may do. */
export function usePageView(name: string): UseQueryResult<OpenPageView> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...pagesKey, 'views', name],
    queryFn: async () =>
      (
        await api.request<{ data: OpenPageView }>({
          path: `${base}/pageViews/${encodeURIComponent(name)}`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

const rulesKey = ['visualBuilder', 'rules'] as const;

/** Reads `GET /api/visualBuilder/rules`. */
export function useRules(): UseQueryResult<readonly RuleView[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: rulesKey,
    queryFn: async () =>
      (await api.request<{ data: RuleView[] }>({ path: `${base}/rules` })).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export type RuleAction =
  | { readonly type: 'create'; readonly rule: RuleInput }
  | {
      readonly type: 'update';
      readonly name: string;
      readonly patch: RulePatch;
    }
  | { readonly type: 'delete'; readonly name: string };

/** Creates, changes or deletes a rule, then refreshes the rules. */
export function useRuleAction(): UseMutationResult<
  RuleView | undefined,
  Error,
  RuleAction
> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: RuleAction) => {
      switch (action.type) {
        case 'create':
          return (
            await api.request<{ data: RuleView }>({
              path: `${base}/rules`,
              method: 'POST',
              json: action.rule,
            })
          ).data;
        case 'update':
          return (
            await api.request<{ data: RuleView }>({
              path: `${base}/rules/${encodeURIComponent(action.name)}`,
              method: 'PATCH',
              json: action.patch,
            })
          ).data;
        case 'delete':
          await api.request({
            path: `${base}/rules/${encodeURIComponent(action.name)}`,
            method: 'DELETE',
          });
          return undefined;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: rulesKey }),
  });
}

/** Runs a scheduled rule now, through `POST /api/visualBuilder/rules/{rule}/run`; answers how many records it acted on. */
export function useRunRule(): UseMutationResult<RuleRun, Error, string> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) =>
      (
        await api.request<{ data: RuleRun }>({
          path: `${base}/rules/${encodeURIComponent(name)}/run`,
          method: 'POST',
        })
      ).data,
    // The rule may have changed or added records of any table.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: rulesKey }),
        queryClient.invalidateQueries({
          predicate: ({ queryKey }) =>
            queryKey[0] === 'visualBuilder' &&
            queryKey[1] === 'tables' &&
            queryKey[3] === 'data' &&
            queryKey[4] === 'records',
        }),
      ]),
  });
}

/** Reads `GET /api/visualBuilder/recipients`: every role, and the people matching `search` or named in `ids`. */
export function useRecipients(
  search: string,
  ids: readonly string[],
): UseQueryResult<RecipientOptions> {
  const api = useApiClient();
  const query: Record<string, string> = {};
  if (search) query.search = search;
  if (ids.length) query.ids = ids.join(',');
  return useQuery({
    queryKey: ['visualBuilder', 'recipients', search, ...ids],
    queryFn: async () =>
      (
        await api.request<{ data: RecipientOptions }>({
          path: `${base}/recipients`,
          query,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
    placeholderData: (previous) => previous,
  });
}

/** Asks `POST /api/visualBuilder/exportCode` for the code of tables and the pages that show them. */
export function useExportCode(): UseMutationResult<
  ExportResult,
  Error,
  ExportRequest
> {
  const api = useApiClient();
  return useMutation({
    mutationFn: async (request: ExportRequest) =>
      (
        await api.request<{ data: ExportResult }>({
          path: `${base}/exportCode`,
          method: 'POST',
          json: request,
        })
      ).data,
  });
}

const documentsKey = ['visualBuilder', 'documents'];

/** Reads `GET /api/visualBuilder/documents?table=`: the documents written for a table, to manage them. */
export function useDocuments(
  table: string,
): UseQueryResult<readonly DocumentView[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...documentsKey, table],
    queryFn: async () =>
      (
        await api.request<{ data: DocumentView[] }>({
          path: `${base}/documents`,
          query: { table },
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Reads `GET /api/visualBuilder/data/{table}/documents`: the documents a record of the table prints. */
export function useTableDocuments(
  table: string,
  enabled = true,
): UseQueryResult<readonly DocumentView[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...documentsKey, 'data', table],
    enabled,
    queryFn: async () =>
      (
        await api.request<{ data: DocumentView[] }>({
          path: `${base}/data/${encodeURIComponent(table)}/documents`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export type DocumentAction =
  | { readonly type: 'create'; readonly document: DocumentInput }
  | {
      readonly type: 'update';
      readonly name: string;
      readonly patch: DocumentPatch;
    }
  | { readonly type: 'delete'; readonly name: string };

/** Creates, changes or deletes a document, then refreshes the documents. */
export function useDocumentAction(): UseMutationResult<
  DocumentView | undefined,
  Error,
  DocumentAction
> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: DocumentAction) => {
      switch (action.type) {
        case 'create':
          return (
            await api.request<{ data: DocumentView }>({
              path: `${base}/documents`,
              method: 'POST',
              json: action.document,
            })
          ).data;
        case 'update':
          return (
            await api.request<{ data: DocumentView }>({
              path: `${base}/documents/${encodeURIComponent(action.name)}`,
              method: 'PATCH',
              json: action.patch,
            })
          ).data;
        case 'delete':
          await api.request({
            path: `${base}/documents/${encodeURIComponent(action.name)}`,
            method: 'DELETE',
          });
          return undefined;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: documentsKey }),
  });
}

const templatesKey = ['visualBuilder', 'templates'];

/** Reads `GET /api/visualBuilder/templates?table=`: the record templates of a table, for the builder. */
export function useTemplates(
  table: string,
): UseQueryResult<readonly TemplateView[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...templatesKey, table],
    queryFn: async () =>
      (
        await api.request<{ data: TemplateView[] }>({
          path: `${base}/templates`,
          query: { table },
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Reads `GET /api/visualBuilder/data/{table}/templates`: the templates a new record of the table may start from. */
export function useTableTemplates(
  table: string,
  enabled = true,
): UseQueryResult<readonly TemplateView[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...templatesKey, 'data', table],
    enabled,
    queryFn: async () =>
      (
        await api.request<{ data: TemplateView[] }>({
          path: `${base}/data/${encodeURIComponent(table)}/templates`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export type TemplateAction =
  | { readonly type: 'create'; readonly template: TemplateInput }
  | {
      readonly type: 'update';
      readonly name: string;
      readonly patch: TemplatePatch;
    }
  | { readonly type: 'delete'; readonly name: string };

/** Creates, changes or deletes a record template through `/api/visualBuilder/templates`. */
export function useTemplateAction(): UseMutationResult<
  TemplateView | undefined,
  Error,
  TemplateAction
> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: TemplateAction) => {
      switch (action.type) {
        case 'create':
          return (
            await api.request<{ data: TemplateView }>({
              path: `${base}/templates`,
              method: 'POST',
              json: action.template,
            })
          ).data;
        case 'update':
          return (
            await api.request<{ data: TemplateView }>({
              path: `${base}/templates/${encodeURIComponent(action.name)}`,
              method: 'PATCH',
              json: action.patch,
            })
          ).data;
        case 'delete':
          await api.request({
            path: `${base}/templates/${encodeURIComponent(action.name)}`,
            method: 'DELETE',
          });
          return undefined;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: templatesKey }),
  });
}

const publicFormsKey = ['visualBuilder', 'publicForms'];

/** Reads `GET /api/visualBuilder/publicForms?table=`: the public forms of a table. */
export function usePublicForms(
  table: string,
): UseQueryResult<readonly PublicFormView[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...publicFormsKey, table],
    queryFn: async () =>
      (
        await api.request<{ data: PublicFormView[] }>({
          path: `${base}/publicForms`,
          query: { table },
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export type PublicFormAction =
  | { readonly type: 'create'; readonly form: PublicFormInput }
  | {
      readonly type: 'update';
      readonly name: string;
      readonly patch: PublicFormPatch;
    }
  | { readonly type: 'delete'; readonly name: string };

/** Creates, changes or deletes a public form, then reads the forms again. */
export function usePublicFormAction(): UseMutationResult<
  PublicFormView | undefined,
  Error,
  PublicFormAction
> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: PublicFormAction) => {
      switch (action.type) {
        case 'create':
          return (
            await api.request<{ data: PublicFormView }>({
              path: `${base}/publicForms`,
              method: 'POST',
              json: action.form,
            })
          ).data;
        case 'update':
          return (
            await api.request<{ data: PublicFormView }>({
              path: `${base}/publicForms/${encodeURIComponent(action.name)}`,
              method: 'PATCH',
              json: action.patch,
            })
          ).data;
        case 'delete':
          await api.request({
            path: `${base}/publicForms/${encodeURIComponent(action.name)}`,
            method: 'DELETE',
          });
          return undefined;
      }
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: publicFormsKey }),
  });
}

/** Reads `GET /api/visualBuilder/forms/{form}`: a public form as a visitor sees it, with a fresh challenge. */
export function useOpenPublicForm(
  name: string,
): UseQueryResult<OpenPublicForm> {
  const api = useApiClient();
  return useQuery({
    queryKey: ['visualBuilder', 'forms', name],
    queryFn: async () =>
      (
        await api.request<{ data: OpenPublicForm }>({
          path: `${base}/forms/${encodeURIComponent(name)}`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
}

/** Sends `POST /api/visualBuilder/forms/{form}/submit`, and answers the form's message. */
export function useSubmitPublicForm(
  name: string,
): UseMutationResult<{ readonly message?: string }, Error, FormSubmission> {
  const api = useApiClient();
  return useMutation({
    mutationFn: async (submission: FormSubmission) =>
      (
        await api.request<{ data: { message?: string } }>({
          path: `${base}/forms/${encodeURIComponent(name)}/submit`,
          method: 'POST',
          json: submission,
        })
      ).data,
  });
}

const webhooksKey = ['visualBuilder', 'webhooks'];

/** Reads `GET /api/visualBuilder/webhooks?table=`: the webhooks of a table. */
export function useWebhooks(
  table: string,
): UseQueryResult<readonly WebhookView[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...webhooksKey, table],
    queryFn: async () =>
      (
        await api.request<{ data: WebhookView[] }>({
          path: `${base}/webhooks`,
          query: { table },
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/** Reads `GET /api/visualBuilder/webhooks/{webhook}/deliveries`: its last deliveries, the latest first. */
export function useWebhookDeliveries(
  name: string,
  enabled: boolean,
): UseQueryResult<readonly WebhookDelivery[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...webhooksKey, 'deliveries', name],
    enabled,
    queryFn: async () =>
      (
        await api.request<{ data: WebhookDelivery[] }>({
          path: `${base}/webhooks/${encodeURIComponent(name)}/deliveries`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export type WebhookAction =
  | { readonly type: 'create'; readonly webhook: WebhookInput }
  | {
      readonly type: 'update';
      readonly name: string;
      readonly patch: WebhookPatch;
    }
  | { readonly type: 'rotateSecret'; readonly name: string }
  | { readonly type: 'delete'; readonly name: string };

/** Creates, changes, gives a new key to or deletes a webhook, then reads the webhooks again. */
export function useWebhookAction(): UseMutationResult<
  WebhookView | undefined,
  Error,
  WebhookAction
> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: WebhookAction) => {
      switch (action.type) {
        case 'create':
          return (
            await api.request<{ data: WebhookView }>({
              path: `${base}/webhooks`,
              method: 'POST',
              json: action.webhook,
            })
          ).data;
        case 'update':
          return (
            await api.request<{ data: WebhookView }>({
              path: `${base}/webhooks/${encodeURIComponent(action.name)}`,
              method: 'PATCH',
              json: action.patch,
            })
          ).data;
        case 'rotateSecret':
          return (
            await api.request<{ data: WebhookView }>({
              path: `${base}/webhooks/${encodeURIComponent(action.name)}/rotateSecret`,
              method: 'POST',
            })
          ).data;
        case 'delete':
          await api.request({
            path: `${base}/webhooks/${encodeURIComponent(action.name)}`,
            method: 'DELETE',
          });
          return undefined;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: webhooksKey }),
  });
}

/** Sends `POST /api/visualBuilder/webhooks/{webhook}/ping` and answers how the delivery went. */
export function usePingWebhook(): UseMutationResult<
  WebhookDelivery,
  Error,
  string
> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) =>
      (
        await api.request<{ data: WebhookDelivery }>({
          path: `${base}/webhooks/${encodeURIComponent(name)}/ping`,
          method: 'POST',
        })
      ).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: webhooksKey }),
  });
}
