export interface StarterTemplateSeed {
  key: 'it-hardware-exception' | 'insurance-reimbursement' | 'vendor-security-review';
  code: string;
  name: string;
  category: string;
  ownerTeam: string;
  description: string;
  slaHours: number;
  schema: Record<string, unknown>;
  uiSchema: Record<string, unknown>;
}

export const STARTER_TEMPLATE_SEEDS: readonly StarterTemplateSeed[] = [
  {
    key: 'it-hardware-exception',
    code: 'ITH',
    name: 'IT Hardware Exception',
    category: 'Internal IT',
    ownerTeam: 'Endpoint Engineering',
    description:
      'Request non-standard laptops, peripherals, or elevated local hardware outside the baseline corporate catalog.',
    slaHours: 24,
    schema: {
      title: 'IT Hardware Exception',
      type: 'object',
      required: ['requesterName', 'department', 'deviceCategory', 'estimatedCostUsd', 'justification'],
      properties: {
        requesterName: { type: 'string', title: 'Requester full name', minLength: 2 },
        department: {
          type: 'string',
          title: 'Department',
          enum: ['Engineering', 'Design', 'Data Science', 'Finance', 'Security', 'Operations'],
        },
        deviceCategory: {
          type: 'string',
          title: 'Device category',
          enum: ['Workstation Laptop', 'External Monitor', 'Specialized Peripheral', 'Mobile Test Device'],
        },
        estimatedCostUsd: {
          type: 'number',
          title: 'Estimated cost (USD)',
          minimum: 1,
        },
        justification: {
          type: 'string',
          title: 'Business justification',
          minLength: 15,
        },
        costCenterCode: {
          type: 'string',
          title: 'Cost center code',
          pattern: '^CC-\\d{4}$',
        },
        vpApproverEmail: {
          type: 'string',
          title: 'VP approver email',
          format: 'email',
        },
      },
      allOf: [
        {
          if: {
            properties: {
              estimatedCostUsd: { minimum: 2500 },
            },
            required: ['estimatedCostUsd'],
          },
          then: {
            required: ['costCenterCode', 'vpApproverEmail'],
          },
        },
      ],
    },
    uiSchema: {
      justification: { 'ui:widget': 'textarea', 'ui:options': { rows: 3 } },
      costCenterCode: { 'ui:placeholder': 'CC-4120' },
      vpApproverEmail: { 'ui:placeholder': 'vp.name@northstar-ops.internal' },
    },
  },
  {
    key: 'insurance-reimbursement',
    code: 'CLM',
    name: 'Insurance Reimbursement Claim',
    category: 'Claims & Benefits',
    ownerTeam: 'Claims Operations',
    description:
      'Submit medical, dental, vision, or travel reimbursement claims with itemized receipts and provider details.',
    slaHours: 48,
    schema: {
      title: 'Insurance Reimbursement Claim',
      type: 'object',
      required: ['claimantName', 'policyNumber', 'claimType', 'serviceDate', 'claimAmountUsd'],
      properties: {
        claimantName: { type: 'string', title: 'Claimant full name', minLength: 2 },
        policyNumber: {
          type: 'string',
          title: 'Policy number',
          pattern: '^POL-\\d{6}$',
        },
        claimType: {
          type: 'string',
          title: 'Claim type',
          enum: ['Medical', 'Dental', 'Vision', 'Travel'],
        },
        serviceDate: {
          type: 'string',
          title: 'Date of service',
          format: 'date',
        },
        claimAmountUsd: {
          type: 'number',
          title: 'Claim amount (USD)',
          minimum: 1,
        },
        providerNpi: {
          type: 'string',
          title: 'Provider NPI (10 digits)',
          pattern: '^\\d{10}$',
        },
        diagnosisCode: {
          type: 'string',
          title: 'ICD-10 diagnosis code',
          pattern: '^[A-Z]\\d{2}(\\.\\d{1,2})?$',
        },
        receiptReference: {
          type: 'string',
          title: 'Receipt reference ID',
        },
      },
      allOf: [
        {
          if: {
            properties: { claimType: { const: 'Medical' } },
            required: ['claimType'],
          },
          then: {
            required: ['providerNpi', 'diagnosisCode'],
          },
        },
      ],
    },
    uiSchema: {
      policyNumber: { 'ui:placeholder': 'POL-482910' },
      providerNpi: { 'ui:placeholder': '1234567890' },
      diagnosisCode: { 'ui:placeholder': 'J06.9' },
      receiptReference: { 'ui:placeholder': 'RCP-2026-0091' },
    },
  },
  {
    key: 'vendor-security-review',
    code: 'VSR',
    name: 'Vendor Security Questionnaire',
    category: 'Risk & Compliance',
    ownerTeam: 'Information Security',
    description:
      'Evaluate third-party SaaS and data processors against SOC 2, encryption, residency, and sub-processor controls.',
    slaHours: 72,
    schema: {
      title: 'Vendor Security Questionnaire',
      type: 'object',
      required: ['vendorName', 'vendorDomain', 'annualContractUsd', 'handlesCustomerPii', 'soc2Status'],
      properties: {
        vendorName: { type: 'string', title: 'Vendor legal name', minLength: 2 },
        vendorDomain: { type: 'string', title: 'Primary domain', minLength: 4 },
        annualContractUsd: {
          type: 'number',
          title: 'Annual contract value (USD)',
          minimum: 0,
        },
        handlesCustomerPii: {
          type: 'string',
          title: 'Processes customer PII?',
          enum: ['Yes', 'No'],
        },
        soc2Status: {
          type: 'string',
          title: 'SOC 2 Type II status',
          enum: ['Certified (current)', 'In audit', 'Not certified'],
        },
        dataResidencyRegion: {
          type: 'string',
          title: 'Primary data residency region',
          enum: ['US-East', 'EU-Central', 'UK-South', 'AP-Southeast'],
        },
        dpaSigned: {
          type: 'boolean',
          title: 'Data Processing Addendum (DPA) executed',
        },
        encryptionStandard: {
          type: 'string',
          title: 'Encryption at rest standard',
        },
      },
      allOf: [
        {
          if: {
            properties: { handlesCustomerPii: { const: 'Yes' } },
            required: ['handlesCustomerPii'],
          },
          then: {
            required: ['dataResidencyRegion', 'dpaSigned', 'encryptionStandard'],
          },
        },
      ],
    },
    uiSchema: {
      vendorDomain: { 'ui:placeholder': 'security.vendor.example' },
      encryptionStandard: { 'ui:placeholder': 'AES-256-GCM / TLS 1.3' },
    },
  },
] as const;
