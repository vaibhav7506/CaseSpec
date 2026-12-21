import { useRef, type KeyboardEvent } from 'react';
import {
  Box,
  Checkbox,
  Chip,
  LinearProgress,
  Paper,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Typography,
} from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import { Link as RouterLink, useNavigate } from 'react-router';
import { useAppDispatch, useAppSelector } from '@shared/state/hooks';
import { fetchCaseById } from '@shared/api/hooks';
import { queryKeys } from '@shared/api/queryKeys';
import {
  assertUnreachable,
  type CaseRecord,
  type CaseSortField,
  type CaseStatus,
  type SortDirection,
} from '@shared/domain/types';
import { getCaseStatusLabel } from '@shared/utils/caseFilters';
import { evaluateCaseSla, isTerminalCaseStatus } from '@shared/utils/sla';
import {
  deselectPageCases,
  selectPageCases,
  toggleCaseSelection,
} from '../state/selectionSlice';
import { SlaHealthBar } from './SlaHealthBar';

interface QueueTableProps {
  rows: readonly CaseRecord[];
  templateNameByKey: ReadonlyMap<string, string>;
  isInitialLoading: boolean;
  isFetching: boolean;
  sortBy: CaseSortField;
  sortDir: SortDirection;
  onSortChange: (field: CaseSortField) => void;
}

function getStatusChipSx(status: CaseStatus) {
  switch (status) {
    case 'approved':
      return {
        color: 'var(--cs-status-approved-fg)',
        bgcolor: 'var(--cs-status-approved-bg)',
        borderColor: 'var(--cs-status-approved-border)',
      };
    case 'rejected':
      return {
        color: 'var(--cs-status-rejected-fg)',
        bgcolor: 'var(--cs-status-rejected-bg)',
        borderColor: 'var(--cs-status-rejected-border)',
      };
    case 'info-requested':
      return {
        color: 'var(--cs-status-info-requested-fg)',
        bgcolor: 'var(--cs-status-info-requested-bg)',
        borderColor: 'var(--cs-status-info-requested-border)',
      };
    case 'in-review':
      return {
        color: 'var(--cs-accent)',
        bgcolor: 'var(--cs-accent-subtle)',
        borderColor: 'var(--cs-accent-border)',
      };
    case 'open':
      return {
        color: 'var(--cs-text-secondary)',
        bgcolor: 'var(--cs-surface-subtle)',
        borderColor: 'var(--cs-border)',
      };
    default:
      return assertUnreachable(status);
  }
}

function formatAmount(amountUsd: number | null): string {
  if (amountUsd === null) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amountUsd);
}

export function QueueTable({
  rows,
  templateNameByKey,
  isInitialLoading,
  isFetching,
  sortBy,
  sortDir,
  onSortChange,
}: QueueTableProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const selectedIds = useAppSelector((state) => state.queueSelection.selectedIds);
  const rowRefs = useRef<(HTMLTableRowElement | null)[]>([]);

  const selectedSet = new Set(selectedIds);
  const pageIds = rows.map((row) => row.id);
  const selectedOnPageCount = pageIds.filter((id) => selectedSet.has(id)).length;
  const allOnPageSelected = pageIds.length > 0 && selectedOnPageCount === pageIds.length;
  const someOnPageSelected = selectedOnPageCount > 0 && !allOnPageSelected;

  const handleToggleAllOnPage = () => {
    if (allOnPageSelected) {
      dispatch(deselectPageCases(pageIds));
    } else {
      dispatch(selectPageCases(pageIds));
    }
  };

  const prefetchCase = (caseId: string) => {
    void queryClient.prefetchQuery({
      queryKey: queryKeys.cases.detail(caseId),
      queryFn: ({ signal }) => fetchCaseById(caseId, signal),
      staleTime: 30_000,
    });
  };

  const handleRowKeyDown = (
    event: KeyboardEvent<HTMLTableRowElement>,
    row: CaseRecord,
    index: number,
  ) => {
    const target = event.target as HTMLElement;
    const isInteractiveChild =
      target.tagName === 'INPUT' || target.tagName === 'BUTTON' || target.tagName === 'A';

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      rowRefs.current[Math.min(rows.length - 1, index + 1)]?.focus();
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      rowRefs.current[Math.max(0, index - 1)]?.focus();
      return;
    }

    if (isInteractiveChild) return;

    if (event.key === 'Enter') {
      event.preventDefault();
      void navigate(`/cases/${row.id}`);
    } else if (event.key === ' ') {
      event.preventDefault();
      dispatch(toggleCaseSelection(row.id));
    }
  };

  return (
    <Paper variant="outlined" sx={{ bgcolor: 'background.paper', overflow: 'hidden' }}>
      <Box sx={{ height: 2 }}>
        {isFetching && !isInitialLoading ? (
          <LinearProgress
            aria-label="Refreshing queue"
            sx={{
              height: 2,
              bgcolor: 'var(--cs-surface-hover)',
              '& .MuiLinearProgress-bar': { bgcolor: 'var(--cs-accent)' },
            }}
          />
        ) : null}
      </Box>

      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table aria-label="Case triage queue">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox" sx={{ width: 42 }}>
                <Checkbox
                  size="small"
                  checked={allOnPageSelected}
                  indeterminate={someOnPageSelected}
                  disabled={rows.length === 0 || isInitialLoading}
                  onChange={handleToggleAllOnPage}
                  inputProps={{ 'aria-label': 'Select all cases on this page' }}
                />
              </TableCell>
              <TableCell sortDirection={sortBy === 'caseId' ? sortDir : false}>
                <TableSortLabel
                  active={sortBy === 'caseId'}
                  direction={sortBy === 'caseId' ? sortDir : 'asc'}
                  onClick={() => onSortChange('caseId')}
                >
                  Case ID
                </TableSortLabel>
              </TableCell>
              <TableCell>Request</TableCell>
              <TableCell sortDirection={sortBy === 'applicantName' ? sortDir : false}>
                <TableSortLabel
                  active={sortBy === 'applicantName'}
                  direction={sortBy === 'applicantName' ? sortDir : 'asc'}
                  onClick={() => onSortChange('applicantName')}
                >
                  Applicant
                </TableSortLabel>
              </TableCell>
              <TableCell sortDirection={sortBy === 'status' ? sortDir : false}>
                <TableSortLabel
                  active={sortBy === 'status'}
                  direction={sortBy === 'status' ? sortDir : 'asc'}
                  onClick={() => onSortChange('status')}
                >
                  Status
                </TableSortLabel>
              </TableCell>
              <TableCell>Assignee</TableCell>
              <TableCell align="right">Amount</TableCell>
              <TableCell sortDirection={sortBy === 'slaDueAt' ? sortDir : false}>
                <TableSortLabel
                  active={sortBy === 'slaDueAt'}
                  direction={sortBy === 'slaDueAt' ? sortDir : 'asc'}
                  onClick={() => onSortChange('slaDueAt')}
                >
                  SLA
                </TableSortLabel>
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {isInitialLoading &&
              Array.from({ length: 8 }).map((_, idx) => (
                <TableRow key={`skeleton-${idx}`}>
                  <TableCell padding="checkbox">
                    <Skeleton variant="rectangular" width={16} height={16} />
                  </TableCell>
                  <TableCell>
                    <Skeleton variant="text" width={110} />
                  </TableCell>
                  <TableCell>
                    <Skeleton variant="text" width="75%" />
                  </TableCell>
                  <TableCell>
                    <Skeleton variant="text" width={100} />
                  </TableCell>
                  <TableCell>
                    <Skeleton variant="rectangular" width={72} height={22} />
                  </TableCell>
                  <TableCell>
                    <Skeleton variant="text" width={90} />
                  </TableCell>
                  <TableCell align="right">
                    <Skeleton variant="text" width={54} sx={{ ml: 'auto' }} />
                  </TableCell>
                  <TableCell>
                    <Skeleton variant="text" width={112} />
                  </TableCell>
                </TableRow>
              ))}

            {!isInitialLoading &&
              rows.map((row, index) => {
                const isSelected = selectedSet.has(row.id);
                const slaEval = evaluateCaseSla({
                  slaDueAt: row.slaDueAt,
                  slaHours: row.slaHours,
                  status: row.status,
                });
                const isClosed = isTerminalCaseStatus(row.status);
                const tplName = templateNameByKey.get(row.templateKey) ?? row.templateKey;

                return (
                  <TableRow
                    key={row.id}
                    ref={(el) => {
                      rowRefs.current[index] = el;
                    }}
                    tabIndex={0}
                    hover
                    selected={isSelected}
                    onMouseEnter={() => prefetchCase(row.id)}
                    onFocus={() => prefetchCase(row.id)}
                    onKeyDown={(event) => handleRowKeyDown(event, row, index)}
                    sx={{
                      cursor: 'pointer',
                      outline: 'none',
                      '&:focus-visible': {
                        outline: '2px solid var(--cs-focus-ring)',
                        outlineOffset: '-2px',
                      },
                      '&.Mui-selected': {
                        bgcolor: 'var(--cs-accent-subtle)',
                      },
                      '&.Mui-selected:hover': {
                        bgcolor: 'var(--cs-accent-subtle)',
                      },
                    }}
                  >
                    <TableCell padding="checkbox">
                      <Checkbox
                        size="small"
                        checked={isSelected}
                        onChange={() => dispatch(toggleCaseSelection(row.id))}
                        inputProps={{ 'aria-label': `Select case ${row.id}` }}
                      />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography
                        component={RouterLink}
                        to={`/cases/${row.id}`}
                        sx={{
                          fontFamily: 'var(--cs-font-mono)',
                          fontSize: 'var(--cs-text-xs)',
                          fontWeight: 600,
                          fontVariantNumeric: 'tabular-nums',
                          color: 'primary.main',
                          textDecoration: 'none',
                          '&:hover': { textDecoration: 'underline' },
                        }}
                      >
                        {row.id}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ minWidth: 220, maxWidth: 360 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 500,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {row.title}
                      </Typography>
                      <Typography
                        component="span"
                        sx={{
                          fontSize: '0.6875rem',
                          color: 'text.secondary',
                          display: 'block',
                        }}
                      >
                        {tplName} · <span className="cs-mono">{row.versionId.split('@')[1] ?? 'v1'}</span>
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="body2">{row.applicantName}</Typography>
                      <Typography
                        component="span"
                        sx={{ fontSize: '0.6875rem', color: 'text.secondary', display: 'block' }}
                      >
                        {row.department}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Chip
                        label={getCaseStatusLabel(row.status)}
                        sx={getStatusChipSx(row.status)}
                      />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', color: row.assignee ? 'text.primary' : 'text.secondary' }}>
                      {row.assignee ?? 'Unassigned'}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontFamily: 'var(--cs-font-mono)',
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatAmount(row.amountUsd)}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <SlaHealthBar
                        status={slaEval.health}
                        ratio={slaEval.remainingRatio}
                        label={slaEval.label}
                        closed={isClosed}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
