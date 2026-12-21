import { delay } from 'msw';
import {
  mockDbSnapshotSchema,
  type MockDbSnapshot,
} from '@shared/domain/types';
import { createSeedSnapshot } from './seed';

export const MOCK_DB_STORAGE_KEY = 'casespec.mockdb.v1';

export interface StorageHealth {
  mode: 'localStorage' | 'memory-fallback';
  lastNotice: string | null;
}

interface LatencyConfig {
  minMs: number;
  maxMs: number;
}

const DEFAULT_BROWSER_LATENCY: LatencyConfig = { minMs: 200, maxMs: 700 };
const TEST_LATENCY: LatencyConfig = { minMs: 0, maxMs: 0 };

let memorySnapshot: MockDbSnapshot | null = null;
let forceNextErrorFlag = false;
let latencyConfig: LatencyConfig =
  typeof process !== 'undefined' && process.env.NODE_ENV === 'test'
    ? TEST_LATENCY
    : DEFAULT_BROWSER_LATENCY;

let storageHealth: StorageHealth = {
  mode: 'localStorage',
  lastNotice: null,
};

function canAccessLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function persistSnapshot(snapshot: MockDbSnapshot): void {
  memorySnapshot = snapshot;

  if (!canAccessLocalStorage()) {
    storageHealth = {
      mode: 'memory-fallback',
      lastNotice: 'localStorage is unavailable; changes persist in memory for this session only.',
    };
    return;
  }

  try {
    window.localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(snapshot));
    storageHealth = { mode: 'localStorage', lastNotice: null };
  } catch {
    storageHealth = {
      mode: 'memory-fallback',
      lastNotice: 'localStorage quota exceeded; changes persist in memory for this session only.',
    };
  }
}

function loadOrSeedSnapshot(): MockDbSnapshot {
  if (!canAccessLocalStorage()) {
    if (!memorySnapshot) {
      memorySnapshot = createSeedSnapshot();
      storageHealth = {
        mode: 'memory-fallback',
        lastNotice: 'localStorage is unavailable; using in-memory seed data.',
      };
    }
    return memorySnapshot;
  }

  const raw = window.localStorage.getItem(MOCK_DB_STORAGE_KEY);
  if (!raw) {
    const fresh = createSeedSnapshot();
    persistSnapshot(fresh);
    return fresh;
  }

  try {
    const parsedJson: unknown = JSON.parse(raw);
    const validated = mockDbSnapshotSchema.safeParse(parsedJson);
    if (!validated.success) {
      const fresh = createSeedSnapshot();
      persistSnapshot(fresh);
      storageHealth = {
        mode: 'localStorage',
        lastNotice: 'Corrupt or outdated mock data detected; restored fresh seed dataset.',
      };
      return fresh;
    }
    memorySnapshot = validated.data;
    return validated.data;
  } catch {
    const fresh = createSeedSnapshot();
    persistSnapshot(fresh);
    storageHealth = {
      mode: 'localStorage',
      lastNotice: 'Unreadable mock data detected; restored fresh seed dataset.',
    };
    return fresh;
  }
}

export function getDbSnapshot(): MockDbSnapshot {
  if (memorySnapshot) {
    return memorySnapshot;
  }
  return loadOrSeedSnapshot();
}

export function reloadDbFromStorage(): MockDbSnapshot {
  memorySnapshot = null;
  return loadOrSeedSnapshot();
}

export function saveDbSnapshot(snapshot: MockDbSnapshot): MockDbSnapshot {
  persistSnapshot(snapshot);
  return snapshot;
}

export function resetSeedData(nowMs: number = Date.now()): MockDbSnapshot {
  const fresh = createSeedSnapshot(nowMs);
  forceNextErrorFlag = false;
  persistSnapshot(fresh);
  return fresh;
}

export function getStorageHealth(): StorageHealth {
  return storageHealth;
}

export function setForceNextError(enabled: boolean): void {
  forceNextErrorFlag = enabled;
}

export function isForceNextErrorEnabled(): boolean {
  return forceNextErrorFlag;
}

export function consumeForceNextError(): boolean {
  if (!forceNextErrorFlag) return false;
  forceNextErrorFlag = false;
  return true;
}

export function setMockLatency(config: LatencyConfig): void {
  latencyConfig = {
    minMs: Math.max(0, config.minMs),
    maxMs: Math.max(Math.max(0, config.minMs), config.maxMs),
  };
}

export async function applyMockLatency(): Promise<void> {
  if (latencyConfig.maxMs <= 0) return;
  const span = latencyConfig.maxMs - latencyConfig.minMs;
  const ms = latencyConfig.minMs + Math.floor(Math.random() * (span + 1));
  await delay(ms);
}
