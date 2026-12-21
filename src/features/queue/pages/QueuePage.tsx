import { useMemo } from 'react';
import {
  Alert,
  Box,
  Button,
  Divider,
  Paper,
  Stack,
  TablePagination,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useCases, useTemplates } from '@shared/api/hooks';
import type { CaseSortField } from '@shared/domain/types';
import { BulkActionBar } from '../components/BulkActionBar';
import { QueueFilters } from '../components/QueueFilters';
import { QueueTable } from '../components/QueueTable';
import { useQueueUrlParams } from '../hooks/useQueueUrlParams';
import { hasActiveQueueFilters, toCaseListQuery } from '../utils/queueUrlParams';

export function QueuePage() {
  const { query, updateQuery, resetFilters } = useQueueUrlParams();
  const apiQuery = useMemo(() => toCaseListQuery(query), [query]);

  const casesQuery = useCases(apiQuery);
  const templatesQuery = useTemplates();

  const templateNameByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const tpl of templatesQuery.data ?? []) {
      map.set(tpl.key, tpl.name);
    }
    return map;
  }, [templatesQuery.data]);

  const handleSortChange = (field: CaseSortField) => {
    if (query.sortBy === field) {
      updateQuery({ sortDir: query.sortDir === 'asc' ? 'desc' : 'asc', page: 1 });
    } else {
      updateQuery({ sortBy: field, sortDir: 'asc', page: 1 });
    }
  };

  const rows = casesQuery.data?.items ?? [];
  const total = casesQuery.data?.total ?? 0;
  const startItem = total === 0 ? 0 : (query.page - 1) * query.pageSize + 1;
  const endItem = Math.min(total, query.page * query.pageSize);
  const filtersActive = hasActiveQueueFilters(query);

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'flex-end' },
          gap: 1.5,
        }}
      >
        <Box>
          <Typography variant="overline" color="text.secondary">
            Operations
          </Typography>
          <Typography variant="h1" sx={{ mt: 0.25 }}>
            Case Queue
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Triage incoming requests across templates, track SLA risk, and assign reviewers.
          </Typography>
        </Box>
        <Button component={RouterLink} to="/submit" variant="contained" size="small">
          New case request
        </Button>
      </Box>

      <Divider />

      <QueueFilters
        query={query}
        templates={templatesQuery.data ?? []}
        onChange={updateQuery}
        onReset={resetFilters}
      />

      <BulkActionBar />

      <Box
        role="status"
        aria-live="polite"
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 'var(--cs-text-xs)',
          color: 'text.secondary',
          fontFamily: 'var(--cs-font-mono)',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span>
          {casesQuery.isPending
            ? 'Loading cases...'
            : total === 0
              ? 'No matching cases'
              : `Showing ${startItem}–${endItem} of ${total} cases`}
        </span>
        {casesQuery.isFetching && !casesQuery.isPending && <span>Updating...</span>}
      </Box>

      {casesQuery.isError ? (
        <Alert
          severity="error"
          variant="outlined"
          role="alert"
          action={
            <Button
              color="inherit"
              size="small"
              variant="outlined"
              onClick={() => void casesQuery.refetch()}
            >
              Retry
            </Button>
          }
        >
          Failed to load case queue: {casesQuery.error.message}
        </Alert>
      ) : !casesQuery.isPending && rows.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 3, bgcolor: 'background.paper' }}>
          <Stack spacing={1.25} alignItems="flex-start">
            <Typography variant="h3" component="h2">
              {filtersActive ? 'No cases match the current filters' : 'Queue is empty'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {filtersActive
                ? 'Try clearing or broadening your search, status, template, assignee, or SLA filter.'
                : 'Submit a new request from the intake portal to populate the triage queue.'}
            </Typography>
            {filtersActive ? (
              <Button variant="outlined" size="small" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : (
              <Button component={RouterLink} to="/submit" variant="contained" size="small">
                Browse templates
              </Button>
            )}
          </Stack>
        </Paper>
      ) : (
        <>
          <QueueTable
            rows={rows}
            templateNameByKey={templateNameByKey}
            isInitialLoading={casesQuery.isPending}
            isFetching={casesQuery.isFetching}
            sortBy={query.sortBy}
            sortDir={query.sortDir}
            onSortChange={handleSortChange}
          />

          <Paper variant="outlined" sx={{ bgcolor: 'background.paper' }}>
            <TablePagination
              component="div"
              count={total}
              page={Math.max(0, query.page - 1)}
              rowsPerPage={query.pageSize}
              rowsPerPageOptions={[10, 15, 25, 50]}
              onPageChange={(_event, nextZeroIndexedPage) => {
                updateQuery({ page: nextZeroIndexedPage + 1 });
              }}
              onRowsPerPageChange={(event) => {
                updateQuery({
                  pageSize: Number.parseInt(event.target.value, 10),
                  page: 1,
                });
              }}
              sx={{
                '& .MuiTablePagination-toolbar': { minHeight: 44, px: 1.5 },
                '& .MuiTablePagination-displayedRows, & .MuiTablePagination-selectLabel': {
                  fontSize: 'var(--cs-text-xs)',
                  fontVariantNumeric: 'tabular-nums',
                },
              }}
            />
          </Paper>
        </>
      )}
    </Stack>
  );
}
