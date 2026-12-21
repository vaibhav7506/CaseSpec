import { STARTER_TEMPLATE_SEEDS } from '@shared/domain/starterSchemas';
import type {
  AuditEvent,
  CaseRecord,
  CaseStatus,
  DispositionRecord,
  MockDbSnapshot,
  Template,
  TemplateVersion,
} from '@shared/domain/types';

const APPLICANTS = [
  { name: 'Priya Nair', email: 'priya.nair@northstar-ops.internal', dept: 'Engineering' },
  { name: 'Daniel Okafor', email: 'daniel.okafor@northstar-ops.internal', dept: 'Security' },
  { name: 'Hannah Lindholm', email: 'hannah.lindholm@northstar-ops.internal', dept: 'Design' },
  { name: 'Mateo Alvarez', email: 'mateo.alvarez@northstar-ops.internal', dept: 'Finance' },
  { name: 'Kenji Takahashi', email: 'kenji.takahashi@northstar-ops.internal', dept: 'Data Science' },
  { name: 'Rachel Goldstein', email: 'rachel.goldstein@northstar-ops.internal', dept: 'Operations' },
  { name: 'Samuel Mensah', email: 'samuel.mensah@northstar-ops.internal', dept: 'Engineering' },
  { name: 'Claire Beaumont', email: 'claire.beaumont@northstar-ops.internal', dept: 'Legal' },
  { name: 'Vikram Desai', email: 'vikram.desai@northstar-ops.internal', dept: 'Procurement' },
  { name: 'Tessa Kowalski', email: 'tessa.kowalski@northstar-ops.internal', dept: 'Design' },
  { name: 'Nadia Benali', email: 'nadia.benali@northstar-ops.internal', dept: 'Operations' },
  { name: 'Owen Gallagher', email: 'owen.gallagher@northstar-ops.internal', dept: 'Data Science' },
  { name: 'Mei-Ling Zhou', email: 'meiling.zhou@northstar-ops.internal', dept: 'Finance' },
  { name: 'Tariq Hassan', email: 'tariq.hassan@northstar-ops.internal', dept: 'Engineering' },
  { name: 'Sofia Morales', email: 'sofia.morales@northstar-ops.internal', dept: 'Security' },
] as const;

const REVIEWERS = [
  { name: 'Elena Rostova', role: 'Lead Reviewer' },
  { name: 'Marcus Chen', role: 'Security Architect' },
  { name: 'Sonia Patel', role: 'Claims Manager' },
  { name: 'David Kim', role: 'IT Operations Lead' },
] as const;

const ITH_TITLES = [
  'MacBook Pro 16" M4 Max (64GB) for local LLM benchmarks',
  'Dell UltraSharp 40" curved monitor for financial modeling',
  'Linux workstation laptop for kernel driver debugging',
  'Split ergonomic keyboard and trackball accessibility kit',
  'iOS & Android test device pair for biometric auth QA',
  'GPU workstation upgrade for geospatial rendering pipeline',
  'YubiKey 5C NFC backup hardware tokens for SRE on-call',
  'Dual 32" color-calibrated displays for brand systems',
] as const;

const CLM_TITLES = [
  'Outpatient orthopedic physical therapy reimbursement',
  'Emergency dental crown procedure reimbursement',
  'Prescription corrective lenses annual claim',
  'Regional client workshop rail and lodging reimbursement',
  'Diagnostic MRI imaging copay reimbursement',
  'Pediatric clinic specialist consultation claim',
  'Ergonomic vision exam and blue-light lenses',
  'Dental periodontal maintenance reimbursement',
] as const;

const VSR_TITLES = [
  'Meridian Ledger — Automated reconciliation SaaS',
  'Helios Observability — Managed OpenTelemetry platform',
  'Cobalt Sign — E-signature and contract vault',
  'Northwind Relay — Transactional email delivery API',
  'Redwood Analytics — Product telemetry warehouse',
  'Brampton Vault — Secrets lifecycle management tool',
  'Kestrel Payroll — Regional contractor disbursement vendor',
  'Verbena Docs — Collaborative compliance wiki',
] as const;

const STATUS_CYCLE: readonly CaseStatus[] = [
  'open',
  'in-review',
  'in-review',
  'info-requested',
  'approved',
  'approved',
  'rejected',
  'open',
  'in-review',
  'approved',
];

const HOUR_MS = 3_600_000;

function isoOffset(nowMs: number, offsetHours: number): string {
  return new Date(nowMs + offsetHours * HOUR_MS).toISOString();
}

function buildCasePayload(
  templateKey: (typeof STARTER_TEMPLATE_SEEDS)[number]['key'],
  index: number,
  applicant: (typeof APPLICANTS)[number],
): { title: string; amountUsd: number; data: Record<string, unknown> } {
  if (templateKey === 'it-hardware-exception') {
    const cost = 650 + (index % 7) * 520;
    const title = ITH_TITLES[index % ITH_TITLES.length] ?? ITH_TITLES[0];
    return {
      title,
      amountUsd: cost,
      data: {
        requesterName: applicant.name,
        department: applicant.dept === 'Legal' || applicant.dept === 'Procurement' ? 'Operations' : applicant.dept,
        deviceCategory: index % 3 === 0 ? 'Workstation Laptop' : index % 3 === 1 ? 'External Monitor' : 'Specialized Peripheral',
        estimatedCostUsd: cost,
        justification: `Required to unblock Q4 deliverables for ${applicant.dept} workflows that exceed standard catalog specifications.`,
        ...(cost >= 2500
          ? {
              costCenterCode: `CC-${4100 + (index % 40)}`,
              vpApproverEmail: 'vp.ops@northstar-ops.internal',
            }
          : {}),
      },
    };
  }

  if (templateKey === 'insurance-reimbursement') {
    const claimType = index % 4 === 0 ? 'Medical' : index % 4 === 1 ? 'Dental' : index % 4 === 2 ? 'Vision' : 'Travel';
    const amount = 180 + (index % 9) * 145;
    const title = CLM_TITLES[index % CLM_TITLES.length] ?? CLM_TITLES[0];
    return {
      title,
      amountUsd: amount,
      data: {
        claimantName: applicant.name,
        policyNumber: `POL-${480200 + index}`,
        claimType,
        serviceDate: `2026-11-${String((index % 27) + 1).padStart(2, '0')}`,
        claimAmountUsd: amount,
        receiptReference: `RCP-2026-${String(900 + index).padStart(4, '0')}`,
        ...(claimType === 'Medical'
          ? {
              providerNpi: `${1234567800 + index}`,
              diagnosisCode: index % 2 === 0 ? 'M54.5' : 'J06.9',
            }
          : {}),
      },
    };
  }

  const handlesPii = index % 2 === 0 ? 'Yes' : 'No';
  const acv = 12000 + (index % 8) * 9500;
  const title = VSR_TITLES[index % VSR_TITLES.length] ?? VSR_TITLES[0];
  const vendorName = title.split(' — ')[0] ?? title;
  return {
    title,
    amountUsd: acv,
    data: {
      vendorName,
      vendorDomain: `security.${vendorName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.example`,
      annualContractUsd: acv,
      handlesCustomerPii: handlesPii,
      soc2Status: index % 3 === 0 ? 'Certified (current)' : index % 3 === 1 ? 'In audit' : 'Not certified',
      ...(handlesPii === 'Yes'
        ? {
            dataResidencyRegion: index % 4 === 0 ? 'EU-Central' : 'US-East',
            dpaSigned: index % 3 !== 2,
            encryptionStandard: 'AES-256-GCM / TLS 1.3',
          }
        : {}),
    },
  };
}

/**
 * Generates ~60 realistic cases with SLA due dates calculated relative to `nowMs`
 * so active cases always span healthy, at-risk, and breached states.
 */
export function createSeedSnapshot(nowMs: number = Date.now()): MockDbSnapshot {
  const seededAt = new Date(nowMs).toISOString();

  const templates: Template[] = STARTER_TEMPLATE_SEEDS.map((seed) => ({
    key: seed.key,
    code: seed.code,
    name: seed.name,
    category: seed.category,
    ownerTeam: seed.ownerTeam,
    description: seed.description,
    slaHours: seed.slaHours,
    activeVersionId: `${seed.key}@v1`,
    updatedAt: isoOffset(nowMs, -240),
  }));

  const versions: TemplateVersion[] = STARTER_TEMPLATE_SEEDS.map((seed) => ({
    versionId: `${seed.key}@v1`,
    versionNumber: 1,
    templateKey: seed.key,
    status: 'published',
    schema: structuredClone(seed.schema),
    uiSchema: structuredClone(seed.uiSchema),
    changeSummary: 'Initial published baseline schema.',
    author: 'Elena Rostova',
    updatedAt: isoOffset(nowMs, -240),
    publishedAt: isoOffset(nowMs, -240),
  }));

  const cases: CaseRecord[] = [];
  let seq = 4101;

  STARTER_TEMPLATE_SEEDS.forEach((seed, tplIdx) => {
    for (let i = 0; i < 20; i += 1) {
      const globalIdx = tplIdx * 20 + i;
      const applicant = APPLICANTS[globalIdx % APPLICANTS.length] ?? APPLICANTS[0];
      const reviewer = REVIEWERS[(globalIdx + tplIdx) % REVIEWERS.length] ?? REVIEWERS[0];
      const status = STATUS_CYCLE[(i + tplIdx) % STATUS_CYCLE.length] ?? 'open';
      const payload = buildCasePayload(seed.key, globalIdx, applicant);
      const caseId = `${seed.code}-2026-${String(seq).padStart(6, '0')}`;
      seq += 1;

      // Distribute active SLA states deterministically: breached, at-risk, and healthy.
      const slaBucket = i % 3;
      const remainingHours =
        slaBucket === 0
          ? -1 * (2 + (i % 14)) // breached
          : slaBucket === 1
            ? Math.max(1, seed.slaHours * 0.14) // at-risk (< 25% remaining)
            : Math.max(4, seed.slaHours * 0.65); // healthy

      const slaDueAt = isoOffset(nowMs, remainingHours);
      const createdOffsetHours = -(seed.slaHours - remainingHours + 4 + (i % 12));
      const createdAt = isoOffset(nowMs, createdOffsetHours);
      const updatedAt = isoOffset(nowMs, Math.min(-0.5, createdOffsetHours + 2));
      const assignee = status === 'open' && i % 2 === 0 ? null : reviewer.name;

      const auditTrail: AuditEvent[] = [
        {
          id: `${caseId}-evt-1`,
          type: 'case-created',
          actor: applicant.name,
          actorRole: 'Applicant',
          timestamp: createdAt,
          summary: `Submitted ${seed.name} (${seed.code} v1).`,
        },
      ];

      if (assignee) {
        auditTrail.push({
          id: `${caseId}-evt-2`,
          type: 'assigned',
          actor: 'Queue Triage',
          actorRole: 'System',
          timestamp: isoOffset(nowMs, createdOffsetHours + 0.5),
          summary: `Assigned to ${assignee}.`,
        });
      }

      let disposition: DispositionRecord | null = null;
      if (status === 'approved') {
        const note = 'Meets current policy thresholds and supporting evidence is complete.';
        disposition = {
          decision: 'approve',
          reviewer: reviewer.name,
          decidedAt: updatedAt,
          note,
        };
        auditTrail.push({
          id: `${caseId}-evt-3`,
          type: 'approved',
          actor: reviewer.name,
          actorRole: reviewer.role,
          timestamp: updatedAt,
          summary: `Approved by ${reviewer.name}.`,
          note,
        });
      } else if (status === 'rejected') {
        const reason = 'Missing required compliance documentation under the active approval threshold.';
        disposition = {
          decision: 'reject',
          reviewer: reviewer.name,
          decidedAt: updatedAt,
          reason,
        };
        auditTrail.push({
          id: `${caseId}-evt-3`,
          type: 'rejected',
          actor: reviewer.name,
          actorRole: reviewer.role,
          timestamp: updatedAt,
          summary: `Rejected by ${reviewer.name}.`,
          note: reason,
        });
      } else if (status === 'info-requested') {
        const reason = 'Please attach itemized vendor/provider backup documentation to continue review.';
        disposition = {
          decision: 'request-info',
          reviewer: reviewer.name,
          decidedAt: updatedAt,
          reason,
        };
        auditTrail.push({
          id: `${caseId}-evt-3`,
          type: 'info-requested',
          actor: reviewer.name,
          actorRole: reviewer.role,
          timestamp: updatedAt,
          summary: `Information requested by ${reviewer.name}.`,
          note: reason,
        });
      }

      cases.push({
        id: caseId,
        templateKey: seed.key,
        versionId: `${seed.key}@v1`,
        title: payload.title,
        applicantName: applicant.name,
        applicantEmail: applicant.email,
        department: applicant.dept,
        assignee,
        status,
        amountUsd: payload.amountUsd,
        createdAt,
        updatedAt,
        slaDueAt,
        slaHours: seed.slaHours,
        data: payload.data,
        disposition,
        auditTrail,
      });
    }
  });

  return {
    schemaVersion: 1,
    seededAt,
    templates,
    versions,
    cases,
  };
}
