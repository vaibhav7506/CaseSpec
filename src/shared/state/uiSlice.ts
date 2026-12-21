import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { z } from 'zod';

export const UI_PREFS_STORAGE_KEY = 'casespec.ui.v1';

export const uiPrefsSchema = z.object({
  themeMode: z.enum(['light', 'dark']),
  density: z.enum(['compact', 'comfortable']),
  highContrast: z.boolean(),
});

export type UiState = z.infer<typeof uiPrefsSchema>;

export const DEFAULT_UI_STATE: UiState = {
  themeMode: 'light',
  density: 'compact',
  highContrast: false,
};

export function parseStoredUiPrefs(raw: string | null): UiState {
  if (!raw) return DEFAULT_UI_STATE;
  try {
    const parsedJson: unknown = JSON.parse(raw);
    const validated = uiPrefsSchema.safeParse(parsedJson);
    return validated.success ? validated.data : DEFAULT_UI_STATE;
  } catch {
    return DEFAULT_UI_STATE;
  }
}

export function loadUiPrefsFromStorage(): UiState {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return DEFAULT_UI_STATE;
    }
    return parseStoredUiPrefs(window.localStorage.getItem(UI_PREFS_STORAGE_KEY));
  } catch {
    return DEFAULT_UI_STATE;
  }
}

export function persistUiPrefsToStorage(state: UiState): void {
  try {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return;
    }
    window.localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Non-fatal: UI preferences still apply for the active session in Redux.
  }
}

export const uiSlice = createSlice({
  name: 'ui',
  initialState: DEFAULT_UI_STATE,
  reducers: {
    setThemeMode(state, action: PayloadAction<UiState['themeMode']>) {
      state.themeMode = action.payload;
    },
    toggleThemeMode(state) {
      state.themeMode = state.themeMode === 'light' ? 'dark' : 'light';
    },
    setDensity(state, action: PayloadAction<UiState['density']>) {
      state.density = action.payload;
    },
    toggleDensity(state) {
      state.density = state.density === 'compact' ? 'comfortable' : 'compact';
    },
    setHighContrast(state, action: PayloadAction<boolean>) {
      state.highContrast = action.payload;
    },
    toggleHighContrast(state) {
      state.highContrast = !state.highContrast;
    },
    hydrateUiPrefs(_state, action: PayloadAction<UiState>) {
      return action.payload;
    },
  },
});

export const {
  setThemeMode,
  toggleThemeMode,
  setDensity,
  toggleDensity,
  setHighContrast,
  toggleHighContrast,
  hydrateUiPrefs,
} = uiSlice.actions;

export const uiReducer = uiSlice.reducer;
