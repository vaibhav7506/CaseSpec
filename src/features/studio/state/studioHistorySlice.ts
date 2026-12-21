import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export const MAX_STUDIO_HISTORY = 30;

export interface EditorSnapshot {
  schemaText: string;
  uiSchemaText: string;
}

export interface StudioHistoryState {
  /** Stores ONLY unsaved editor undo/redo snapshots — never fetched server arrays. */
  past: EditorSnapshot[];
  present: EditorSnapshot | null;
  future: EditorSnapshot[];
  isDirty: boolean;
}

const initialState: StudioHistoryState = {
  past: [],
  present: null,
  future: [],
  isDirty: false,
};

export const studioHistorySlice = createSlice({
  name: 'studioHistory',
  initialState,
  reducers: {
    initializeEditor(state, action: PayloadAction<EditorSnapshot>) {
      state.past = [];
      state.present = action.payload;
      state.future = [];
      state.isDirty = false;
    },
    pushEditorSnapshot(state, action: PayloadAction<EditorSnapshot>) {
      if (state.present) {
        if (
          state.present.schemaText === action.payload.schemaText &&
          state.present.uiSchemaText === action.payload.uiSchemaText
        ) {
          return;
        }
        const nextPast = [...state.past, state.present];
        if (nextPast.length > MAX_STUDIO_HISTORY) {
          nextPast.splice(0, nextPast.length - MAX_STUDIO_HISTORY);
        }
        state.past = nextPast;
      }
      state.present = action.payload;
      state.future = [];
      state.isDirty = true;
    },
    undoEditor(state) {
      if (state.past.length === 0 || !state.present) return;
      const previous = state.past[state.past.length - 1];
      if (!previous) return;
      state.past = state.past.slice(0, -1);
      state.future = [state.present, ...state.future].slice(0, MAX_STUDIO_HISTORY);
      state.present = previous;
      state.isDirty = true;
    },
    redoEditor(state) {
      if (state.future.length === 0 || !state.present) return;
      const next = state.future[0];
      if (!next) return;
      state.future = state.future.slice(1);
      const nextPast = [...state.past, state.present];
      if (nextPast.length > MAX_STUDIO_HISTORY) {
        nextPast.splice(0, nextPast.length - MAX_STUDIO_HISTORY);
      }
      state.past = nextPast;
      state.present = next;
      state.isDirty = true;
    },
    markEditorClean(state) {
      state.isDirty = false;
    },
  },
});

export const {
  initializeEditor,
  pushEditorSnapshot,
  undoEditor,
  redoEditor,
  markEditorClean,
} = studioHistorySlice.actions;

export const studioHistoryReducer = studioHistorySlice.reducer;
