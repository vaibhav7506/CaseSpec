import {
  clearSelection,
  deselectPageCases,
  selectPageCases,
  selectionReducer,
  toggleCaseSelection,
} from '@features/queue';
import {
  MAX_TOASTS,
  clearToasts,
  dismissToast,
  enqueueToast,
  toastReducer,
} from '@shared/state/toastSlice';
import {
  DEFAULT_UI_STATE,
  parseStoredUiPrefs,
  toggleDensity,
  toggleHighContrast,
  toggleThemeMode,
  uiReducer,
} from '@shared/state/uiSlice';

describe('Phase 3 RTK UI slices', () => {
  describe('uiSlice', () => {
    it('toggles theme mode, density, and high contrast independently', () => {
      let state = uiReducer(undefined, { type: '@@INIT' });
      expect(state).toEqual(DEFAULT_UI_STATE);

      state = uiReducer(state, toggleThemeMode());
      expect(state.themeMode).toBe('dark');

      state = uiReducer(state, toggleDensity());
      expect(state.density).toBe('comfortable');

      state = uiReducer(state, toggleHighContrast());
      expect(state.highContrast).toBe(true);
    });

    it('falls back safely when stored UI preferences are corrupt or invalid', () => {
      expect(parseStoredUiPrefs(null)).toEqual(DEFAULT_UI_STATE);
      expect(parseStoredUiPrefs('{bad-json')).toEqual(DEFAULT_UI_STATE);
      expect(
        parseStoredUiPrefs(JSON.stringify({ themeMode: 'neon', density: 'huge', highContrast: 'yes' })),
      ).toEqual(DEFAULT_UI_STATE);

      expect(
        parseStoredUiPrefs(
          JSON.stringify({ themeMode: 'dark', density: 'comfortable', highContrast: true }),
        ),
      ).toEqual({
        themeMode: 'dark',
        density: 'comfortable',
        highContrast: true,
      });
    });
  });

  describe('toastSlice', () => {
    it('enforces a bounded queue and supports dismiss and clear', () => {
      let state = toastReducer(undefined, { type: '@@INIT' });

      for (let i = 1; i <= MAX_TOASTS + 2; i += 1) {
        state = toastReducer(
          state,
          enqueueToast({ id: `t-${i}`, severity: 'info', title: `Notice ${i}` }),
        );
      }

      expect(state.items).toHaveLength(MAX_TOASTS);
      expect(state.items.map((item) => item.id)).toEqual(['t-3', 't-4', 't-5', 't-6', 't-7']);

      state = toastReducer(state, dismissToast('t-5'));
      expect(state.items.map((item) => item.id)).toEqual(['t-3', 't-4', 't-6', 't-7']);

      state = toastReducer(state, clearToasts());
      expect(state.items).toEqual([]);
    });

    it('keeps error and action toasts pinned until dismissed by default', () => {
      let state = toastReducer(undefined, { type: '@@INIT' });
      state = toastReducer(
        state,
        enqueueToast({ id: 'err-1', severity: 'error', title: 'Save failed' }),
      );
      expect(state.items[0]?.autoHideMs).toBeNull();

      state = toastReducer(
        state,
        enqueueToast({ id: 'ok-1', severity: 'success', title: 'Saved' }),
      );
      expect(state.items[1]?.autoHideMs).toBe(4500);
    });
  });

  describe('selectionSlice', () => {
    it('toggles single IDs, selects/deselects pages without duplicates, and clears', () => {
      let state = selectionReducer(undefined, { type: '@@INIT' });

      state = selectionReducer(state, toggleCaseSelection('CLM-2026-004121'));
      expect(state.selectedIds).toEqual(['CLM-2026-004121']);

      state = selectionReducer(
        state,
        selectPageCases(['CLM-2026-004121', 'CLM-2026-004122', 'ITH-2026-004101']),
      );
      expect(state.selectedIds).toEqual(['CLM-2026-004121', 'CLM-2026-004122', 'ITH-2026-004101']);

      state = selectionReducer(state, deselectPageCases(['CLM-2026-004121', 'ITH-2026-004101']));
      expect(state.selectedIds).toEqual(['CLM-2026-004122']);

      state = selectionReducer(state, clearSelection());
      expect(state.selectedIds).toEqual([]);
    });
  });
});
