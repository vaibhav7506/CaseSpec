import { useState, type KeyboardEvent } from 'react';
import RedoIcon from '@mui/icons-material/Redo';
import UndoIcon from '@mui/icons-material/Undo';
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  appendQuickField,
  parseJsonObject,
  safeFormatJson,
  type QuickFieldType,
} from '../utils/schemaHelpers';

interface SchemaEditorProps {
  schemaText: string;
  uiSchemaText: string;
  schemaError: string | null;
  uiSchemaError: string | null;
  canUndo: boolean;
  canRedo: boolean;
  onChangeSnapshot: (next: { schemaText: string; uiSchemaText: string }) => void;
  onUndo: () => void;
  onRedo: () => void;
}

const QUICK_FIELDS: readonly { type: QuickFieldType; label: string }[] = [
  { type: 'text', label: '+ Text' },
  { type: 'number', label: '+ Number' },
  { type: 'select', label: '+ Dropdown' },
  { type: 'checkbox', label: '+ Checkbox' },
];

export function SchemaEditor({
  schemaText,
  uiSchemaText,
  schemaError,
  uiSchemaError,
  canUndo,
  canRedo,
  onChangeSnapshot,
  onUndo,
  onRedo,
}: SchemaEditorProps) {
  const [activeTab, setActiveTab] = useState<'schema' | 'uiSchema'>('schema');

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const isMod = event.ctrlKey || event.metaKey;
    if (!isMod || event.key.toLowerCase() !== 'z') return;
    event.preventDefault();
    if (event.shiftKey) {
      if (canRedo) onRedo();
    } else if (canUndo) {
      onUndo();
    }
  };

  const handleAddField = (fieldType: QuickFieldType) => {
    const parsed = parseJsonObject(schemaText);
    if (!parsed.ok) return;
    const { schema } = appendQuickField(parsed.value, fieldType);
    onChangeSnapshot({
      schemaText: safeFormatJson(schema),
      uiSchemaText,
    });
    setActiveTab('schema');
  };

  const currentError = activeTab === 'schema' ? schemaError : uiSchemaError;

  return (
    <Paper
      variant="outlined"
      sx={{ p: 2, bgcolor: 'background.paper' }}
      onKeyDown={handleKeyDown}
    >
      <Stack spacing={1.5}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
        >
          <Tabs
            value={activeTab}
            onChange={(_event, val: 'schema' | 'uiSchema') => setActiveTab(val)}
            aria-label="Schema editor tabs"
          >
            <Tab value="schema" label="JSON Schema" />
            <Tab value="uiSchema" label="uiSchema" />
          </Tabs>

          <Stack direction="row" spacing={0.75}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<UndoIcon fontSize="small" />}
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Undo schema edit"
            >
              Undo
            </Button>
            <Button
              size="small"
              variant="outlined"
              startIcon={<RedoIcon fontSize="small" />}
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Redo schema edit"
            >
              Redo
            </Button>
          </Stack>
        </Stack>

        <Stack
          direction="row"
          spacing={0.75}
          alignItems="center"
          flexWrap="wrap"
          useFlexGap
        >
          <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
            Quick add field:
          </Typography>
          {QUICK_FIELDS.map((field) => (
            <Button
              key={field.type}
              size="small"
              variant="outlined"
              disabled={Boolean(schemaError)}
              onClick={() => handleAddField(field.type)}
            >
              {field.label}
            </Button>
          ))}
        </Stack>

        {currentError && (
          <Alert severity="error" variant="outlined" role="alert">
            Invalid {activeTab === 'schema' ? 'JSON Schema' : 'uiSchema'}: {currentError}
          </Alert>
        )}

        <Box>
          <TextField
            label={activeTab === 'schema' ? 'JSON Schema definition' : 'uiSchema definition'}
            value={activeTab === 'schema' ? schemaText : uiSchemaText}
            onChange={(event) => {
              const nextVal = event.target.value;
              if (activeTab === 'schema') {
                onChangeSnapshot({ schemaText: nextVal, uiSchemaText });
              } else {
                onChangeSnapshot({ schemaText, uiSchemaText: nextVal });
              }
            }}
            multiline
            minRows={16}
            maxRows={28}
            fullWidth
            spellCheck={false}
            slotProps={{
              input: {
                sx: {
                  fontFamily: 'var(--cs-font-mono)',
                  fontSize: 'var(--cs-text-xs)',
                  lineHeight: 1.5,
                },
              },
            }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
            Shortcuts: Ctrl+Z to undo, Ctrl+Shift+Z to redo. History is bounded in Redux Toolkit.
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
}
