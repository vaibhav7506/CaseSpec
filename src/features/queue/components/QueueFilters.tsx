import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
} from '@mui/material';
import type { CaseStatus, SlaHealth, TemplateSummary } from '@shared/domain/types';
import { hasActiveQueueFilters, type NormalizedQueueQuery } from '../utils/queueUrlParams';
import { QUEUE_REVIEWERS } from '../utils/reviewers';

interface QueueFiltersProps {
  query: NormalizedQueueQuery;
  templates: readonly TemplateSummary[];
  onChange: (patch: Partial<NormalizedQueueQuery>, options?: { replace?: boolean }) => void;
  onReset: () => void;
}

export function QueueFilters({ query, templates, onChange, onReset }: QueueFiltersProps) {
  const [searchDraft, setSearchDraft] = useState(query.search);

  // Sync draft when browser back/forward or "Clear filters" updates the URL.
  useEffect(() => {
    setSearchDraft(query.search);
  }, [query.search]);

  useEffect(() => {
    if (searchDraft === query.search) return undefined;
    const timer = window.setTimeout(() => {
      onChange({ search: searchDraft, page: 1 }, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchDraft, query.search, onChange]);

  const active = hasActiveQueueFilters(query);

  return (
    <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'background.paper' }}>
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        spacing={1.25}
        alignItems={{ xs: 'stretch', lg: 'center' }}
        flexWrap="wrap"
        useFlexGap
      >
        <TextField
          label="Search cases"
          placeholder="Case ID, title, applicant, department..."
          value={searchDraft}
          onChange={(event) => setSearchDraft(event.target.value)}
          sx={{ minWidth: { xs: '100%', sm: 240 }, flex: { lg: '1 1 240px' } }}
        />

        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel id="queue-filter-status-label">Status</InputLabel>
          <Select
            labelId="queue-filter-status-label"
            label="Status"
            value={query.status}
            onChange={(event) =>
              onChange({ status: event.target.value as CaseStatus | 'all', page: 1 })
            }
          >
            <MenuItem value="all">All statuses</MenuItem>
            <MenuItem value="open">Open</MenuItem>
            <MenuItem value="in-review">In review</MenuItem>
            <MenuItem value="info-requested">Info requested</MenuItem>
            <MenuItem value="approved">Approved</MenuItem>
            <MenuItem value="rejected">Rejected</MenuItem>
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 190 }}>
          <InputLabel id="queue-filter-template-label">Template</InputLabel>
          <Select
            labelId="queue-filter-template-label"
            label="Template"
            value={query.templateKey}
            onChange={(event) =>
              onChange({ templateKey: event.target.value, page: 1 })
            }
          >
            <MenuItem value="all">All templates</MenuItem>
            {templates.map((tpl) => (
              <MenuItem key={tpl.key} value={tpl.key}>
                {tpl.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel id="queue-filter-assignee-label">Assignee</InputLabel>
          <Select
            labelId="queue-filter-assignee-label"
            label="Assignee"
            value={query.assignee}
            onChange={(event) =>
              onChange({ assignee: event.target.value, page: 1 })
            }
          >
            <MenuItem value="all">All assignees</MenuItem>
            <MenuItem value="unassigned">Unassigned</MenuItem>
            {QUEUE_REVIEWERS.map((name) => (
              <MenuItem key={name} value={name}>
                {name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 130 }}>
          <InputLabel id="queue-filter-sla-label">SLA</InputLabel>
          <Select
            labelId="queue-filter-sla-label"
            label="SLA"
            value={query.sla}
            onChange={(event) =>
              onChange({ sla: event.target.value as SlaHealth | 'all', page: 1 })
            }
          >
            <MenuItem value="all">All SLA states</MenuItem>
            <MenuItem value="healthy">On track</MenuItem>
            <MenuItem value="at-risk">At risk</MenuItem>
            <MenuItem value="breached">Breached</MenuItem>
          </Select>
        </FormControl>

        {active && (
          <Box sx={{ display: 'flex', justifyContent: { xs: 'flex-start', lg: 'flex-end' } }}>
            <Button variant="text" size="small" onClick={onReset}>
              Reset filters
            </Button>
          </Box>
        )}
      </Stack>
    </Paper>
  );
}
