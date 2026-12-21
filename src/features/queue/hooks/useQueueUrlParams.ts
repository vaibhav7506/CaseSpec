import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import {
  DEFAULT_QUEUE_QUERY,
  parseQueueSearchParams,
  serializeQueueSearchParams,
  type NormalizedQueueQuery,
} from '../utils/queueUrlParams';

export function useQueueUrlParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const query = useMemo(() => parseQueueSearchParams(searchParams), [searchParams]);

  const updateQuery = useCallback(
    (patch: Partial<NormalizedQueueQuery>, options?: { replace?: boolean }) => {
      const next: NormalizedQueueQuery = {
        ...query,
        ...patch,
      };
      setSearchParams(serializeQueueSearchParams(next), { replace: options?.replace ?? false });
    },
    [query, setSearchParams],
  );

  const resetFilters = useCallback(() => {
    setSearchParams(
      serializeQueueSearchParams({
        ...DEFAULT_QUEUE_QUERY,
        pageSize: query.pageSize,
        sortBy: query.sortBy,
        sortDir: query.sortDir,
      }),
    );
  }, [query.pageSize, query.sortBy, query.sortDir, setSearchParams]);

  return {
    query,
    updateQuery,
    resetFilters,
  };
}
