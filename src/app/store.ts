import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { selectionReducer } from '@features/queue';
import { studioHistoryReducer } from '@features/studio';
import { toastReducer } from '@shared/state/toastSlice';
import { loadUiPrefsFromStorage, uiReducer } from '@shared/state/uiSlice';

const rootReducer = combineReducers({
  ui: uiReducer,
  toast: toastReducer,
  queueSelection: selectionReducer,
  studioHistory: studioHistoryReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function createAppStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
  });
}

export const store = createAppStore({
  ui: loadUiPrefsFromStorage(),
});

export type AppStore = typeof store;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
