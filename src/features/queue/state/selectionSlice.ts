import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface SelectionState {
  /** Stores case IDs only — never fetched CaseRecord arrays. */
  selectedIds: string[];
}

const initialState: SelectionState = {
  selectedIds: [],
};

export const selectionSlice = createSlice({
  name: 'queueSelection',
  initialState,
  reducers: {
    toggleCaseSelection(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (state.selectedIds.includes(id)) {
        state.selectedIds = state.selectedIds.filter((item) => item !== id);
      } else {
        state.selectedIds.push(id);
      }
    },
    selectPageCases(state, action: PayloadAction<string[]>) {
      const merged = new Set([...state.selectedIds, ...action.payload]);
      state.selectedIds = Array.from(merged);
    },
    deselectPageCases(state, action: PayloadAction<string[]>) {
      const toRemove = new Set(action.payload);
      state.selectedIds = state.selectedIds.filter((id) => !toRemove.has(id));
    },
    setSelectedIds(state, action: PayloadAction<string[]>) {
      state.selectedIds = Array.from(new Set(action.payload));
    },
    clearSelection(state) {
      state.selectedIds = [];
    },
  },
});

export const {
  toggleCaseSelection,
  selectPageCases,
  deselectPageCases,
  setSelectedIds,
  clearSelection,
} = selectionSlice.actions;

export const selectionReducer = selectionSlice.reducer;
