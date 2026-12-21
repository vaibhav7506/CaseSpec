import type { ErrorTransformer, RJSFSchema, RJSFValidationError, UiSchema } from '@rjsf/utils';
import type { CreateCaseRequest } from '@shared/domain/types';

export interface IntakeStepDefinition {
  id: string;
  label: string;
  description: string;
  schema: RJSFSchema;
  uiSchema: UiSchema;
}

const EMAIL_FIELD_LABELS: Record<string, string> = {
  requesterEmail: 'Requester email',
  claimantEmail: 'Claimant email',
  vpApproverEmail: 'VP approver email',
  policyNumber: 'Policy number',
  costCenterCode: 'Cost center code',
  providerNpi: 'Provider NPI',
  diagnosisCode: 'ICD-10 diagnosis code',
  serviceDate: 'Date of service',
  estimatedCostUsd: 'Estimated cost (USD)',
  claimAmountUsd: 'Claim amount (USD)',
  annualContractUsd: 'Annual contract value (USD)',
  justification: 'Business justification',
  requesterName: 'Requester full name',
  claimantName: 'Claimant full name',
  department: 'Department',
  deviceCategory: 'Device category',
  claimType: 'Claim type',
  vendorName: 'Vendor legal name',
  vendorDomain: 'Primary domain',
  handlesCustomerPii: 'Processes customer PII?',
  soc2Status: 'SOC 2 Type II status',
  dataResidencyRegion: 'Primary data residency region',
  dpaSigned: 'Data Processing Addendum (DPA) executed',
  encryptionStandard: 'Encryption at rest standard',
  receiptReference: 'Receipt reference ID',
};

function cleanPropertyKey(raw: string): string {
  return raw.replace(/^\./, '').replace(/^\//, '').split(/[./]/).pop() ?? raw;
}

export function getReadableFieldLabel(propertyPath: string): string {
  const key = cleanPropertyKey(propertyPath);
  return EMAIL_FIELD_LABELS[key] ?? key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}

/**
 * Converts AJV8 technical errors into plain-English messages suitable for both
 * inline MUI helpers and the ARIA live validation summary.
 */
export const formatIntakeValidationErrors: ErrorTransformer = (errors: RJSFValidationError[]) =>
  errors.map((error) => {
    const missingProp =
      error.name === 'required' && typeof error.params === 'object' && error.params !== null
        ? String((error.params as Record<string, unknown>).missingProperty ?? '')
        : '';

    const rawProperty = missingProp || error.property || '';
    const label = rawProperty ? getReadableFieldLabel(rawProperty) : 'This field';

    if (error.name === 'required') {
      return { ...error, message: `${label} is required.` };
    }

    if (error.name === 'format' && typeof error.params === 'object' && error.params !== null) {
      const fmt = String((error.params as Record<string, unknown>).format ?? '');
      if (fmt === 'email') {
        return { ...error, message: `${label} must be a valid email address.` };
      }
      if (fmt === 'date') {
        return { ...error, message: `${label} must be a valid date (YYYY-MM-DD).` };
      }
    }

    if (error.name === 'pattern') {
      const key = cleanPropertyKey(rawProperty);
      if (key === 'policyNumber') {
        return { ...error, message: 'Policy number must follow format POL-123456.' };
      }
      if (key === 'costCenterCode') {
        return { ...error, message: 'Cost center code must follow format CC-1234.' };
      }
      if (key === 'providerNpi') {
        return { ...error, message: 'Provider NPI must be exactly 10 digits.' };
      }
      if (key === 'diagnosisCode') {
        return { ...error, message: 'Diagnosis code must match ICD-10 format (for example, J06.9 or M54.5).' };
      }
      return { ...error, message: `${label} does not match the required format.` };
    }

    if (error.name === 'minLength' && typeof error.params === 'object' && error.params !== null) {
      const limit = Number((error.params as Record<string, unknown>).limit ?? 1);
      return { ...error, message: `${label} must be at least ${limit} characters.` };
    }

    if (error.name === 'minimum' && typeof error.params === 'object' && error.params !== null) {
      const limit = Number((error.params as Record<string, unknown>).limit ?? 0);
      return { ...error, message: `${label} must be at least ${limit}.` };
    }

    return error;
  });

export function buildIntakeSteps(
  templateKey: string,
  versionSchema: Record<string, unknown>,
  versionUiSchema: Record<string, unknown>,
): IntakeStepDefinition[] {
  const baseProps = (versionSchema.properties ?? {}) as Record<string, RJSFSchema>;
  const baseUi = versionUiSchema as UiSchema;

  if (templateKey === 'it-hardware-exception') {
    const costCenterProp: RJSFSchema = baseProps.costCenterCode ?? {
      type: 'string',
      title: 'Cost center code',
      pattern: '^CC-\\d{4}$',
    };
    const vpApproverProp: RJSFSchema = baseProps.vpApproverEmail ?? {
      type: 'string',
      title: 'VP approver email',
      format: 'email',
    };

    return [
      {
        id: 'requester-device',
        label: 'Requester & Device',
        description: 'Identify who needs the hardware exception and the estimated cost.',
        schema: {
          type: 'object',
          required: ['requesterName', 'requesterEmail', 'department', 'deviceCategory', 'estimatedCostUsd'],
          properties: {
            requesterName: baseProps.requesterName ?? {
              type: 'string',
              title: 'Requester full name',
              minLength: 2,
            },
            requesterEmail: {
              type: 'string',
              title: 'Requester email',
              format: 'email',
            },
            department: baseProps.department ?? {
              type: 'string',
              title: 'Department',
              enum: ['Engineering', 'Design', 'Data Science', 'Finance', 'Security', 'Operations'],
            },
            deviceCategory: baseProps.deviceCategory ?? {
              type: 'string',
              title: 'Device category',
              enum: ['Workstation Laptop', 'External Monitor', 'Specialized Peripheral', 'Mobile Test Device'],
            },
            estimatedCostUsd: baseProps.estimatedCostUsd ?? {
              type: 'number',
              title: 'Estimated cost (USD)',
              minimum: 1,
            },
          },
        },
        uiSchema: {
          requesterEmail: { 'ui:placeholder': 'name@northstar-ops.internal' },
          estimatedCostUsd: {
            'ui:help': 'Requests of $2,500 or more require cost center and VP approver details in Step 2.',
          },
        },
      },
      {
        id: 'justification-approvals',
        label: 'Justification & Approvals',
        description: 'Explain the business need. High-value exceptions reveal finance approval fields.',
        schema: {
          type: 'object',
          required: ['justification'],
          properties: {
            estimatedCostUsd: {
              type: 'number',
              title: 'Estimated cost (USD)',
              minimum: 1,
              readOnly: true,
            },
            justification: baseProps.justification ?? {
              type: 'string',
              title: 'Business justification',
              minLength: 15,
            },
          },
          allOf: [
            {
              if: {
                properties: { estimatedCostUsd: { minimum: 2500 } },
                required: ['estimatedCostUsd'],
              },
              then: {
                properties: {
                  costCenterCode: costCenterProp,
                  vpApproverEmail: vpApproverProp,
                },
                required: ['costCenterCode', 'vpApproverEmail'],
              },
            },
          ],
        },
        uiSchema: {
          ...baseUi,
          estimatedCostUsd: { 'ui:widget': 'hidden' },
          justification: { 'ui:widget': 'textarea', 'ui:options': { rows: 4 } },
          costCenterCode: { 'ui:placeholder': 'CC-4120' },
          vpApproverEmail: { 'ui:placeholder': 'vp.ops@northstar-ops.internal' },
        },
      },
    ];
  }

  if (templateKey === 'insurance-reimbursement') {
    const providerNpiProp: RJSFSchema = baseProps.providerNpi ?? {
      type: 'string',
      title: 'Provider NPI (10 digits)',
      pattern: '^\\d{10}$',
    };
    const diagnosisCodeProp: RJSFSchema = baseProps.diagnosisCode ?? {
      type: 'string',
      title: 'ICD-10 diagnosis code',
      pattern: '^[A-Z]\\d{2}(\\.\\d{1,2})?$',
    };

    return [
      {
        id: 'claimant-policy',
        label: 'Claimant & Policy',
        description: 'Provide policy details, service date, and reimbursement category.',
        schema: {
          type: 'object',
          required: ['claimantName', 'claimantEmail', 'policyNumber', 'claimType', 'serviceDate', 'claimAmountUsd'],
          properties: {
            claimantName: baseProps.claimantName ?? {
              type: 'string',
              title: 'Claimant full name',
              minLength: 2,
            },
            claimantEmail: {
              type: 'string',
              title: 'Claimant email',
              format: 'email',
            },
            policyNumber: baseProps.policyNumber ?? {
              type: 'string',
              title: 'Policy number',
              pattern: '^POL-\\d{6}$',
            },
            claimType: baseProps.claimType ?? {
              type: 'string',
              title: 'Claim type',
              enum: ['Medical', 'Dental', 'Vision', 'Travel'],
            },
            serviceDate: baseProps.serviceDate ?? {
              type: 'string',
              title: 'Date of service',
              format: 'date',
            },
            claimAmountUsd: baseProps.claimAmountUsd ?? {
              type: 'number',
              title: 'Claim amount (USD)',
              minimum: 1,
            },
          },
        },
        uiSchema: {
          claimantEmail: { 'ui:placeholder': 'name@northstar-ops.internal' },
          policyNumber: { 'ui:placeholder': 'POL-482910' },
          claimType: {
            'ui:help': 'Selecting Medical reveals required Provider NPI and Diagnosis Code fields in Step 2.',
          },
        },
      },
      {
        id: 'supporting-details',
        label: 'Supporting Details',
        description: 'Attach receipt references and conditional provider identifiers when required.',
        schema: {
          type: 'object',
          properties: {
            claimType: {
              type: 'string',
              title: 'Claim type',
              enum: ['Medical', 'Dental', 'Vision', 'Travel'],
            },
            receiptReference: baseProps.receiptReference ?? {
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
                properties: {
                  providerNpi: providerNpiProp,
                  diagnosisCode: diagnosisCodeProp,
                },
                required: ['providerNpi', 'diagnosisCode'],
              },
            },
          ],
        },
        uiSchema: {
          ...baseUi,
          claimType: { 'ui:widget': 'hidden' },
          providerNpi: { 'ui:placeholder': '1234567890' },
          diagnosisCode: { 'ui:placeholder': 'J06.9' },
          receiptReference: { 'ui:placeholder': 'RCP-2026-0091' },
        },
      },
    ];
  }

  if (templateKey === 'vendor-security-review') {
    const dataResidencyProp: RJSFSchema = baseProps.dataResidencyRegion ?? {
      type: 'string',
      title: 'Primary data residency region',
      enum: ['US-East', 'EU-Central', 'UK-South', 'AP-Southeast'],
    };
    const dpaSignedProp: RJSFSchema = baseProps.dpaSigned ?? {
      type: 'boolean',
      title: 'Data Processing Addendum (DPA) executed',
    };
    const encryptionProp: RJSFSchema = baseProps.encryptionStandard ?? {
      type: 'string',
      title: 'Encryption at rest standard',
    };

    return [
      {
        id: 'vendor-overview',
        label: 'Vendor Overview',
        description: 'Identify the vendor, sponsor contact, annual contract value, and certification status.',
        schema: {
          type: 'object',
          required: ['vendorName', 'requesterName', 'requesterEmail', 'vendorDomain', 'annualContractUsd', 'soc2Status'],
          properties: {
            vendorName: baseProps.vendorName ?? {
              type: 'string',
              title: 'Vendor legal name',
              minLength: 2,
            },
            requesterName: {
              type: 'string',
              title: 'Internal sponsor name',
              minLength: 2,
            },
            requesterEmail: {
              type: 'string',
              title: 'Internal sponsor email',
              format: 'email',
            },
            vendorDomain: baseProps.vendorDomain ?? {
              type: 'string',
              title: 'Primary domain',
              minLength: 4,
            },
            annualContractUsd: baseProps.annualContractUsd ?? {
              type: 'number',
              title: 'Annual contract value (USD)',
              minimum: 0,
            },
            soc2Status: baseProps.soc2Status ?? {
              type: 'string',
              title: 'SOC 2 Type II status',
              enum: ['Certified (current)', 'In audit', 'Not certified'],
            },
          },
        },
        uiSchema: {
          requesterEmail: { 'ui:placeholder': 'sponsor@northstar-ops.internal' },
          vendorDomain: { 'ui:placeholder': 'security.vendor.example' },
        },
      },
      {
        id: 'data-protection',
        label: 'Data Protection Controls',
        description: 'Declare PII handling to reveal residency, DPA, and encryption requirements.',
        schema: {
          type: 'object',
          required: ['handlesCustomerPii'],
          properties: {
            handlesCustomerPii: baseProps.handlesCustomerPii ?? {
              type: 'string',
              title: 'Processes customer PII?',
              enum: ['Yes', 'No'],
            },
          },
          allOf: [
            {
              if: {
                properties: { handlesCustomerPii: { const: 'Yes' } },
                required: ['handlesCustomerPii'],
              },
              then: {
                properties: {
                  dataResidencyRegion: dataResidencyProp,
                  dpaSigned: dpaSignedProp,
                  encryptionStandard: encryptionProp,
                },
                required: ['dataResidencyRegion', 'dpaSigned', 'encryptionStandard'],
              },
            },
          ],
        },
        uiSchema: {
          ...baseUi,
          encryptionStandard: { 'ui:placeholder': 'AES-256-GCM / TLS 1.3' },
        },
      },
    ];
  }

  // Fallback for future custom templates authored in Template Studio.
  return [
    {
      id: 'request-details',
      label: 'Request Details',
      description: 'Complete the schema-defined intake fields below.',
      schema: versionSchema as RJSFSchema,
      uiSchema: baseUi,
    },
  ];
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

export function buildCaseSubmissionRequest(
  templateKey: string,
  versionId: string,
  formData: Record<string, unknown>,
  templateName: string,
): CreateCaseRequest {
  if (templateKey === 'it-hardware-exception') {
    const category = asString(formData.deviceCategory, 'Hardware exception');
    return {
      templateKey,
      versionId,
      title: `${category} exception request`,
      applicantName: asString(formData.requesterName, 'Applicant'),
      applicantEmail: asString(formData.requesterEmail, 'applicant@northstar-ops.internal'),
      department: asString(formData.department, 'Operations'),
      amountUsd: asNumber(formData.estimatedCostUsd),
      data: formData,
    };
  }

  if (templateKey === 'insurance-reimbursement') {
    const claimType = asString(formData.claimType, 'General');
    return {
      templateKey,
      versionId,
      title: `${claimType} reimbursement claim`,
      applicantName: asString(formData.claimantName, 'Claimant'),
      applicantEmail: asString(formData.claimantEmail, 'claimant@northstar-ops.internal'),
      department: 'Benefits',
      amountUsd: asNumber(formData.claimAmountUsd),
      data: formData,
    };
  }

  if (templateKey === 'vendor-security-review') {
    const vendorName = asString(formData.vendorName, 'Vendor');
    return {
      templateKey,
      versionId,
      title: `${vendorName} — Security questionnaire`,
      applicantName: asString(formData.requesterName, 'Security Sponsor'),
      applicantEmail: asString(formData.requesterEmail, 'sponsor@northstar-ops.internal'),
      department: 'Security',
      amountUsd: asNumber(formData.annualContractUsd),
      data: formData,
    };
  }

  return {
    templateKey,
    versionId,
    title: `${templateName} submission`,
    applicantName: asString(formData.requesterName ?? formData.claimantName, 'Applicant'),
    applicantEmail: asString(
      formData.requesterEmail ?? formData.claimantEmail,
      'applicant@northstar-ops.internal',
    ),
    department: asString(formData.department, 'Operations'),
    amountUsd: null,
    data: formData,
  };
}

/**
 * Strips hidden conditional keys when their controlling branch is inactive so
 * submitted payloads never contain stale values from a previously visited branch.
 */
export function pruneInactiveConditionalFields(
  templateKey: string,
  formData: Record<string, unknown>,
): Record<string, unknown> {
  const next = { ...formData };

  if (templateKey === 'insurance-reimbursement' && next.claimType !== 'Medical') {
    delete next.providerNpi;
    delete next.diagnosisCode;
  }

  if (
    templateKey === 'it-hardware-exception' &&
    (typeof next.estimatedCostUsd !== 'number' || next.estimatedCostUsd < 2500)
  ) {
    delete next.costCenterCode;
    delete next.vpApproverEmail;
  }

  if (templateKey === 'vendor-security-review' && next.handlesCustomerPii !== 'Yes') {
    delete next.dataResidencyRegion;
    delete next.dpaSigned;
    delete next.encryptionStandard;
  }

  return next;
}
