export type FieldProvenance =
  | 'DEMO SAMPLE'
  | 'NEEDS VERIFICATION'
  | 'CAPTURED SOURCE'
  | 'UI_CONTROL_FILTERED';

export type SensitivityLevel =
  | 'RESTRICTED_PII'
  | 'SENSITIVE_DOCUMENT'
  | 'CONFIDENTIAL_COMPANY'
  | 'STANDARD_APPLICATION'
  | 'SYSTEM_EXCLUDED';

export type CollectionChannelPolicy =
  | 'WHATSAPP_OR_WEB_FORM'
  | 'SECURE_FORM_ONLY'
  | 'CA_PORTAL_ONLY'
  | 'EXCLUDED_UI';

export interface FieldChannelMetadata {
  sensitivityLevel: SensitivityLevel;
  collectionChannel: CollectionChannelPolicy;
  requiresSecureForm: boolean;
  requiresDocument: boolean;
  requiresCustomerConsent: boolean;
  requiresCustomerApproval: boolean;
  maskingStrategy: string;
  encryptionRequired: boolean;
  retentionPolicy: string;
  accessRole: string;
  verificationPolicy: string;
}

export interface FieldCatalogItem {
  id: string;
  applicationId: string;
  mcaFieldId: string;
  internalFieldKey: string;
  formCode: 'SPICe+ Part A' | 'SPICe+ Part B' | 'Linked Form';
  section: string;
  label: string;
  fieldType: string;
  snapshotRequired: boolean;
  snapshotVisible: boolean;
  options?: string[];
  conditionalDependency?: string;
  collectionSource: 'WhatsApp' | 'Secure Web Form' | 'AI OCR' | 'CA Entry' | 'Filtered (UI)';
  currentValue: string;
  validationStatus: 'PASSED' | 'FAILED' | 'NEEDS_REVIEW' | 'PENDING' | 'IGNORED_UI';
  validationRule: string;
  dbStatus: 'SAVED_PG' | 'PENDING_WRITE' | 'NOT_STORED';
  provenance: FieldProvenance;
  nextStep: string;
  channelMeta?: FieldChannelMetadata;
}

export function resolveFieldChannelMeta(item: FieldCatalogItem): FieldChannelMetadata {
  if (item.channelMeta) return item.channelMeta;
  if (item.provenance === 'UI_CONTROL_FILTERED') {
    return {
      sensitivityLevel: 'SYSTEM_EXCLUDED',
      collectionChannel: 'EXCLUDED_UI',
      requiresSecureForm: false,
      requiresDocument: false,
      requiresCustomerConsent: false,
      requiresCustomerApproval: false,
      maskingStrategy: 'Not collected',
      encryptionRequired: false,
      retentionPolicy: '0 days (Stripped by deduplicator)',
      accessRole: 'None',
      verificationPolicy: 'Ignored DOM element',
    };
  }
  const key = item.internalFieldKey.toLowerCase();
  if (key.includes('pan') || key.includes('aadhaar')) {
    return {
      sensitivityLevel: 'RESTRICTED_PII',
      collectionChannel: 'SECURE_FORM_ONLY',
      requiresSecureForm: true,
      requiresDocument: true,
      requiresCustomerConsent: true,
      requiresCustomerApproval: true,
      maskingStrategy: key.includes('aadhaar')
        ? 'Display permitted last 4 digits only (XXXX XXXX 1234)'
        : 'Hide leading characters, reveal permitted trailing characters only (XXXXX1234X)',
      encryptionRequired: true,
      retentionPolicy: 'Encrypted Vault + statutory incorporation window',
      accessRole: 'Restricted (Authorized CA + Vault Service)',
      verificationPolicy: 'Customer intent confirmation + CA verification',
    };
  }
  if (key.includes('address_proof') || key.includes('legal_name')) {
    return {
      sensitivityLevel: 'SENSITIVE_DOCUMENT',
      collectionChannel: key.includes('legal_name') ? 'WHATSAPP_OR_WEB_FORM' : 'SECURE_FORM_ONLY',
      requiresSecureForm: !key.includes('legal_name'),
      requiresDocument: true,
      requiresCustomerConsent: true,
      requiresCustomerApproval: true,
      maskingStrategy: 'No masking needed after consent; document URI protected',
      encryptionRequired: true,
      retentionPolicy: 'Encrypted Object Storage',
      accessRole: 'Customer + Assigned CA',
      verificationPolicy: 'Required customer confirmation + CA cross-check',
    };
  }
  if (item.collectionSource === 'CA Entry') {
    return {
      sensitivityLevel: 'CONFIDENTIAL_COMPANY',
      collectionChannel: 'CA_PORTAL_ONLY',
      requiresSecureForm: false,
      requiresDocument: false,
      requiresCustomerConsent: true,
      requiresCustomerApproval: false,
      maskingStrategy: 'Standard tenant RBAC isolation',
      encryptionRequired: false,
      retentionPolicy: '7 years audit compliance (Proposed)',
      accessRole: 'Assigned CA + Operations',
      verificationPolicy: 'CA professional verification prior to Part B lock',
    };
  }
  return {
    sensitivityLevel: 'STANDARD_APPLICATION',
    collectionChannel: 'WHATSAPP_OR_WEB_FORM',
    requiresSecureForm: false,
    requiresDocument: false,
    requiresCustomerConsent: true,
    requiresCustomerApproval: false,
    maskingStrategy: 'Non-sensitive application text',
    encryptionRequired: false,
    retentionPolicy: 'Application lifecycle retention',
    accessRole: 'Customer + Assigned CA + Workflow Engine',
    verificationPolicy: 'Format validation + CA review before MCA prep',
  };
}

export const INITIAL_FIELD_CATALOG: FieldCatalogItem[] = [
  // PART A REPRESENTATIVE FIELDS
  {
    id: 'f-pa-1',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTA_TYPE_OF_COMPANY [Needs Verification]',
    internalFieldKey: 'company.type',
    formCode: 'SPICe+ Part A',
    section: 'Company Classification',
    label: 'Type of Company',
    fieldType: 'select',
    snapshotRequired: true,
    snapshotVisible: true,
    options: ['New Company (Others)', 'Producer Company', 'Section 8 Company', 'IFSC Company', 'Nidhi Company'],
    collectionSource: 'CA Entry',
    currentValue: 'New Company (Others)',
    validationStatus: 'PASSED',
    validationRule: 'Allowed MCA dropdown enum value',
    dbStatus: 'SAVED_PG',
    provenance: 'NEEDS VERIFICATION',
    nextStep: 'Determines Part B conditional schema rules',
  },
  {
    id: 'f-pa-2',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTA_CLASS_OF_COMPANY [Needs Verification]',
    internalFieldKey: 'company.class',
    formCode: 'SPICe+ Part A',
    section: 'Company Classification',
    label: 'Class of Company',
    fieldType: 'select',
    snapshotRequired: true,
    snapshotVisible: true,
    options: ['Private', 'Public', 'One Person Company'],
    collectionSource: 'CA Entry',
    currentValue: 'Private',
    validationStatus: 'PASSED',
    validationRule: 'Private requires >=2 directors & subscribers',
    dbStatus: 'SAVED_PG',
    provenance: 'NEEDS VERIFICATION',
    nextStep: 'Skips OPC Nominee (INC-3) section in Part B',
  },
  {
    id: 'f-pa-3',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTA_PROPOSED_NAME_1 [Needs Verification]',
    internalFieldKey: 'company.proposed_name_1',
    formCode: 'SPICe+ Part A',
    section: 'Proposed Company Names',
    label: 'Particulars of Proposed Name (Option 1)',
    fieldType: 'text',
    snapshotRequired: true,
    snapshotVisible: true,
    collectionSource: 'WhatsApp',
    currentValue: 'ABC TECHNOLOGIES PRIVATE LIMITED',
    validationStatus: 'PASSED',
    validationRule: 'Must end with Private Limited + Name/Trademark similarity pre-check',
    dbStatus: 'SAVED_PG',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Run MCA Company DB & IP India Trademark Check',
  },
  {
    id: 'f-pa-4',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTA_BUSINESS_ACTIVITY [Needs Verification]',
    internalFieldKey: 'company.business_activity',
    formCode: 'SPICe+ Part A',
    section: 'Business Activity & Industry Subclass',
    label: 'Main Division & Industrial Activity Description',
    fieldType: 'textarea',
    snapshotRequired: true,
    snapshotVisible: true,
    collectionSource: 'WhatsApp',
    currentValue: 'Enterprise workflow automation and software consultancy services',
    validationStatus: 'PASSED',
    validationRule: 'Aligned with NIC 2008 5-digit Sub-Class',
    dbStatus: 'SAVED_PG',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Map to Primary NIC Code selection',
  },
  {
    id: 'f-pa-5',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTA_NIC_PRIMARY_CHECK [Needs Verification]',
    internalFieldKey: 'company.nic_primary_code',
    formCode: 'SPICe+ Part A',
    section: 'NIC Code Selection',
    label: 'NIC 2008 Code (Check Flag = Primary NIC)',
    fieldType: 'checkbox + select',
    snapshotRequired: true,
    snapshotVisible: true,
    options: ['62013 - Computer programming & consultancy [Check = Primary]', '62099 - Other IT service activities'],
    conditionalDependency: 'Exactly 1 selected NIC row marked Check becomes Primary NIC; duplicate codes trigger warning',
    collectionSource: 'CA Entry',
    currentValue: '62013 (Primary = Check)',
    validationStatus: 'PASSED',
    validationRule: 'No duplicate NIC codes; exactly 1 row marked Check',
    dbStatus: 'SAVED_PG',
    provenance: 'NEEDS VERIFICATION',
    nextStep: 'Include in Part A Auto Check package',
  },
  // PART B REPRESENTATIVE FIELDS
  {
    id: 'f-pb-1',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_AUTHORIZED_CAPITAL [Needs Verification]',
    internalFieldKey: 'company.authorized_capital_inr',
    formCode: 'SPICe+ Part B',
    section: 'Structure and Capital Details',
    label: 'Total Authorized Share Capital (INR)',
    fieldType: 'number',
    snapshotRequired: true,
    snapshotVisible: true,
    collectionSource: 'Secure Web Form',
    currentValue: '100000',
    validationStatus: 'PASSED',
    validationRule: 'Authorized Capital >= Total Subscribed Capital across subscribers',
    dbStatus: 'SAVED_PG',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Cross-check against INC-33 e-MOA capital clause',
  },
  {
    id: 'f-pb-2',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_REG_OFFICE_ADDR [Needs Verification]',
    internalFieldKey: 'company.registered_address',
    formCode: 'SPICe+ Part B',
    section: 'Company Address',
    label: 'Registered Office Correspondence Address & PIN',
    fieldType: 'text',
    snapshotRequired: true,
    snapshotVisible: true,
    collectionSource: 'Secure Web Form',
    currentValue: '42 Indiranagar 100ft Rd, Bengaluru, KA 560038',
    validationStatus: 'NEEDS_REVIEW',
    validationRule: '6-digit PIN + State/ROC match + Utility bill consistency check',
    dbStatus: 'SAVED_PG',
    provenance: 'DEMO SAMPLE',
    nextStep: 'CA cross-check against Electricity Bill OCR',
  },
  {
    id: 'f-pb-3',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_OFFICE_UTILITY_DOC [Needs Verification]',
    internalFieldKey: 'company.address_proof_doc',
    formCode: 'SPICe+ Part B',
    section: 'Office Address Proofs',
    label: 'Utility Bill (Electricity / Gas / Telephone <= 2 months)',
    fieldType: 'file',
    snapshotRequired: true,
    snapshotVisible: true,
    collectionSource: 'AI OCR',
    currentValue: 's3://vault/SPC-2026-00125/utility_bill.pdf',
    validationStatus: 'PASSED',
    validationRule: 'Bill date within 60 days + PDF <= 2MB for MCA attachment slot',
    dbStatus: 'SAVED_PG',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Attach to Part B Office Proof slot',
  },
  {
    id: 'f-pb-4',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_SUB_DIR_NAME_0 [Needs Verification]',
    internalFieldKey: 'person[0].legal_name',
    formCode: 'SPICe+ Part B',
    section: 'Subscribers & Directors',
    label: 'Subscriber-cum-Director 1 Full Legal Name (As per PAN)',
    fieldType: 'text',
    snapshotRequired: true,
    snapshotVisible: true,
    collectionSource: 'AI OCR',
    currentValue: 'ARUN KUMAR',
    validationStatus: 'PASSED',
    validationRule: 'Exact match across PAN OCR, Aadhaar masked extract, and Web Form',
    dbStatus: 'SAVED_PG',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Mapped to Part B Dir[0] + INC-9 Declaration',
  },
  {
    id: 'f-pb-5',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_SUB_DIR_PAN_0 [Needs Verification]',
    internalFieldKey: 'person[0].pan_number',
    formCode: 'SPICe+ Part B',
    section: 'Identity and Residential Proofs',
    label: 'Director 1 Income Tax PAN (Masked outside Vault)',
    fieldType: 'text',
    snapshotRequired: true,
    snapshotVisible: true,
    collectionSource: 'AI OCR',
    currentValue: 'XXXXX1234X (Masked Demo)',
    validationStatus: 'PASSED',
    validationRule: 'Regex ^[A-Z]{5}[0-9]{4}[A-Z]$; masked in UI, logs, and WhatsApp',
    dbStatus: 'SAVED_PG',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Customer approved masked preview -> Vault ref passed to CA review',
    channelMeta: {
      sensitivityLevel: 'RESTRICTED_PII',
      collectionChannel: 'SECURE_FORM_ONLY',
      requiresSecureForm: true,
      requiresDocument: true,
      requiresCustomerConsent: true,
      requiresCustomerApproval: true,
      maskingStrategy: 'Hide leading characters, reveal only permitted trailing characters (XXXXX1234X)',
      encryptionRequired: true,
      retentionPolicy: 'Encrypted Vault + statutory incorporation lifecycle',
      accessRole: 'Restricted (Authorized CA + Vault KMS only)',
      verificationPolicy: 'Customer masked approval (intent only) + CA check',
    },
  },
  {
    id: 'f-pb-5b',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_DIR_RES_PROOF_0 [Needs Verification]',
    internalFieldKey: 'person[0].aadhaar_number',
    formCode: 'SPICe+ Part B',
    section: 'Identity and Residential Proofs',
    label: 'Director 1 Aadhaar Number (Last 4 Digits Masked Preview)',
    fieldType: 'file + encrypted text',
    snapshotRequired: false,
    snapshotVisible: true,
    conditionalDependency: 'Collected when chosen as identity/residential proof on Secure Form; never via WhatsApp',
    collectionSource: 'AI OCR',
    currentValue: 'XXXX XXXX 1234 (Masked Demo)',
    validationStatus: 'PASSED',
    validationRule: '12-digit numeric check; raw number encrypted in Vault & banned from WhatsApp/logs',
    dbStatus: 'SAVED_PG',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Masked preview confirmed by customer; Vault reference linked',
    channelMeta: {
      sensitivityLevel: 'RESTRICTED_PII',
      collectionChannel: 'SECURE_FORM_ONLY',
      requiresSecureForm: true,
      requiresDocument: true,
      requiresCustomerConsent: true,
      requiresCustomerApproval: true,
      maskingStrategy: 'Display permitted last four digits only (XXXX XXXX 1234)',
      encryptionRequired: true,
      retentionPolicy: 'Encrypted Vault + redacted post-filing schedule',
      accessRole: 'Restricted (Vault KMS + Authorized CA)',
      verificationPolicy: 'Customer masked confirmation + CA document check',
    },
  },
  {
    id: 'f-pb-6',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_SUB_DIR_DOB_0 [Needs Verification]',
    internalFieldKey: 'person[0].date_of_birth',
    formCode: 'SPICe+ Part B',
    section: 'Directors',
    label: 'Director 1 Date of Birth',
    fieldType: 'date',
    snapshotRequired: true,
    snapshotVisible: true,
    collectionSource: 'AI OCR',
    currentValue: '1991-04-18',
    validationStatus: 'PASSED',
    validationRule: 'Valid YYYY-MM-DD date and age >= 18 years',
    dbStatus: 'SAVED_PG',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Stored & mapped cleanly',
  },
  {
    id: 'f-pb-7',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_DIR_HAS_DIN_0 [Needs Verification]',
    internalFieldKey: 'person[0].din_number',
    formCode: 'SPICe+ Part B',
    section: 'DIN-Related Categories',
    label: 'Existing DIN (Conditional on Having Valid DIN = Yes)',
    fieldType: 'text',
    snapshotRequired: false,
    snapshotVisible: false,
    conditionalDependency: 'Visible & required ONLY when holds_valid_din == Yes',
    collectionSource: 'Secure Web Form',
    currentValue: 'Not Applicable (Applying for New DIN via Part B)',
    validationStatus: 'PASSED',
    validationRule: '8-digit numeric DIN if holds_valid_din == Yes',
    dbStatus: 'SAVED_PG',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Skipped DIN field; triggers new DIN allotment block',
  },
  {
    id: 'f-pb-8',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_OPC_NOMINEE_NAME [Needs Verification]',
    internalFieldKey: 'opc.nominee_name',
    formCode: 'SPICe+ Part B',
    section: 'OPC Nominee Details',
    label: 'OPC Nominee Full Name',
    fieldType: 'text',
    snapshotRequired: false,
    snapshotVisible: false,
    conditionalDependency: 'Required ONLY when company.class == One Person Company',
    collectionSource: 'Filtered (UI)',
    currentValue: 'Not Applicable (Private Limited Company)',
    validationStatus: 'PASSED',
    validationRule: 'Skipped for non-OPC applications',
    dbStatus: 'NOT_STORED',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Excluded from customer questions',
  },
  {
    id: 'f-pb-9',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_STAMP_DUTY_STATE [Needs Verification]',
    internalFieldKey: 'company.stamp_duty_state',
    formCode: 'SPICe+ Part B',
    section: 'Stamp Duty Particulars',
    label: 'State for Electronic Stamp Duty Payment',
    fieldType: 'select',
    snapshotRequired: true,
    snapshotVisible: true,
    options: ['Karnataka', 'Maharashtra', 'Delhi', 'Tamil Nadu', 'Telangana'],
    collectionSource: 'CA Entry',
    currentValue: 'Karnataka',
    validationStatus: 'PASSED',
    validationRule: 'Must match Registered Office State',
    dbStatus: 'SAVED_PG',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Calculate MOA/AOA/Form stamp duty fees',
  },
  {
    id: 'f-pb-10',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_TAN_AREA_CODE [Needs Verification]',
    internalFieldKey: 'company.tan_ao_code',
    formCode: 'SPICe+ Part B',
    section: 'PAN/TAN Information',
    label: 'Income Tax PAN/TAN Area & AO Code',
    fieldType: 'text',
    snapshotRequired: true,
    snapshotVisible: true,
    collectionSource: 'CA Entry',
    currentValue: 'BLR / W / 102 / 1',
    validationStatus: 'PENDING',
    validationRule: 'Valid jurisdiction code matching Bengaluru PIN',
    dbStatus: 'PENDING_WRITE',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Awaiting CA confirmation before Part B lock',
  },
  {
    id: 'f-pb-11',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'PARTB_CA_DECLARATION_MEMB [Needs Verification]',
    internalFieldKey: 'professional.ca_membership_no',
    formCode: 'SPICe+ Part B',
    section: 'Declaration & Professional Certification',
    label: 'Certifying CA Membership Number & COP',
    fieldType: 'text',
    snapshotRequired: true,
    snapshotVisible: true,
    collectionSource: 'CA Entry',
    currentValue: 'Pending CA Final Verification',
    validationStatus: 'PENDING',
    validationRule: '6-digit ICAI membership number verified prior to DSC affixation',
    dbStatus: 'PENDING_WRITE',
    provenance: 'DEMO SAMPLE',
    nextStep: 'Completed at CA Final Review stage',
  },
  // DEDUPLICATED / FILTERED UI CONTROL EXAMPLE
  {
    id: 'f-ui-1',
    applicationId: 'SPC-2026-00125',
    mcaFieldId: 'guideContainer-rootPanel-navigation-nextBtn___',
    internalFieldKey: 'system.ui_navigation_next',
    formCode: 'SPICe+ Part B',
    section: 'System & Layout Controls (Excluded)',
    label: 'DOM Button: Save & Continue Next Panel',
    fieldType: 'button (hidden/system)',
    snapshotRequired: false,
    snapshotVisible: false,
    collectionSource: 'Filtered (UI)',
    currentValue: 'Excluded from Customer Questions',
    validationStatus: 'IGNORED_UI',
    validationRule: 'Deduplicator strips layout containers, buttons, and hidden DOM artifacts',
    dbStatus: 'NOT_STORED',
    provenance: 'UI_CONTROL_FILTERED',
    nextStep: 'Never sent to WhatsApp or Web Form',
  },
];

/**
 * Parses uploaded mca-page-fields.json and/or spice+partb.txt files directly in browser,
 * deduplicating repeated DOM components and excluding buttons/hidden/layout elements.
 */
export function parseUploadedMcaSources(
  jsonContent: string | null,
  partBTextContent: string | null
): FieldCatalogItem[] {
  const parsed: FieldCatalogItem[] = [];
  const seenKeys = new Set<string>();

  const isSystemUiElement = (type: string, label: string, id: string) => {
    const t = type.toLowerCase();
    const l = label.toLowerCase();
    const i = id.toLowerCase();
    return (
      t.includes('button') ||
      t.includes('panel') ||
      t.includes('toolbar') ||
      t.includes('hidden') ||
      l === 'next' ||
      l === 'back' ||
      l === 'save' ||
      i.includes('toolbar') ||
      i.includes('btn')
    );
  };

  if (jsonContent) {
    try {
      const raw = JSON.parse(jsonContent) as unknown;
      const arr = Array.isArray(raw)
        ? raw
        : typeof raw === 'object' && raw !== null && Array.isArray((raw as Record<string, unknown>).fields)
        ? ((raw as Record<string, unknown>).fields as unknown[])
        : [];

      arr.forEach((entry, idx) => {
        if (typeof entry !== 'object' || entry === null) return;
        const rec = entry as Record<string, unknown>;
        const mcaId = String(rec.id ?? rec.fieldId ?? rec.name ?? `CAPTURED_${idx}`);
        const label = String(rec.label ?? rec.title ?? rec.name ?? mcaId);
        const type = String(rec.type ?? rec.fieldType ?? 'text');
        const section = String(rec.section ?? rec.panel ?? 'Captured Section');
        const dedupKey = `${section}::${label.toLowerCase()}::${type.toLowerCase()}`;
        if (seenKeys.has(dedupKey)) return;
        seenKeys.add(dedupKey);

        const isUi = isSystemUiElement(type, label, mcaId);
        const formCode: FieldCatalogItem['formCode'] = section.toLowerCase().includes('part a')
          ? 'SPICe+ Part A'
          : 'SPICe+ Part B';

        parsed.push({
          id: `up-json-${idx}`,
          applicationId: 'SPC-2026-00125',
          mcaFieldId: mcaId,
          internalFieldKey: isUi
            ? `system.ui_${idx}`
            : `${formCode === 'SPICe+ Part A' ? 'parta' : 'partb'}.${label
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '_')
                .replace(/^_|_$/g, '')
                .slice(0, 36)}`,
          formCode,
          section,
          label,
          fieldType: type,
          snapshotRequired: Boolean(rec.required ?? rec.mandatory),
          snapshotVisible: rec.visible !== false,
          options: Array.isArray(rec.options) ? rec.options.map(String) : undefined,
          collectionSource: isUi ? 'Filtered (UI)' : 'Secure Web Form',
          currentValue: isUi ? 'Excluded UI Element' : 'Awaiting Intake (Demo)',
          validationStatus: isUi ? 'IGNORED_UI' : 'PENDING',
          validationRule: isUi ? 'Filtered out by DOM deduplicator' : 'Parsed from captured snapshot (Needs Conditional Verification)',
          dbStatus: isUi ? 'NOT_STORED' : 'PENDING_WRITE',
          provenance: isUi ? 'UI_CONTROL_FILTERED' : 'CAPTURED SOURCE',
          nextStep: isUi ? 'Ignored' : 'Verify mapping & assign collection channel',
        });
      });
    } catch {
      // Ignore malformed JSON gracefully
    }
  }

  if (partBTextContent) {
    const lines = partBTextContent
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 2);
    lines.forEach((line, idx) => {
      const clean = line.replace(/^[-*\d.)\s]+/, '').trim();
      if (!clean || seenKeys.has(`txt::${clean.toLowerCase()}`)) return;
      seenKeys.add(`txt::${clean.toLowerCase()}`);
      parsed.push({
        id: `up-txt-${idx}`,
        applicationId: 'SPC-2026-00125',
        mcaFieldId: `PARTB_TXT_LINE_${idx + 1} [Needs Verification]`,
        internalFieldKey: `partb.${clean
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '')
          .slice(0, 36)}`,
        formCode: 'SPICe+ Part B',
        section: 'Parsed Part B Text Capture',
        label: clean,
        fieldType: 'text',
        snapshotRequired: true,
        snapshotVisible: true,
        collectionSource: 'Secure Web Form',
        currentValue: 'Awaiting Intake (Demo)',
        validationStatus: 'PENDING',
        validationRule: 'Parsed from uploaded spice+partb.txt',
        dbStatus: 'PENDING_WRITE',
        provenance: 'CAPTURED SOURCE',
        nextStep: 'Verify conditional applicability & official ID',
      });
    });
  }

  return parsed;
}

export interface ValidationLayerSpec {
  layerNumber: number;
  name: string;
  inputSample: string;
  rule: string;
  output: string;
  result: 'PASSED' | 'FAILED' | 'NEEDS_REVIEW';
  failureReasonExample: string;
}

export const VALIDATION_LAYERS: ValidationLayerSpec[] = [
  {
    layerNumber: 1,
    name: 'Required-Field Validation',
    inputSample: 'company.proposed_name_1 = "ABC TECHNOLOGIES PRIVATE LIMITED"',
    rule: 'Field marked mandatory under Private Limited rule profile must be non-empty',
    output: 'Non-empty string verified',
    result: 'PASSED',
    failureReasonExample: 'Blocks submission when a required active key is NULL or whitespace.',
  },
  {
    layerNumber: 2,
    name: 'Field Format Validation',
    inputSample: 'person[0].pan_masked = "ABCDE****F" · person[0].date_of_birth = "1991-04-18"',
    rule: 'PAN matches ^[A-Z]{5}[0-9]{4}[A-Z]$; DOB valid date & age >= 18',
    output: 'PAN regex + Age 35 check passed',
    result: 'PASSED',
    failureReasonExample: 'Rejects malformed PAN or minor DOB (< 18 years for director).',
  },
  {
    layerNumber: 3,
    name: 'Dropdown & Allowed-Value Validation',
    inputSample: 'company.class = "Private" · company.stamp_duty_state = "Karnataka"',
    rule: 'Value must belong to official MCA allowed options snapshot',
    output: 'Allowed enum value confirmed',
    result: 'PASSED',
    failureReasonExample: 'Blocks arbitrary text sent into strict dropdown codes.',
  },
  {
    layerNumber: 4,
    name: 'Cross-Field Validation',
    inputSample: 'authorized_capital = 100000 · subscribed_capital = 100000',
    rule: 'Authorized Share Capital >= sum(all subscriber share allocations) & Stamp State == Office State',
    output: 'Capital balance 100% matched',
    result: 'PASSED',
    failureReasonExample: 'Fails if subscriber shares exceed authorized share capital.',
  },
  {
    layerNumber: 5,
    name: 'Cross-Document Consistency Validation',
    inputSample: 'PAN Name "ARUN KUMAR" vs Office Utility Bill Addr "42 Indiranagar 100ft Rd"',
    rule: 'Name on PAN must match Aadhaar/Passport; Office address must match utility bill <= 2 months old',
    output: 'Address minor landmark abbreviation flagged for CA review',
    result: 'NEEDS_REVIEW',
    failureReasonExample: 'Flags spelling mismatch ("ARUN KUMAR" vs "ARUN KUMARR") instead of guessing.',
  },
  {
    layerNumber: 6,
    name: 'Conditional Requirement Validation',
    inputSample: 'company.class = "Private" · person[0].holds_valid_din = false',
    rule: 'Skip OPC Nominee (INC-3); require Identity + Residential Proofs since DIN is new',
    output: 'Conditional branch verified',
    result: 'PASSED',
    failureReasonExample: 'Requires 8-digit DIN if holds_valid_din = true; blocks missing proof otherwise.',
  },
  {
    layerNumber: 7,
    name: 'Business-Rule Validation',
    inputSample: 'NIC = 62013 [Check=Primary], 62099 [Secondary]',
    rule: 'Exactly 1 NIC marked Check as Primary; zero duplicate NIC codes; min 2 directors for Private Ltd',
    output: 'Primary NIC & 2-director threshold satisfied',
    result: 'PASSED',
    failureReasonExample: 'Warns immediately on duplicate NIC entries or missing primary Check.',
  },
  {
    layerNumber: 8,
    name: 'MCA Field-Mapping Validation',
    inputSample: 'person[0].legal_name -> PARTB_SUB_DIR_NAME_0',
    rule: 'Every internal_field_key must resolve to a verified MCA target slot before form generation',
    output: '15 mapped · 1 CA field pending',
    result: 'NEEDS_REVIEW',
    failureReasonExample: 'Blocks unverified mappings cleanly and sends to developer verification.',
  },
  {
    layerNumber: 9,
    name: 'Final Review Validation',
    inputSample: 'SPC-2026-00125 full Part A + Part B + Linked Forms',
    rule: 'Zero FAILED checks; all NEEDS_REVIEW items signed off by CA before MCA portal login',
    output: 'Awaiting final CA sign-off on TAN AO Code',
    result: 'NEEDS_REVIEW',
    failureReasonExample: 'Prevents premature portal submission while any review task remains open.',
  },
];

export interface PgTableSpec {
  table: string;
  purpose: string;
  columns: string[];
  sampleRecords: {
    applicationId: string;
    mcaFieldId: string;
    internalFieldKey: string;
    fieldValue: string;
    source: string;
    validationStatus: string;
    updatedAt: string;
  }[];
}

export const PG_TABLES: PgTableSpec[] = [
  {
    table: 'customers',
    purpose: 'Stores tenant-scoped customer master profiles and masked contact details.',
    columns: ['id', 'tenant_id', 'full_name', 'phone_masked', 'email', 'created_at'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'N/A (Customer Master)', internalFieldKey: 'customer.full_name', fieldValue: 'Arun Kumar (+91 98*** **410)', source: 'CA Entry', validationStatus: 'PASSED', updatedAt: '10:00:12 (Demo)' },
    ],
  },
  {
    table: 'applications',
    purpose: 'Master SPICe+ incorporation record keyed by human-readable Application ID.',
    columns: ['application_id', 'customer_id', 'company_type', 'proposed_name', 'stage', 'assigned_ca'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTA_PROPOSED_NAME_1', internalFieldKey: 'company.proposed_name_1', fieldValue: 'ABC TECHNOLOGIES PRIVATE LIMITED', source: 'WhatsApp', validationStatus: 'PASSED', updatedAt: '10:06:18 (Demo)' },
    ],
  },
  {
    table: 'application_parties',
    purpose: 'Links repeating subscribers, directors, and conditional OPC nominees to an Application ID.',
    columns: ['party_id', 'application_id', 'role', 'holds_din', 'share_count'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_SUB_DIR_NAME_0', internalFieldKey: 'person[0].legal_name', fieldValue: 'ARUN KUMAR (Subscriber-cum-Director)', source: 'AI OCR', validationStatus: 'PASSED', updatedAt: '10:11:04 (Demo)' },
    ],
  },
  {
    table: 'field_registry',
    purpose: 'Proposed normalized catalog linking official captured mca_field_id with internal_field_key.',
    columns: ['internal_field_key', 'mca_field_id', 'form_code', 'section', 'snapshot_required', 'provenance'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTA_NIC_PRIMARY_CHECK', internalFieldKey: 'company.nic_primary_code', fieldValue: '62013 (Check = Primary)', source: 'CA Entry', validationStatus: 'PASSED', updatedAt: '10:03:00 (Demo)' },
    ],
  },
  {
    table: 'application_field_values',
    purpose: 'Versioned field values linked to application_id, internal_field_key, and mca_field_id.',
    columns: ['id', 'application_id', 'internal_field_key', 'mca_field_id', 'version', 'value', 'source', 'validation_status'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_REG_OFFICE_ADDR', internalFieldKey: 'company.registered_address', fieldValue: '42 Indiranagar 100ft Rd, Bengaluru 560038 (v2)', source: 'Secure Web Form', validationStatus: 'NEEDS_REVIEW', updatedAt: '10:12:00 (Demo)' },
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_SUB_DIR_PAN_0', internalFieldKey: 'person[0].pan_masked', fieldValue: 'ABCDE****F (Masked)', source: 'AI OCR', validationStatus: 'PASSED', updatedAt: '10:11:04 (Demo)' },
    ],
  },
  {
    table: 'documents',
    purpose: 'Metadata for uploaded PDF/JPG documents stored separately in encrypted Object Storage.',
    columns: ['document_id', 'application_id', 'party_id', 'category', 'storage_uri', 'upload_source'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_OFFICE_UTILITY_DOC', internalFieldKey: 'company.address_proof_doc', fieldValue: 's3://vault/SPC-2026-00125/utility_bill.pdf', source: 'Upload Portal', validationStatus: 'PASSED', updatedAt: '10:09:15 (Demo)' },
    ],
  },
  {
    table: 'document_extractions',
    purpose: 'Stores OCR text snippets, AI structured JSON, confidence scores, and extraction attempts.',
    columns: ['extraction_id', 'document_id', 'application_id', 'status', 'confidence', 'attempt_no'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_SUB_DIR_NAME_0', internalFieldKey: 'person[0].legal_name', fieldValue: 'ARUN KUMAR (96% confidence)', source: 'AI OCR', validationStatus: 'PASSED', updatedAt: '10:11:04 (Demo)' },
    ],
  },
  {
    table: 'validation_results',
    purpose: 'Stores 9-layer validation rule pass/fail logs without mutating submitted raw values.',
    columns: ['validation_id', 'application_id', 'internal_field_key', 'layer', 'result', 'reason'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_SUB_DIR_DOB_0', internalFieldKey: 'person[0].date_of_birth', fieldValue: '1991-04-18 (Age 35 >= 18)', source: 'Validation Engine', validationStatus: 'PASSED', updatedAt: '10:11:05 (Demo)' },
    ],
  },
  {
    table: 'workflow_runs',
    purpose: 'Tracks end-to-end execution runs (Custom Code or n8n) for each Application ID.',
    columns: ['run_id', 'application_id', 'engine_mode', 'current_stage', 'status'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'N/A (Run State)', internalFieldKey: 'workflow.run_9941', fieldValue: 'RUNNING · CA Review Stage', source: 'Orchestrator', validationStatus: 'PASSED', updatedAt: '10:15:00 (Demo)' },
    ],
  },
  {
    table: 'workflow_events',
    purpose: 'Append-only domain event stream driving real-time SSE/WebSocket visualizers.',
    columns: ['event_id', 'run_id', 'application_id', 'event_type', 'payload_summary', 'emitted_at'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'N/A (Event)', internalFieldKey: 'event.ai_extraction_completed', fieldValue: 'PAN extracted (96%) -> queued CA review', source: 'Event Publisher', validationStatus: 'PASSED', updatedAt: '10:11:06 (Demo)' },
    ],
  },
  {
    table: 'ca_reviews',
    purpose: 'Records Chartered Accountant field-level approvals, rejections, and reviewer identity.',
    columns: ['review_id', 'application_id', 'internal_field_key', 'decision', 'reviewer_id', 'notes'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_SUB_DIR_NAME_0', internalFieldKey: 'person[0].legal_name', fieldValue: 'APPROVED by CA Meera Nair', source: 'CA Review', validationStatus: 'PASSED', updatedAt: '10:15:20 (Demo)' },
    ],
  },
  {
    table: 'correction_requests',
    purpose: 'Tracks customer correction prompts or new document requests triggered by CA review.',
    columns: ['request_id', 'application_id', 'internal_field_key', 'channel', 'status', 'reason'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_REG_OFFICE_ADDR', internalFieldKey: 'company.registered_address', fieldValue: 'Clarify suite landmark vs utility bill', source: 'CA Correction', validationStatus: 'NEEDS_REVIEW', updatedAt: '10:15:45 (Demo)' },
    ],
  },
  {
    table: 'audit_logs',
    purpose: 'Immutable compliance log capturing every view, field version change, and approval.',
    columns: ['audit_id', 'application_id', 'actor', 'action', 'previous_value', 'new_value', 'timestamp'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_SUB_DIR_NAME_0', internalFieldKey: 'person[0].legal_name', fieldValue: 'v1 -> CA Approved (History Preserved)', source: 'Audit Logger', validationStatus: 'PASSED', updatedAt: '10:15:21 (Demo)' },
    ],
  },
  {
    table: 'consent_records',
    purpose: 'Proposed table capturing explicit customer privacy consent before consent-dependent personal data collection.',
    columns: ['consent_id', 'customer_id', 'application_id', 'privacy_policy_version', 'notice_version', 'purpose', 'consent_status', 'channel', 'consent_timestamp', 'evidence_reference', 'revoked_at'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'N/A (Consent Policy)', internalFieldKey: 'consent.spice_privacy_v2_4', fieldValue: 'ACCEPTED (notice v1.3 · Consent Screen)', source: 'Consent Service', validationStatus: 'PASSED', updatedAt: '10:02:10 (Demo)' },
    ],
  },
  {
    table: 'secure_upload_sessions',
    purpose: 'Proposed table managing short-lived, single-use, category-restricted secure upload tokens.',
    columns: ['upload_session_id', 'application_id', 'customer_id', 'token_hash', 'permitted_document_categories', 'expiry_timestamp', 'session_status', 'used_at', 'created_at'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'N/A (Token Session)', internalFieldKey: 'upload.session_sha256', fieldValue: 'USED · Categories=[PAN,AADHAAR,RES,ADDR]', source: 'Secure Link Gen', validationStatus: 'PASSED', updatedAt: '10:09:14 (Demo)' },
    ],
  },
  {
    table: 'identity_verifications',
    purpose: 'Proposed table storing ONLY masked display IDs and KMS Vault references (zero unmasked PAN/Aadhaar in general rows).',
    columns: ['verification_id', 'application_id', 'document_id', 'person_id', 'extraction_id', 'verification_status', 'masked_pan', 'masked_aadhaar', 'encrypted_value_reference', 'customer_approval_status', 'customer_approved_at', 'correction_status'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_SUB_DIR_PAN_0', internalFieldKey: 'person[0].pan_number', fieldValue: 'XXXXX1234X · vault://kms/enc_pan_p0', source: 'Protection Layer', validationStatus: 'PASSED', updatedAt: '10:11:05 (Demo)' },
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_DIR_RES_PROOF_0', internalFieldKey: 'person[0].aadhaar_number', fieldValue: 'XXXX XXXX 1234 · vault://kms/enc_aad_p0', source: 'Protection Layer', validationStatus: 'PASSED', updatedAt: '10:11:06 (Demo)' },
    ],
  },
  {
    table: 'customer_document_approvals',
    purpose: 'Proposed audit table recording explicit customer approval or correction request on masked identity previews.',
    columns: ['approval_id', 'application_id', 'document_id', 'verification_id', 'customer_id', 'decision', 'correction_reason', 'approved_at', 'created_at'],
    sampleRecords: [
      { applicationId: 'SPC-2026-00125', mcaFieldId: 'PARTB_SUB_DIR_PAN_0', internalFieldKey: 'customer_approval.pan_p0', fieldValue: 'APPROVED (Intent Confirmed by Arun Kumar)', source: 'Verification UI', validationStatus: 'PASSED', updatedAt: '10:12:40 (Demo)' },
    ],
  },
];

export interface ExtractedDocDemo {
  docId: string;
  documentName: string;
  category: string;
  uploadSource: string;
  applicationId: string;
  extractionStatus: 'EXTRACTED' | 'NEEDS_REVIEW' | 'OCR_FAILED';
  storageRef: string;
  fields: {
    internalKey: string;
    mcaFieldId: string;
    value: string;
    confidence: string;
    validation: 'Passed' | 'Needs Review' | 'Failed';
    dbStatus: string;
    reviewStatus: string;
  }[];
}

export const DEMO_DOCUMENTS: ExtractedDocDemo[] = [
  {
    docId: 'DOC-PAN-01',
    documentName: 'Director_1_PAN_Scan.pdf',
    category: 'Director Identity (PAN)',
    uploadSource: 'Customer Secure Upload Link',
    applicationId: 'SPC-2026-00125',
    extractionStatus: 'EXTRACTED',
    storageRef: 's3://vault/SPC-2026-00125/pan_01.enc',
    fields: [
      { internalKey: 'person[0].legal_name', mcaFieldId: 'PARTB_SUB_DIR_NAME_0', value: 'ARUN KUMAR', confidence: '96%', validation: 'Passed', dbStatus: 'Saved', reviewStatus: 'Approved by CA' },
      { internalKey: 'person[0].pan_masked', mcaFieldId: 'PARTB_SUB_DIR_PAN_0', value: 'ABCDE****F (Masked)', confidence: '98%', validation: 'Passed', dbStatus: 'Saved', reviewStatus: 'Verified' },
      { internalKey: 'person[0].date_of_birth', mcaFieldId: 'PARTB_SUB_DIR_DOB_0', value: '1991-04-18', confidence: '95%', validation: 'Passed', dbStatus: 'Saved', reviewStatus: 'Approved' },
      { internalKey: 'person[0].fathers_name', mcaFieldId: 'PARTB_SUB_DIR_FATHER_0', value: 'RAJESH KUMAR', confidence: '93%', validation: 'Passed', dbStatus: 'Saved', reviewStatus: 'Approved' },
    ],
  },
  {
    docId: 'DOC-AAD-02',
    documentName: 'Director_1_Masked_Aadhaar.pdf',
    category: 'Director Address Proof (Masked)',
    uploadSource: 'Customer Secure Upload Link',
    applicationId: 'SPC-2026-00125',
    extractionStatus: 'EXTRACTED',
    storageRef: 's3://vault/SPC-2026-00125/aadhaar_masked_02.enc',
    fields: [
      { internalKey: 'person[0].id_masked', mcaFieldId: 'PARTB_DIR_RES_PROOF_0', value: 'XXXX-XXXX-8912 (Masked)', confidence: '97%', validation: 'Passed', dbStatus: 'Saved', reviewStatus: 'Approved' },
      { internalKey: 'person[0].residential_pin', mcaFieldId: 'PARTB_DIR_RES_PIN_0', value: '560038', confidence: '94%', validation: 'Passed', dbStatus: 'Saved', reviewStatus: 'Approved' },
    ],
  },
  {
    docId: 'DOC-UTIL-03',
    documentName: 'Registered_Office_BESCOM_Bill.pdf',
    category: 'Office Address Proof',
    uploadSource: 'WhatsApp Secure Link',
    applicationId: 'SPC-2026-00125',
    extractionStatus: 'NEEDS_REVIEW',
    storageRef: 's3://vault/SPC-2026-00125/utility_bill.enc',
    fields: [
      { internalKey: 'company.registered_address', mcaFieldId: 'PARTB_REG_OFFICE_ADDR', value: '42 INDIRANAGAR 100FT RD, BLR 560038', confidence: '78%', validation: 'Needs Review', dbStatus: 'Saved (v2)', reviewStatus: 'Pending CA Review' },
      { internalKey: 'company.utility_bill_date', mcaFieldId: 'PARTB_OFFICE_UTILITY_DOC', value: '2026-11-12 (22 days old)', confidence: '91%', validation: 'Passed', dbStatus: 'Saved', reviewStatus: 'Verified' },
    ],
  },
];

export interface ErrorRecoveryScenario {
  id: string;
  title: string;
  whereHappened: string;
  dataProcessed: string;
  whyHappened: string;
  detectionMethod: string;
  retryable: boolean;
  recoveryAction: string;
  customerInputRequired: boolean;
  caOrDevIntervention: 'None (Auto)' | 'CA Review' | 'Developer Audit' | 'CA + Customer';
  canContinue: boolean;
  finalResolution: string;
  stepPath: 'transient_retry' | 'human_recovery' | 'customer_loop';
}

export const ERROR_SCENARIOS: ErrorRecoveryScenario[] = [
  {
    id: 'err-wa-delivery',
    title: 'WhatsApp message delivery failure',
    whereHappened: 'WhatsApp Integration Service -> Cloud API Dispatch',
    dataProcessed: 'Question prompt for company.proposed_name_1 (SPC-2026-00125)',
    whyHappened: 'Meta Cloud API transient 503 rate limit or expired 24h window',
    detectionMethod: 'HTTP status != 200 or status=failed callback webhook',
    retryable: true,
    recoveryAction: 'Bounded exponential backoff (4s, 16s, 60s) or switch to approved template / Secure Web Form link',
    customerInputRequired: false,
    caOrDevIntervention: 'None (Auto)',
    canContinue: true,
    finalResolution: 'Prompt delivered via approved utility template and workflow resumes.',
    stepPath: 'transient_retry',
  },
  {
    id: 'err-cust-no-reply',
    title: 'Customer does not respond',
    whereHappened: 'Question Planner SLA Timer',
    dataProcessed: 'Pending question for person[0].din_number / company.registered_address',
    whyHappened: '24 hours elapsed with workflow state WAITING_FOR_CUSTOMER',
    detectionMethod: 'Scheduled SLA check detects no inbound webhook reply within window',
    retryable: false,
    recoveryAction: 'Send gentle approved template reminder (max 2) then alert assigned CA',
    customerInputRequired: true,
    caOrDevIntervention: 'CA + Customer',
    canContinue: false,
    finalResolution: 'Customer replies via Web Form link or CA contacts customer directly.',
    stepPath: 'customer_loop',
  },
  {
    id: 'err-invalid-reply',
    title: 'Invalid customer response',
    whereHappened: 'Customer Response Handler -> Data Validation Layer 2',
    dataProcessed: 'Customer answered "9999" for 6-digit Registered Office PIN code',
    whyHappened: 'Input failed deterministic format regex ^[1-9][0-9]{5}$',
    detectionMethod: 'Format Validator throws VALIDATION_FORMAT_ERROR',
    retryable: false,
    recoveryAction: 'Preserve raw reply in log, keep prior verified data intact, send specific WhatsApp correction hint',
    customerInputRequired: true,
    caOrDevIntervention: 'None (Auto)',
    canContinue: false,
    finalResolution: 'Customer sends valid 6-digit PIN "560038" -> Validated & saved.',
    stepPath: 'customer_loop',
  },
  {
    id: 'err-missing-req',
    title: 'Missing required field',
    whereHappened: 'Data Validation Layer 1 (Required-Field Check)',
    dataProcessed: 'company.tan_ao_code in SPICe+ Part B PAN/TAN section',
    whyHappened: 'Required active key under Private Limited rules is still empty',
    detectionMethod: 'Pre-preparation completeness gate detects pending count > 0',
    retryable: false,
    recoveryAction: 'Block Part B submission lock and enqueue targeted prompt to owner (Customer or CA)',
    customerInputRequired: false,
    caOrDevIntervention: 'CA Review',
    canContinue: false,
    finalResolution: 'CA enters verified AO code BLR/W/102/1 -> Gate unlocks.',
    stepPath: 'human_recovery',
  },
  {
    id: 'err-unsupported-doc',
    title: 'Unsupported document',
    whereHappened: 'Document Service -> File Safety & MIME Gate',
    dataProcessed: 'Customer uploaded archive.zip instead of PDF/JPG/PNG',
    whyHappened: 'Magic-byte inspection outside allowed PDF/PNG/JPG whitelist',
    detectionMethod: 'Upload gateway rejects MIME type before writing to Object Storage',
    retryable: false,
    recoveryAction: 'Emit UNSUPPORTED_FILE event and send WhatsApp upload guidance link',
    customerInputRequired: true,
    caOrDevIntervention: 'None (Auto)',
    canContinue: false,
    finalResolution: 'Customer re-uploads clean PDF -> Proceeds to Object Storage.',
    stepPath: 'customer_loop',
  },
  {
    id: 'err-ocr-fail',
    title: 'OCR failure',
    whereHappened: 'OCR / AI Service -> Tesseract / Vision OCR Engine',
    dataProcessed: 'Director_1_PAN_Scan.pdf (Blurry/dark mobile photo)',
    whyHappened: 'Extracted text density below minimum threshold',
    detectionMethod: 'OCR Worker emits OCR_FAILED after page rendering',
    retryable: true,
    recoveryAction: 'Retain original document -> Retry once with configured fallback contrast/OCR engine -> If still unreadable, send to CA manual review',
    customerInputRequired: true,
    caOrDevIntervention: 'CA + Customer',
    canContinue: false,
    finalResolution: 'CA confirms values or customer uploads clear scan -> Re-extraction succeeds.',
    stepPath: 'human_recovery',
  },
  {
    id: 'err-low-conf',
    title: 'Low-confidence extraction',
    whereHappened: 'OCR / AI Service -> Confidence Gate',
    dataProcessed: 'company.registered_address (Confidence: 78% on BESCOM bill)',
    whyHappened: 'Folded corner partially obscured building number',
    detectionMethod: 'Confidence Gate flags score < 85% threshold (confidence never guarantees truth)',
    retryable: false,
    recoveryAction: 'Store extracted snippet as DRAFT, keep existing verified value, route side-by-side to CA Review',
    customerInputRequired: false,
    caOrDevIntervention: 'CA Review',
    canContinue: true,
    finalResolution: 'CA inspects original bill image, confirms address, writes audit log.',
    stepPath: 'human_recovery',
  },
  {
    id: 'err-conflict-docs',
    title: 'Conflicting document values',
    whereHappened: 'Data Validation Layer 5 (Cross-Document Consistency)',
    dataProcessed: 'PAN name "ARUN KUMAR" vs Utility bill spelling "ARUN KUMARR"',
    whyHappened: 'Typo on utility bill disagrees with PAN identity document',
    detectionMethod: 'Cross-document matcher flags Levenshtein mismatch',
    retryable: false,
    recoveryAction: 'Never auto-pick winner; preserve both snippets and open CA comparison task',
    customerInputRequired: true,
    caOrDevIntervention: 'CA + Customer',
    canContinue: false,
    finalResolution: 'CA verifies PAN legal spelling or requests updated bill -> Consistent state saved.',
    stepPath: 'human_recovery',
  },
  {
    id: 'err-val-fail',
    title: 'Validation failure',
    whereHappened: 'Data Validation Layer 4 (Cross-Field Check)',
    dataProcessed: 'Subscriber shares sum = 150,000 vs Authorized Capital = 100,000',
    whyHappened: 'Subscribed capital exceeds Authorized share capital limit',
    detectionMethod: 'Cross-field rule raises CAPITAL_EXCEEDS_AUTHORIZED',
    retryable: false,
    recoveryAction: 'Do not blindly retry; halt Part B mapping and display exact mathematical mismatch to CA',
    customerInputRequired: false,
    caOrDevIntervention: 'CA Review',
    canContinue: false,
    finalResolution: 'CA adjusts Authorized Capital or Subscriber shares -> Validation passes.',
    stepPath: 'human_recovery',
  },
  {
    id: 'err-pg-write',
    title: 'PostgreSQL write failure',
    whereHappened: 'Application Service -> PostgreSQL Transaction Commit',
    dataProcessed: 'Batch update to application_field_values for SPC-2026-00125',
    whyHappened: 'Transient DB connection pool timeout / deadlock',
    detectionMethod: 'SQL client throws transaction error before COMMIT',
    retryable: true,
    recoveryAction: 'Roll back partial write, do NOT mark data saved, retry idempotently up to 3 times, raise Ops alert if limit reached',
    customerInputRequired: false,
    caOrDevIntervention: 'Developer Audit',
    canContinue: true,
    finalResolution: 'Idempotent retry #2 commits cleanly with zero duplicate rows.',
    stepPath: 'transient_retry',
  },
  {
    id: 'err-ai-timeout',
    title: 'AI provider timeout',
    whereHappened: 'OCR / AI Service -> Structured Extraction Call',
    dataProcessed: 'Director_1_Masked_Aadhaar.pdf JSON extraction',
    whyHappened: 'External AI inference endpoint exceeded 15s SLA',
    detectionMethod: 'Worker HTTP timeout exception',
    retryable: true,
    recoveryAction: 'Bounded exponential backoff retry (4s -> 16s); fall back to manual CA entry queue if exhausted',
    customerInputRequired: false,
    caOrDevIntervention: 'CA Review',
    canContinue: true,
    finalResolution: 'Retry succeeds on attempt #2 and pushes extracted JSON to mapping.',
    stepPath: 'transient_retry',
  },
  {
    id: 'err-missing-map',
    title: 'Missing MCA field mapping',
    whereHappened: 'Field Mapping Service -> MCA Field Registry',
    dataProcessed: 'Unverified captured field key without confirmed mca_field_id',
    whyHappened: 'Schema registry lacks confirmed official MCA target ID for a new conditional field',
    detectionMethod: 'Strict invariant check blocks routing unknown key to arbitrary MCA ID',
    retryable: false,
    recoveryAction: 'Flag field NEEDS VERIFICATION and quarantine into Developer Review Queue',
    customerInputRequired: false,
    caOrDevIntervention: 'Developer Audit',
    canContinue: false,
    finalResolution: 'Developer verifies captured MCA snapshot & updates registry cleanly.',
    stepPath: 'human_recovery',
  },
  {
    id: 'err-mca-portal',
    title: 'MCA portal validation error',
    whereHappened: 'Authorized Human Operator -> Official MCA V3 Portal',
    dataProcessed: 'Pre-scrutiny check returned remark on Office NOC attachment clarity',
    whyHappened: 'Official MCA portal pre-scrutiny or CRC defect notice',
    detectionMethod: 'Human operator records MCA validation remark in Germin8',
    retryable: false,
    recoveryAction: 'Trigger targeted Correction Workflow -> Request clearer NOC -> CA Re-Verify -> Human resubmits with manual OTP/CAPTCHA',
    customerInputRequired: true,
    caOrDevIntervention: 'CA + Customer',
    canContinue: false,
    finalResolution: 'Resubmitted manually by authorized CA and SRN recorded.',
    stepPath: 'human_recovery',
  },
  {
    id: 'err-consent-declined',
    title: 'Privacy consent not accepted',
    whereHappened: 'Consent Management Service -> Customer Onboarding Gate',
    dataProcessed: 'consent_records for SPC-2026-00125 (privacy_policy v2.4-2026-IN)',
    whyHappened: 'Customer declined consent or closed page without explicit acceptance',
    detectionMethod: 'WhatsApp Question Engine checks consent_status != ACCEPTED',
    retryable: false,
    recoveryAction: 'Halt all consent-dependent personal collection immediately, record DECLINED status, provide support contact option',
    customerInputRequired: true,
    caOrDevIntervention: 'CA + Customer',
    canContinue: false,
    finalResolution: 'Remains paused cleanly until customer explicitly grants consent or requests support.',
    stepPath: 'customer_loop',
  },
  {
    id: 'err-upload-expired',
    title: 'Secure upload link expired',
    whereHappened: 'Secure Document Upload API -> Token Session Validator',
    dataProcessed: 'secure_upload_sessions token_hash for SPC-2026-00125',
    whyHappened: '24-hour configurable TTL elapsed or single-use token already redeemed',
    detectionMethod: 'Token validator detects NOW() > expiry_timestamp or session_status == USED',
    retryable: true,
    recoveryAction: 'Reject expired token cleanly, generate a fresh authorized single-use link, and send updated secure form prompt',
    customerInputRequired: true,
    caOrDevIntervention: 'None (Auto)',
    canContinue: true,
    finalResolution: 'Customer opens newly issued short-lived upload link and completes document upload.',
    stepPath: 'customer_loop',
  },
  {
    id: 'err-unauth-upload',
    title: 'Unauthorized upload attempt',
    whereHappened: 'Secure Document Upload API -> Tenant & Session Guard',
    dataProcessed: 'Mismatched application_id or forged upload session token',
    whyHappened: 'Caller attempted upload to unauthorized application or tampered session token',
    detectionMethod: 'SHA-256 token lookup mismatch or application_id authorization failure',
    retryable: false,
    recoveryAction: 'Block HTTP 403 immediately, write immutable security alert to audit_logs, never touch Object Storage',
    customerInputRequired: false,
    caOrDevIntervention: 'Developer Audit',
    canContinue: false,
    finalResolution: 'Unauthorized access blocked with zero sensitive data exposure.',
    stepPath: 'human_recovery',
  },
  {
    id: 'err-cust-rejects-extract',
    title: 'Customer rejects extracted data',
    whereHappened: 'Customer Verification Service -> Masked Preview Screen',
    dataProcessed: 'Masked PAN XXXXX1234X / OCR name "ARUN KUMARR" on SPC-2026-00125',
    whyHappened: 'Customer spotted OCR spelling mismatch or uploaded wrong document',
    detectionMethod: 'Customer clicks "Request Correction" or "Upload a clearer document"',
    retryable: false,
    recoveryAction: 'Create correction_requests row, mark field NEEDS_CORRECTION, issue new upload link or escalate to CA',
    customerInputRequired: true,
    caOrDevIntervention: 'CA + Customer',
    canContinue: false,
    finalResolution: 'Replacement doc re-extracted, masked details re-presented, and customer approves.',
    stepPath: 'customer_loop',
  },
];

export interface OpsApplicationRecord {
  applicationId: string;
  customerName: string;
  proposedCompany: string;
  companyType: string;
  currentStage: string;
  missingFieldsCount: number;
  docStatus: string;
  validationSummary: string;
  errorCount: number;
  assignedCa: string;
  lastUpdated: string;
  statusBucket:
    | 'In Progress'
    | 'Waiting for Customer'
    | 'Documents Processing'
    | 'Validation Failure'
    | 'Pending CA Review'
    | 'Part A Completed'
    | 'Part B Completed'
    | 'MCA Portal Pending'
    | 'Completed'
    | 'Failed';
}

export const DEMO_APPLICATIONS: OpsApplicationRecord[] = [
  {
    applicationId: 'SPC-2026-00125',
    customerName: 'Arun Kumar',
    proposedCompany: 'ABC Technologies Private Limited',
    companyType: 'Private Limited',
    currentStage: 'CA Review & Correction',
    missingFieldsCount: 2,
    docStatus: '2 Extracted · 1 Needs Review',
    validationSummary: '13 Passed · 2 Needs Review',
    errorCount: 1,
    assignedCa: 'CA Meera Nair',
    lastUpdated: '10:16 (Demo)',
    statusBucket: 'Pending CA Review',
  },
  {
    applicationId: 'SPC-2026-00126',
    customerName: 'Priya Menon',
    proposedCompany: 'Kaveri Logistics OPC Private Limited',
    companyType: 'One Person Company',
    currentStage: 'Waiting for Customer (WhatsApp)',
    missingFieldsCount: 5,
    docStatus: '1 Missing (INC-3 Nominee Consent)',
    validationSummary: '8 Passed · 5 Missing',
    errorCount: 0,
    assignedCa: 'CA Meera Nair',
    lastUpdated: '09:52 (Demo)',
    statusBucket: 'Waiting for Customer',
  },
  {
    applicationId: 'SPC-2026-00127',
    customerName: 'Vikram Desai',
    proposedCompany: 'Solstice CleanTech Private Limited',
    companyType: 'Private Limited',
    currentStage: 'MCA Portal Pending (Manual OTP/CAPTCHA)',
    missingFieldsCount: 0,
    docStatus: 'All 4 Verified',
    validationSummary: 'All 9 Layers Passed',
    errorCount: 0,
    assignedCa: 'CA Siddharth Rao',
    lastUpdated: '09:30 (Demo)',
    statusBucket: 'MCA Portal Pending',
  },
  {
    applicationId: 'SPC-2026-00128',
    customerName: 'Neha Kulkarni',
    proposedCompany: 'Deccan Precision Works Private Limited',
    companyType: 'Private Limited',
    currentStage: 'Completed (SRN AA9812340 · COI Issued)',
    missingFieldsCount: 0,
    docStatus: 'Archived in Vault',
    validationSummary: 'All Passed · Approved',
    errorCount: 0,
    assignedCa: 'CA Siddharth Rao',
    lastUpdated: 'Yesterday (Demo)',
    statusBucket: 'Completed',
  },
];

export interface TimelineEvent {
  time: string;
  event: string;
  component: string;
  detail: string;
  status: 'SUCCEEDED' | 'WAITING' | 'REVIEW' | 'ERROR';
}

export const DEMO_CHRONOLOGICAL_TRACE: TimelineEvent[] = [
  { time: '10:00', event: 'Application created', component: 'Application Service', detail: 'Customer Arun Kumar linked under Firm Tenant #09 (Demo)', status: 'SUCCEEDED' },
  { time: '10:01', event: 'Application ID generated', component: 'Application Service', detail: 'Generated SPC-2026-00125 in PostgreSQL applications', status: 'SUCCEEDED' },
  { time: '10:02', event: 'Company profile saved', component: 'PostgreSQL', detail: 'Private Limited · Limited by Shares persisted', status: 'SUCCEEDED' },
  { time: '10:03', event: 'Required fields resolved', component: 'Requirement Resolver', detail: 'Deduplicated UI controls; computed missing Part A & Part B fields', status: 'SUCCEEDED' },
  { time: '10:04', event: 'WhatsApp question sent', component: 'WhatsApp Service', detail: 'Prompted company.proposed_name_1 via approved template', status: 'WAITING' },
  { time: '10:06', event: 'Customer response received', component: 'Response Handler', detail: 'Received "ABC TECHNOLOGIES PRIVATE LIMITED" (HMAC verified)', status: 'SUCCEEDED' },
  { time: '10:06', event: 'Field mapped', component: 'Field Mapping Service', detail: 'Mapped company.proposed_name_1 -> PARTA_PROPOSED_NAME_1', status: 'SUCCEEDED' },
  { time: '10:07', event: 'Validation passed', component: 'Validation Engine', detail: 'Format & Naming pre-checks passed', status: 'SUCCEEDED' },
  { time: '10:07', event: 'PostgreSQL record saved', component: 'PostgreSQL', detail: 'Committed application_field_values v1', status: 'SUCCEEDED' },
  { time: '10:09', event: 'Document uploaded', component: 'Document Service', detail: 'PAN & Masked Aadhaar uploaded to encrypted Object Storage', status: 'SUCCEEDED' },
  { time: '10:10', event: 'OCR started', component: 'OCR / AI Service', detail: 'Page rasterizer & Tesseract OCR dequeued DOC-PAN-01', status: 'SUCCEEDED' },
  { time: '10:11', event: 'AI extraction completed', component: 'OCR / AI Service', detail: 'Extracted ARUN KUMAR (96%), Masked PAN ABCDE****F (98%)', status: 'SUCCEEDED' },
  { time: '10:12', event: 'CA review requested', component: 'CA Review Queue', detail: 'Utility bill address (78% conf) queued for human check', status: 'REVIEW' },
  { time: '10:15', event: 'CA approved', component: 'CA Review Service', detail: 'CA Meera Nair approved person[0].legal_name & wrote audit_logs', status: 'SUCCEEDED' },
  { time: '10:16', event: 'Application workflow resumed', component: 'Workflow Orchestrator', detail: 'Resumed Part A & Part B readiness pipeline', status: 'SUCCEEDED' },
];
