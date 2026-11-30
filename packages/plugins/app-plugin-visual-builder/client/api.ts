import { useApiClient } from '@nocobase/app-client';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import {
  VISUAL_BUILDER_NAMESPACE,
  type VisualBuilderMe,
} from '../shared/access.js';

/** Reads `GET /api/visualBuilder/me`: what the signed-in person may do in the builder beyond opening it. */
export function useVisualBuilderMe(): UseQueryResult<VisualBuilderMe> {
  const api = useApiClient();
  return useQuery({
    queryKey: ['visualBuilder', 'me'],
    queryFn: async () =>
      (
        await api.request<{ data: VisualBuilderMe }>({
          path: `${VISUAL_BUILDER_NAMESPACE}/me`,
        })
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
