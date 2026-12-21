import { evaluateCaseSla, getSlaHealthLabel } from '../sla';

describe('evaluateCaseSla pure boundaries', () => {
  const nowMs = Date.parse('2026-12-21T12:00:00.000Z');

  it('classifies healthy, at-risk, and breached active windows accurately', () => {
    const healthy = evaluateCaseSla({
      slaDueAt: '2026-12-22T12:00:00.000Z',
      slaHours: 48,
      status: 'open',
      nowMs,
    });
    expect(healthy.health).toBe('healthy');
    expect(healthy.remainingRatio).toBeCloseTo(0.5);
    expect(getSlaHealthLabel(healthy.health)).toBe('On track');

    const atRisk = evaluateCaseSla({
      slaDueAt: '2026-12-21T16:00:00.000Z',
      slaHours: 24,
      status: 'in-review',
      nowMs,
    });
    expect(atRisk.health).toBe('at-risk');
    expect(atRisk.label).toBe('4h left');
    expect(getSlaHealthLabel(atRisk.health)).toBe('At risk');

    const breached = evaluateCaseSla({
      slaDueAt: '2026-12-21T09:00:00.000Z',
      slaHours: 24,
      status: 'open',
      nowMs,
    });
    expect(breached.health).toBe('breached');
    expect(breached.remainingRatio).toBe(0);
    expect(breached.label).toBe('Overdue 3h');
    expect(getSlaHealthLabel(breached.health)).toBe('Breached');
  });

  it('marks terminal statuses as Closed regardless of due timestamp', () => {
    const approved = evaluateCaseSla({
      slaDueAt: '2026-12-20T00:00:00.000Z',
      slaHours: 24,
      status: 'approved',
      nowMs,
    });
    expect(approved.health).toBe('healthy');
    expect(approved.label).toBe('Closed');
  });

  it('handles invalid due date strings gracefully', () => {
    const invalid = evaluateCaseSla({
      slaDueAt: 'not-a-date',
      slaHours: 24,
      status: 'open',
      nowMs,
    });
    expect(invalid.health).toBe('breached');
    expect(invalid.label).toBe('SLA unavailable');
  });
});
