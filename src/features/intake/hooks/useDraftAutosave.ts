import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildDraftStorageKey,
  parseStoredDraft,
  type StoredIntakeDraft,
} from '../utils/draftStorage';

export type DraftSaveStatus =
  | { state: 'idle' }
  | { state: 'saving' }
  | { state: 'saved'; savedAt: string }
  | { state: 'recovered-corrupt' }
  | { state: 'error'; message: string };

interface UseDraftAutosaveOptions {
  templateKey: string;
  versionId: string;
  debounceMs?: number;
}

export function loadInitialDraft(
  templateKey: string,
  versionId: string,
): { draft: StoredIntakeDraft | null; hadCorruptData: boolean } {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return { draft: null, hadCorruptData: false };
  }

  const key = buildDraftStorageKey(templateKey, versionId);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return { draft: null, hadCorruptData: false };
    const parsed = parseStoredDraft(raw, templateKey, versionId);
    if (!parsed) {
      window.localStorage.removeItem(key);
      return { draft: null, hadCorruptData: true };
    }
    return { draft: parsed, hadCorruptData: false };
  } catch {
    return { draft: null, hadCorruptData: false };
  }
}

export function useDraftAutosave({
  templateKey,
  versionId,
  debounceMs = 400,
}: UseDraftAutosaveOptions) {
  const storageKey = buildDraftStorageKey(templateKey, versionId);
  const timerRef = useRef<number | null>(null);
  const [status, setStatus] = useState<DraftSaveStatus>({ state: 'idle' });

  const cancelPendingWrite = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => cancelPendingWrite, [cancelPendingWrite]);

  const scheduleSave = useCallback(
    (formData: Record<string, unknown>, activeStep: number) => {
      cancelPendingWrite();
      setStatus({ state: 'saving' });

      timerRef.current = window.setTimeout(() => {
        const savedAt = new Date().toISOString();
        const payload: StoredIntakeDraft = {
          templateKey,
          versionId,
          activeStep,
          savedAt,
          formData,
        };

        try {
          window.localStorage.setItem(storageKey, JSON.stringify(payload));
          setStatus({ state: 'saved', savedAt });
        } catch {
          setStatus({
            state: 'error',
            message: 'Draft could not be saved locally (storage full or unavailable).',
          });
        } finally {
          timerRef.current = null;
        }
      }, debounceMs);
    },
    [cancelPendingWrite, debounceMs, storageKey, templateKey, versionId],
  );

  const clearDraft = useCallback(() => {
    cancelPendingWrite();
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Non-fatal during cleanup after a successful server submission.
    }
    setStatus({ state: 'idle' });
  }, [cancelPendingWrite, storageKey]);

  const markCorruptRecovered = useCallback(() => {
    setStatus({ state: 'recovered-corrupt' });
  }, []);

  return {
    storageKey,
    status,
    scheduleSave,
    clearDraft,
    markCorruptRecovered,
  };
}
