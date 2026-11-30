import { useApiClient } from '@nocobase/app-client';
import {
  useMutation,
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
  ChangePreview,
  FieldInput,
  TableChange,
  TableSummary,
  TableView,
  TitlesPatch,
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
export function useTable(name: string): UseQueryResult<TableView> {
  const api = useApiClient();
  return useQuery({
    queryKey: ['visualBuilder', 'tables', name],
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
      readonly patch: TitlesPatch & { readonly choices?: readonly string[] };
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
