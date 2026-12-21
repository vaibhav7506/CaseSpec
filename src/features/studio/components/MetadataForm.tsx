import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Paper, Stack, TextField, Typography } from '@mui/material';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import type { Template } from '@shared/domain/types';

const studioMetadataSchema = z.object({
  name: z.string().trim().min(2, 'Template name must be at least 2 characters.').max(120),
  ownerTeam: z.string().trim().min(2, 'Owner team must be at least 2 characters.').max(100),
  description: z.string().trim().min(5, 'Description must be at least 5 characters.').max(500),
});

export type StudioMetadataValues = z.infer<typeof studioMetadataSchema>;

interface MetadataFormProps {
  template: Template;
  onValuesChange?: (values: StudioMetadataValues, isValid: boolean) => void;
}

export function MetadataForm({ template, onValuesChange }: MetadataFormProps) {
  // Avoid fixed useForm<T> generics with Zod v4 + @hookform/resolvers@5.
  const {
    control,
    reset,
    watch,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(studioMetadataSchema),
    mode: 'onChange',
    defaultValues: {
      name: template.name,
      ownerTeam: template.ownerTeam,
      description: template.description,
    },
  });

  useEffect(() => {
    reset({
      name: template.name,
      ownerTeam: template.ownerTeam,
      description: template.description,
    });
  }, [reset, template.description, template.key, template.name, template.ownerTeam]);

  const watchedName = watch('name');
  const watchedOwnerTeam = watch('ownerTeam');
  const watchedDescription = watch('description');

  useEffect(() => {
    onValuesChange?.(
      {
        name: watchedName ?? '',
        ownerTeam: watchedOwnerTeam ?? '',
        description: watchedDescription ?? '',
      },
      isValid,
    );
  }, [isValid, onValuesChange, watchedDescription, watchedName, watchedOwnerTeam]);

  return (
    <Paper variant="outlined" sx={{ p: 2, bgcolor: 'background.paper' }}>
      <Stack spacing={1.5}>
        <Box>
          <Typography variant="overline" color="text.secondary">
            Template Metadata
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            Template key: <span className="cs-mono">{template.key}</span> (immutable)
          </Typography>
        </Box>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Template name"
                fullWidth
                error={Boolean(errors.name)}
                helperText={errors.name?.message}
              />
            )}
          />

          <Controller
            name="ownerTeam"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Owner team"
                fullWidth
                error={Boolean(errors.ownerTeam)}
                helperText={errors.ownerTeam?.message}
              />
            )}
          />
        </Stack>

        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <TextField
              {...field}
              label="Description"
              multiline
              minRows={2}
              fullWidth
              error={Boolean(errors.description)}
              helperText={errors.description?.message}
            />
          )}
        />
      </Stack>
    </Paper>
  );
}
