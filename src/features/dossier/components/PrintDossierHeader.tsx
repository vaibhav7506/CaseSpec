import type { CaseRecord } from '@shared/domain/types';
import { getCaseStatusLabel } from '@shared/utils/caseFilters';
import { evaluateCaseSla, getSlaHealthLabel, isTerminalCaseStatus } from '@shared/utils/sla';

interface PrintDossierHeaderProps {
  record: CaseRecord;
}

function formatPrintDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function PrintDossierHeader({ record }: PrintDossierHeaderProps) {
  const slaEval = evaluateCaseSla({
    slaDueAt: record.slaDueAt,
    slaHours: record.slaHours,
    status: record.status,
  });
  const slaText = isTerminalCaseStatus(record.status)
    ? 'Closed'
    : `${getSlaHealthLabel(slaEval.health)} (${slaEval.label})`;

  const decisionText = record.disposition
    ? `${getCaseStatusLabel(record.status)} by ${record.disposition.reviewer}`
    : `${getCaseStatusLabel(record.status)} (pending decision)`;

  const decisionNote = record.disposition?.reason ?? record.disposition?.note;

  return (
    <header className="cs-print-only cs-print-header" aria-label="Printable case summary header">
      <div className="cs-print-header__top">
        <span className="cs-print-header__brand">CaseSpec · Official Case Summary Record</span>
        <span className="cs-print-header__stamp">
          Generated {formatPrintDate(new Date().toISOString())}
        </span>
      </div>

      <h1 className="cs-print-header__title">{record.title}</h1>

      <dl className="cs-print-meta-grid" style={{ margin: 0 }}>
        <div className="cs-print-meta-item">
          <dt>Case ID</dt>
          <dd className="cs-mono">{record.id}</dd>
        </div>
        <div className="cs-print-meta-item">
          <dt>Schema Version</dt>
          <dd className="cs-mono">{record.versionId}</dd>
        </div>
        <div className="cs-print-meta-item">
          <dt>Decision / Status</dt>
          <dd>{decisionText}</dd>
        </div>
        <div className="cs-print-meta-item">
          <dt>SLA Status</dt>
          <dd>{slaText}</dd>
        </div>
      </dl>

      {decisionNote && (
        <p className="cs-print-decision-note">
          <strong>Recorded decision note:</strong> {decisionNote}
        </p>
      )}
    </header>
  );
}
