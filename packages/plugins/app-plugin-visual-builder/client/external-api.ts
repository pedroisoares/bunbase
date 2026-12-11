import { ApiClientError, useApiClient } from '@nocobase/app-client';
import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { VISUAL_BUILDER_NAMESPACE } from '../shared/access.js';
import type {
  ExternalChangeView,
  ExternalCondition,
  ExternalConnectionView,
  ExternalDataTableView,
  ExternalRecord,
  ExternalSourceInput,
  ExternalSourcesState,
  ExternalSourceView,
  ExternalTableCheck,
  ExternalTableChoice,
  ExternalTableDraft,
  ExternalTablePatch,
  ExternalTableView,
  ExternalValue,
  PhysicalTableOption,
} from '../shared/external.js';

const base = VISUAL_BUILDER_NAMESPACE;
const key = ['visualBuilder', 'external'] as const;

const once = { retry: false, refetchOnWindowFocus: false } as const;

/** What a reader sees of an external table: `GET /api/visualBuilder/externalData/{table}`. */
export type ExternalDataTable = ExternalDataTableView;

/** Reads `GET /api/visualBuilder/externalConnections`. */
export function useExternalConnections(): UseQueryResult<
  readonly ExternalConnectionView[]
> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key, 'connections'],
    queryFn: async () =>
      (
        await api.request<{ data: ExternalConnectionView[] }>({
          path: `${base}/externalConnections`,
        })
      ).data,
    ...once,
  });
}

/** Reads `GET /api/visualBuilder/externalConnections/{connection}/tables`. */
export function usePhysicalTables(
  connection: string | undefined,
): UseQueryResult<{
  readonly tables: readonly PhysicalTableOption[];
  readonly truncated: boolean;
}> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key, 'physical', connection],
    enabled: connection !== undefined,
    queryFn: async () => {
      const answer = await api.request<{
        data: PhysicalTableOption[];
        meta: { truncated: boolean };
      }>({
        path: `${base}/externalConnections/${encodeURIComponent(connection ?? '')}/tables`,
      });
      return { tables: answer.data, truncated: answer.meta.truncated };
    },
    ...once,
  });
}

/** Reads what the builder infers of each of `tables`, as the inspections answer. */
export function useInspections(
  connection: string,
  tables: readonly { readonly schema: string; readonly tableName: string }[],
): UseQueryResult<ExternalTableDraft>[] {
  const api = useApiClient();
  return useQueries({
    queries: tables.map((table) => ({
      queryKey: [...key, 'inspect', connection, table.schema, table.tableName],
      queryFn: async () =>
        (
          await api.request<{ data: ExternalTableDraft }>({
            path: `${base}/externalConnections/${encodeURIComponent(connection)}/inspect`,
            query: { schema: table.schema, table: table.tableName },
          })
        ).data,
      ...once,
    })),
  });
}

/** Reads `GET /api/visualBuilder/externalTables`. */
export function useExternalTables(): UseQueryResult<
  readonly ExternalTableView[]
> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key, 'tables'],
    queryFn: async () =>
      (
        await api.request<{ data: ExternalTableView[] }>({
          path: `${base}/externalTables`,
        })
      ).data,
    ...once,
  });
}

/** Reads `GET /api/visualBuilder/externalTables/{table}`, with whether its schema still matches. */
export function useExternalTable(
  name: string,
): UseQueryResult<ExternalTableCheck> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key, 'tables', name],
    queryFn: async () =>
      (
        await api.request<{ data: ExternalTableCheck }>({
          path: `${base}/externalTables/${encodeURIComponent(name)}`,
        })
      ).data,
    ...once,
  });
}

/** Adds tables of one connection: `POST /api/visualBuilder/externalTables`. */
export function useRegisterExternalTables(): UseMutationResult<
  readonly ExternalTableView[],
  Error,
  {
    readonly connection: string;
    readonly tables: readonly ExternalTableChoice[];
  }
> {
  const api = useApiClient();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (json) =>
      (
        await api.request<{ data: ExternalTableView[] }>({
          path: `${base}/externalTables`,
          method: 'POST',
          json,
        })
      ).data,
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
}

export type ExternalTableAction =
  | {
      readonly type: 'update';
      readonly table: string;
      readonly patch: ExternalTablePatch;
    }
  | { readonly type: 'refresh'; readonly table: string }
  | {
      readonly type: 'remove';
      readonly table: string;
      readonly confirm: string;
    };

/** Changes, refreshes or removes an external table, refreshing what the pages show once it succeeds. */
export function useExternalTableAction(): UseMutationResult<
  unknown,
  Error,
  ExternalTableAction
> {
  const api = useApiClient();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (action) => {
      const path = `${base}/externalTables/${encodeURIComponent(action.table)}`;
      switch (action.type) {
        case 'update':
          return (
            await api.request<{ data: unknown }>({
              path,
              method: 'PATCH',
              json: action.patch,
            })
          ).data;
        case 'refresh':
          return (
            await api.request<{ data: unknown }>({
              path: `${path}/refresh`,
              method: 'POST',
            })
          ).data;
        case 'remove':
          await api.request<unknown>({
            path,
            method: 'DELETE',
            query: { confirm: action.confirm },
          });
          return undefined;
      }
    },
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
}

/** Reads `GET /api/visualBuilder/externalData`: the external tables the signed-in person may read. */
export function useExternalDataTables(): UseQueryResult<
  readonly ExternalDataTable[]
> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key, 'data'],
    queryFn: async () =>
      (
        await api.request<{ data: ExternalDataTable[] }>({
          path: `${base}/externalData`,
        })
      ).data,
    ...once,
  });
}

/** Reads `GET /api/visualBuilder/externalData/{table}`. */
export function useExternalDataTable(
  name: string,
): UseQueryResult<ExternalDataTable> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key, 'data', name],
    queryFn: async () =>
      (
        await api.request<{ data: ExternalDataTable }>({
          path: `${base}/externalData/${encodeURIComponent(name)}`,
        })
      ).data,
    ...once,
  });
}

export interface ExternalRecordsQuery {
  readonly cursor?: string;
  readonly sort?: {
    readonly field: string;
    readonly direction: 'asc' | 'desc';
  };
  readonly conditions?: readonly ExternalCondition[];
  readonly pageSize?: number;
}

export interface ExternalRecordsPage {
  readonly records: readonly ExternalRecord[];
  readonly nextCursor?: string;
  readonly labels: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

/** Reads one page of `GET /api/visualBuilder/externalData/{table}/records`. */
export function useExternalRecords(
  name: string,
  query: ExternalRecordsQuery,
  enabled = true,
): UseQueryResult<ExternalRecordsPage> {
  const api = useApiClient();
  const conditions = query.conditions?.length ? query.conditions : undefined;
  return useQuery({
    queryKey: [
      ...key,
      'records',
      name,
      query.cursor ?? null,
      query.sort ?? null,
      conditions ?? null,
      query.pageSize ?? null,
    ],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const answer = await api.request<{
        data: ExternalRecord[];
        meta: {
          nextCursor?: string;
          labels: Record<string, Record<string, string>>;
        };
      }>({
        path: `${base}/externalData/${encodeURIComponent(name)}/records`,
        query: {
          ...(query.pageSize ? { pageSize: String(query.pageSize) } : {}),
          ...(query.cursor ? { cursor: query.cursor } : {}),
          ...(query.sort
            ? {
                sort: `${query.sort.direction === 'desc' ? '-' : ''}${query.sort.field}`,
              }
            : {}),
          ...(conditions ? { filter: JSON.stringify(conditions) } : {}),
        },
      });
      return {
        records: answer.data,
        ...(answer.meta.nextCursor
          ? { nextCursor: answer.meta.nextCursor }
          : {}),
        labels: answer.meta.labels,
      };
    },
    ...once,
  });
}

/** A write to one record of an external table, always sent as confirmed: the person confirmed it in the dialog first. */
export type ExternalRecordWriteAction =
  | {
      readonly kind: 'create';
      readonly values: Readonly<Record<string, ExternalValue>>;
    }
  | {
      readonly kind: 'update';
      readonly key: string;
      readonly values: Readonly<Record<string, ExternalValue>>;
      /** The version of the record the person saw, so a change made since is not overwritten. */
      readonly version?: string;
    }
  | {
      readonly kind: 'delete';
      readonly key: string;
      readonly version?: string;
    };

/**
 * Writes `POST`, `PATCH` or `DELETE /api/visualBuilder/externalData/{table}/records[/{key}]`. Call it only once the
 * person confirmed the write in the critical action dialog: the request says so to the server.
 */
export function useExternalRecordWrite(
  name: string,
): UseMutationResult<
  ExternalRecord | undefined,
  Error,
  ExternalRecordWriteAction
> {
  const api = useApiClient();
  const client = useQueryClient();
  const records = `${base}/externalData/${encodeURIComponent(name)}/records`;
  return useMutation({
    mutationFn: async (action) => {
      switch (action.kind) {
        case 'create':
          return (
            await api.request<{ data: ExternalRecord }>({
              path: records,
              method: 'POST',
              json: { values: action.values, confirmed: true },
            })
          ).data;
        case 'update':
          return (
            await api.request<{ data: ExternalRecord }>({
              path: `${records}/${encodeURIComponent(action.key)}`,
              method: 'PATCH',
              json: {
                values: action.values,
                ...(action.version ? { version: action.version } : {}),
                confirmed: true,
              },
            })
          ).data;
        case 'delete':
          await api.request<unknown>({
            path: `${records}/${encodeURIComponent(action.key)}`,
            method: 'DELETE',
            query: {
              confirmed: 'true',
              ...(action.version ? { version: action.version } : {}),
            },
          });
          return undefined;
      }
    },
    onSuccess: () =>
      client.invalidateQueries({ queryKey: [...key, 'records', name] }),
    // A record that changed since it was read is shown again as it is now.
    onError: (error) =>
      error instanceof ApiClientError &&
      error.reason === 'EXTERNAL_RECORD_CHANGED'
        ? client.invalidateQueries({ queryKey: [...key, 'records', name] })
        : undefined,
  });
}

export interface ExternalChangesPage {
  readonly changes: readonly ExternalChangeView[];
  readonly next?: number;
}

/** Reads one page of `GET /api/visualBuilder/externalTables/{table}/changes`, newest first. */
export function useExternalChanges(
  name: string,
  before?: number,
): UseQueryResult<ExternalChangesPage> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key, 'changes', name, before ?? null],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const answer = await api.request<{
        data: ExternalChangeView[];
        meta: { next?: number };
      }>({
        path: `${base}/externalTables/${encodeURIComponent(name)}/changes`,
        query: before === undefined ? {} : { before: String(before) },
      });
      return {
        changes: answer.data,
        ...(answer.meta.next !== undefined ? { next: answer.meta.next } : {}),
      };
    },
    ...once,
  });
}

/** The connections of `GET /api/visualBuilder/externalSources`, with whether new ones may be registered on screen. */
export interface ExternalSourcesList {
  readonly sources: readonly ExternalSourceView[];
  readonly state: ExternalSourcesState;
}

/** Reads `GET /api/visualBuilder/externalSources`. */
export function useExternalSources(): UseQueryResult<ExternalSourcesList> {
  const api = useApiClient();
  return useQuery({
    queryKey: [...key, 'sources'],
    queryFn: async () => {
      const answer = await api.request<{
        data: ExternalSourceView[];
        meta: ExternalSourcesState & { total: number };
      }>({ path: `${base}/externalSources` });
      const { total: _total, ...state } = answer.meta;
      return { sources: answer.data, state };
    },
    ...once,
  });
}

/** Tests a connection without saving it: `POST /api/visualBuilder/externalSources/test`. */
export function useTestExternalSource(): UseMutationResult<
  void,
  Error,
  ExternalSourceInput
> {
  const api = useApiClient();
  return useMutation({
    mutationFn: async (json) => {
      await api.request<unknown>({
        path: `${base}/externalSources/test`,
        method: 'POST',
        json,
      });
    },
  });
}

export type ExternalSourceAction =
  | { readonly type: 'create'; readonly input: ExternalSourceInput }
  | {
      readonly type: 'update';
      readonly name: string;
      readonly patch: Omit<ExternalSourceInput, 'name'>;
    }
  | { readonly type: 'remove'; readonly name: string };

/** Registers, changes or removes a connection registered on screen, refreshing the connections once it succeeds. */
export function useExternalSourceAction(): UseMutationResult<
  ExternalSourceView | undefined,
  Error,
  ExternalSourceAction
> {
  const api = useApiClient();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (action) => {
      switch (action.type) {
        case 'create':
          return (
            await api.request<{ data: ExternalSourceView }>({
              path: `${base}/externalSources`,
              method: 'POST',
              json: action.input,
            })
          ).data;
        case 'update':
          return (
            await api.request<{ data: ExternalSourceView }>({
              path: `${base}/externalSources/${encodeURIComponent(action.name)}`,
              method: 'PATCH',
              json: action.patch,
            })
          ).data;
        case 'remove':
          await api.request<unknown>({
            path: `${base}/externalSources/${encodeURIComponent(action.name)}`,
            method: 'DELETE',
            query: { confirm: action.name },
          });
          return undefined;
      }
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: [...key, 'sources'] }),
        client.invalidateQueries({ queryKey: [...key, 'connections'] }),
      ]),
  });
}
