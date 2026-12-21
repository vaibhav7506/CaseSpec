import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ToastSeverity = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  severity: ToastSeverity;
  title: string;
  message?: string;
  actionLabel?: string;
  /** Auto-dismiss delay in ms; null keeps toast pinned until dismissed. */
  autoHideMs: number | null;
}

export interface EnqueueToastPayload {
  id?: string;
  severity: ToastSeverity;
  title: string;
  message?: string;
  actionLabel?: string;
  autoHideMs?: number | null;
}

export interface ToastState {
  items: ToastItem[];
}

export const MAX_TOASTS = 5;

const toastActionRegistry = new Map<string, () => void>();
let toastCounter = 0;

export function createToastId(): string {
  toastCounter += 1;
  return `toast-${toastCounter}`;
}

export function registerToastAction(id: string, callback: () => void): void {
  toastActionRegistry.set(id, callback);
}

export function runToastAction(id: string): void {
  const callback = toastActionRegistry.get(id);
  if (!callback) return;
  toastActionRegistry.delete(id);
  callback();
}

export function removeToastAction(id: string): void {
  toastActionRegistry.delete(id);
}

export function clearToastActions(): void {
  toastActionRegistry.clear();
}

const initialState: ToastState = {
  items: [],
};

export const toastSlice = createSlice({
  name: 'toast',
  initialState,
  reducers: {
    enqueueToast(state, action: PayloadAction<EnqueueToastPayload>) {
      const id = action.payload.id ?? createToastId();
      const defaultAutoHide =
        action.payload.severity === 'error' || action.payload.actionLabel ? null : 4500;

      const nextToast: ToastItem = {
        id,
        severity: action.payload.severity,
        title: action.payload.title,
        message: action.payload.message,
        actionLabel: action.payload.actionLabel,
        autoHideMs:
          action.payload.autoHideMs !== undefined ? action.payload.autoHideMs : defaultAutoHide,
      };

      const nextItems = [...state.items, nextToast];
      if (nextItems.length > MAX_TOASTS) {
        const evicted = nextItems.splice(0, nextItems.length - MAX_TOASTS);
        for (const item of evicted) {
          toastActionRegistry.delete(item.id);
        }
      }
      state.items = nextItems;
    },
    dismissToast(state, action: PayloadAction<string>) {
      toastActionRegistry.delete(action.payload);
      state.items = state.items.filter((item) => item.id !== action.payload);
    },
    clearToasts(state) {
      toastActionRegistry.clear();
      state.items = [];
    },
  },
});

export const { enqueueToast, dismissToast, clearToasts } = toastSlice.actions;
export const toastReducer = toastSlice.reducer;
