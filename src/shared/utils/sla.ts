import { assertUnreachable, type CaseStatus, type SlaHealth } from '@shared/domain/types';

export interface SlaEvaluation {
  health: SlaHealth;
  /** Fraction of total SLA window remaining (clamped 0..1; 0 when breached). */
  remainingRatio: number;
  /** Fraction of total SLA window elapsed (clamped 0..1). */
  elapsedRatio: number;
  hoursRemaining: number;
  label: string;
}

const AT_RISK_THRESHOLD_RATIO = 0.25;
const TERMINAL_STATUSES: ReadonlySet<CaseStatus> = new Set(['approved', 'rejected']);

export function isTerminalCaseStatus(status: CaseStatus): boolean {
  return TERMINAL_STATUSES.has(status);
}

export function getSlaHealthLabel(health: SlaHealth): string {
  switch (health) {
    case 'healthy':
      return 'On track';
    case 'at-risk':
      return 'At risk';
    case 'breached':
      return 'Breached';
    default:
      return assertUnreachable(health);
  }
}

export function evaluateCaseSla(params: {
  slaDueAt: string;
  slaHours: number;
  status: CaseStatus;
  nowMs?: number;
}): SlaEvaluation {
  const nowMs = params.nowMs ?? Date.now();
  const dueMs = Date.parse(params.slaDueAt);
  const totalMs = Math.max(params.slaHours * 3_600_000, 1);

  if (Number.isNaN(dueMs)) {
    return {
      health: 'breached',
      remainingRatio: 0,
      elapsedRatio: 1,
      hoursRemaining: 0,
      label: 'SLA unavailable',
    };
  }

  // Closed cases are no longer actively accruing SLA risk.
  if (isTerminalCaseStatus(params.status)) {
    return {
      health: 'healthy',
      remainingRatio: 1,
      elapsedRatio: 0,
      hoursRemaining: 0,
      label: 'Closed',
    };
  }

  const remainingMs = dueMs - nowMs;
  const rawRemainingHours = remainingMs / 3_600_000;
  const remainingRatio = Math.max(0, Math.min(1, remainingMs / totalMs));
  const elapsedRatio = 1 - remainingRatio;

  if (remainingMs <= 0) {
    const overdueHours = Math.max(1, Math.round(Math.abs(rawRemainingHours)));
    return {
      health: 'breached',
      remainingRatio: 0,
      elapsedRatio: 1,
      hoursRemaining: rawRemainingHours,
      label: `Overdue ${overdueHours}h`,
    };
  }

  const roundedHours = Math.max(1, Math.ceil(rawRemainingHours));

  if (remainingRatio <= AT_RISK_THRESHOLD_RATIO) {
    return {
      health: 'at-risk',
      remainingRatio,
      elapsedRatio,
      hoursRemaining: rawRemainingHours,
      label: `${roundedHours}h left`,
    };
  }

  return {
    health: 'healthy',
    remainingRatio,
    elapsedRatio,
    hoursRemaining: rawRemainingHours,
    label: `${roundedHours}h left`,
  };
}
