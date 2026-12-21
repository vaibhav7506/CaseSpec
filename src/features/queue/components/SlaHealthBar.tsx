import styled from 'styled-components';
import { assertUnreachable, type SlaHealth } from '@shared/domain/types';

export interface SlaHealthBarProps {
  status: SlaHealth;
  /** Fraction of SLA window remaining (0..1). */
  ratio: number;
  /** Human-readable status & remaining time label so color is never the only signal. */
  label: string;
  closed?: boolean;
}

function getToneColor(status: SlaHealth, closed: boolean): string {
  if (closed) return 'var(--cs-text-muted)';
  switch (status) {
    case 'healthy':
      return 'var(--cs-status-healthy-fg)';
    case 'at-risk':
      return 'var(--cs-status-at-risk-fg)';
    case 'breached':
      return 'var(--cs-status-breached-fg)';
    default:
      return assertUnreachable(status);
  }
}

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 112px;
`;

const LabelRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: var(--cs-text-xs);
  line-height: 1.2;
  white-space: nowrap;
`;

const StateText = styled.span<{ $status: SlaHealth; $closed: boolean }>`
  font-weight: 600;
  color: ${(props) => getToneColor(props.$status, props.$closed)};
`;

const TimeText = styled.span`
  font-family: var(--cs-font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--cs-text-secondary);
`;

const Track = styled.div`
  height: 4px;
  width: 100%;
  background-color: var(--cs-surface-hover);
  border: 1px solid var(--cs-border);
  border-radius: 2px;
  overflow: hidden;
`;

const Fill = styled.div<{ $status: SlaHealth; $ratio: number; $closed: boolean }>`
  height: 100%;
  width: ${(props) => {
    const clamped = Math.max(0, Math.min(1, props.$ratio));
    if (props.$closed) return '100%';
    // Breached shows a full solid bar so overdue state reads clearly in greyscale/print too.
    if (props.$status === 'breached') return '100%';
    return `${Math.round(clamped * 100)}%`;
  }};
  background-color: ${(props) => getToneColor(props.$status, props.$closed)};
  transition: width var(--cs-duration-fast) ease;
`;

function getShortState(status: SlaHealth, closed: boolean): string {
  if (closed) return 'Closed';
  switch (status) {
    case 'healthy':
      return 'On track';
    case 'at-risk':
      return 'At risk';
    case 'breached':
      return 'Breached';
    default:
      return assertUnreachable(status);
  }
}

export function SlaHealthBar({ status, ratio, label, closed = false }: SlaHealthBarProps) {
  const shortState = getShortState(status, closed);
  const pct = closed ? 100 : status === 'breached' ? 0 : Math.round(Math.max(0, Math.min(1, ratio)) * 100);

  return (
    <Wrapper>
      <LabelRow>
        <StateText $status={status} $closed={closed}>
          {shortState}
        </StateText>
        {!closed && <TimeText>{label}</TimeText>}
      </LabelRow>
      <Track
        role="progressbar"
        aria-label={`SLA status: ${shortState}${closed ? '' : `, ${label}`}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <Fill $status={status} $ratio={ratio} $closed={closed} />
      </Track>
    </Wrapper>
  );
}
