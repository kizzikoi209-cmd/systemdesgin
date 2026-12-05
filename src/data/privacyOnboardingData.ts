export type OnboardingStageKey =
  | 'welcome'
  | 'privacy_intro'
  | 'consent'
  | 'whatsapp_qna'
  | 'missing_field_detect'
  | 'secure_link'
  | 'secure_upload'
  | 'ai_extraction'
  | 'masked_preview'
  | 'customer_approval'
  | 'pg_update'
  | 'next_stage';

export interface OnboardingStepRecord {
  key: OnboardingStageKey;
  stepNumber: number;
  title: string;
  nodeIds: string[];
  messageSent: string;
  customerAction: string;
  backendOperation: string;
  aiProcessing: string;
  databaseChanges: string;
  eventLog: string;
  currentStatus: string;
  nextAction: string;
}

export interface WhatsAppTurnTrace {
  id: string;
  turnNumber: number;
  germin8Question: string;
  customerReply: string;
  pipelineSteps: {
    stage: string;
    detail: string;
  }[];
  extractedJson: string;
  dbUpdateSqlSummary: string;
  nextPlannedQuestion: string;
}

export interface PrivacyApplicationSample {
  applicationId: string;
  customerId: string;
  customerName: string;
  phoneMasked: string;
  companyNameDraft: string;
  companyType: string;
  workflowRunId: string;
}

export const PRIVACY_DEMO_APPLICATIONS: PrivacyApplicationSample[] = [
  {
    applicationId: 'SPC-2026-00125',
    customerId: 'CUST-88412',
    customerName: 'Arun Kumar',
    phoneMasked: '+91 98*** **410',
    companyNameDraft: 'ABC Technologies Private Limited',
    companyType: 'Private Limited',
    workflowRunId: 'RUN-2026-9941',
  },
  {
    applicationId: 'SPC-2026-00126',
    customerId: 'CUST-88419',
    customerName: 'Priya Menon',
    phoneMasked: '+91 97*** **219',
    companyNameDraft: 'Kaveri Logistics OPC Private Limited',
    companyType: 'One Person Company',
    workflowRunId: 'RUN-2026-9948',
  },
  {
    applicationId: 'SPC-2026-00129',
    customerId: 'CUST-88425',
    customerName: 'Rohan Iyer',
    phoneMasked: '+91 99*** **804',
    companyNameDraft: 'Narmada FinOps Private Limited',
    companyType: 'Private Limited',
    workflowRunId: 'RUN-2026-9962',
  },
];

export const WELCOME_TEMPLATE_SPEC = {
  templateName: 'spice_application_welcome',
  approvalStatus: 'DRAFT (Pending Meta Business Manager Approval)',
  language: 'en_IN',
  category: 'UTILITY',
  rawTemplate: `Hello {{1}}, welcome to Germin8!

We are happy to assist you with your company incorporation process.

Your Application ID is {{2}}.

We will guide you step by step to collect the required information and documents.

Please continue with the instructions here: {{3}}.`,
  parameterMapping: [
    { param: '{{1}}', sourceKey: 'customer.first_name', exampleValue: 'Arun' },
    { param: '{{2}}', sourceKey: 'application.application_id', exampleValue: 'SPC-2026-00125' },
    {
      param: '{{3}}',
      sourceKey: 'onboarding.continue_url',
      exampleValue: 'https://portal.germin8.demo/onboard/SPC-2026-00125',
    },
  ],
};

export const PRIVACY_NOTICE_SPEC = {
  privacyPolicyVersion: 'v2.4-2026-IN',
  consentNoticeVersion: 'spice-notice-v1.3',
  purpose:
    'Company incorporation data collection, document preparation, validation, CA review, and SPICe+ filing support.',
  whatsappMessage: `Before we collect your information, we would like to explain how Germin8 uses and protects your data.

Your information will be used for your company incorporation process, document preparation, verification and related services.

We will collect normal application information through this WhatsApp conversation. Sensitive documents such as PAN and Aadhaar will be collected separately through our secure Germin8 form.

Please read our Privacy Policy and confirm your consent before proceeding.

Privacy Policy: {{1}}
Consent page: {{2}}`,
  fullPolicySummary: [
    'Normal company inputs (proposed names, directors count, business activity) are collected via WhatsApp or Secure Web Form.',
    'Sensitive identity documents (PAN, Aadhaar, residential proofs) are strictly excluded from WhatsApp chat and collected only through short-lived, tokenized Secure Germin8 Forms.',
    'Unmasked PAN and Aadhaar numbers are encrypted in a restricted vault store and are never written to WhatsApp messages, browser URLs, general activity timelines, or unrestricted debug/AI trace logs.',
    'Message delivery, read receipts, or link clicks NEVER count as legal consent. Explicit customer confirmation on the Consent Screen is recorded before personal data collection begins.',
    'Customer approval of masked extracted details confirms match with customer intent only and is never treated as government legal verification.',
  ],
};

export const WHATSAPP_CONVERSATION_TURNS: WhatsAppTurnTrace[] = [
  {
    id: 'turn-1',
    turnNumber: 1,
    germin8Question: 'What type of company are you planning to incorporate?',
    customerReply: 'Private Limited.',
    pipelineSteps: [
      { stage: '1. WhatsApp Webhook', detail: 'POST /webhooks/whatsapp verified via X-Hub-Signature-256' },
      { stage: '2. Message Validation', detail: 'Non-empty text message; replay check passed (wamid_01)' },
      { stage: '3. Conversation Lookup', detail: 'Mapped sender phone hash -> CUST-88412' },
      { stage: '4. Application Lookup', detail: 'Resolved active application SPC-2026-00125 (consent = ACCEPTED)' },
      { stage: '5. Question Context Lookup', detail: 'Active prompt ctx = PARTA_CLASS_OF_COMPANY' },
      { stage: '6. Intent Interpretation', detail: 'Matched normal enum answer; no opt-out or support intent' },
      { stage: '7. Field Extraction', detail: 'Extracted class = "Private"' },
      { stage: '8. Internal Field Mapping', detail: 'Mapped to internal key company.class' },
      { stage: '9. Data Validation', detail: 'Dropdown enum check PASSED (Private | Public | One Person Company)' },
      { stage: '10. PostgreSQL Storage', detail: 'INSERT application_field_values (v1) + workflow_events' },
      { stage: '11. Next-Question Planning', detail: 'Resolved next required Part A question: proposed company names' },
    ],
    extractedJson: JSON.stringify(
      {
        application_id: 'SPC-2026-00125',
        channel: 'whatsapp',
        internal_field_key: 'company.class',
        extracted_value: 'Private',
        sensitivity_level: 'STANDARD_APPLICATION',
      },
      null,
      2
    ),
    dbUpdateSqlSummary:
      "INSERT INTO application_field_values (application_id, internal_field_key, value, source, validation_status) VALUES ('SPC-2026-00125', 'company.class', 'Private', 'WhatsApp', 'PASSED');",
    nextPlannedQuestion: 'Thank you. What are the proposed company names?',
  },
  {
    id: 'turn-2',
    turnNumber: 2,
    germin8Question: 'Thank you. What are the proposed company names?',
    customerReply: 'ABC Technologies Private Limited and ABC Innovations Private Limited.',
    pipelineSteps: [
      { stage: '1. WhatsApp Webhook', detail: 'POST /webhooks/whatsapp received wamid_02' },
      { stage: '2. Message Validation', detail: 'Signature + timestamp window valid' },
      { stage: '3. Conversation Lookup', detail: 'Resolved thread for CUST-88412' },
      { stage: '4. Application Lookup', detail: 'Linked to SPC-2026-00125' },
      { stage: '5. Question Context Lookup', detail: 'Active prompt ctx = PARTA_PROPOSED_NAMES' },
      { stage: '6. Intent Interpretation', detail: 'Detected dual name list separated by "and"' },
      { stage: '7. Field Extraction', detail: 'Option 1 & Option 2 normalized to uppercase strings' },
      { stage: '8. Internal Field Mapping', detail: 'company.proposed_name_1 & company.proposed_name_2' },
      { stage: '9. Data Validation', detail: 'Suffix "PRIVATE LIMITED" matches Private class -> PASSED' },
      { stage: '10. PostgreSQL Storage', detail: 'Saved 2 rows in application_field_values + updated applications' },
      { stage: '11. Next-Question Planning', detail: 'Next missing required topic: proposed directors list' },
    ],
    extractedJson: JSON.stringify(
      {
        application_id: 'SPC-2026-00125',
        extracted: {
          'company.proposed_name_1': 'ABC TECHNOLOGIES PRIVATE LIMITED',
          'company.proposed_name_2': 'ABC INNOVATIONS PRIVATE LIMITED',
        },
        validation: 'PASSED',
      },
      null,
      2
    ),
    dbUpdateSqlSummary:
      "UPSERT application_field_values SET value = 'ABC TECHNOLOGIES PRIVATE LIMITED' WHERE application_id = 'SPC-2026-00125' AND internal_field_key = 'company.proposed_name_1';",
    nextPlannedQuestion: 'Who will be the proposed directors?',
  },
  {
    id: 'turn-3',
    turnNumber: 3,
    germin8Question: 'Who will be the proposed directors?',
    customerReply: 'Arun and Priya.',
    pipelineSteps: [
      { stage: '1. WhatsApp Webhook', detail: 'POST /webhooks/whatsapp received wamid_03' },
      { stage: '2. Message Validation', detail: 'HMAC verified' },
      { stage: '3. Conversation Lookup', detail: 'CUST-88412' },
      { stage: '4. Application Lookup', detail: 'SPC-2026-00125' },
      { stage: '5. Question Context Lookup', detail: 'Active prompt ctx = PARTB_PROPOSED_DIRECTORS' },
      { stage: '6. Intent Interpretation', detail: 'Parsed 2 proposed individuals ("Arun", "Priya")' },
      { stage: '7. Field Extraction', detail: 'person[0].display_name = Arun, person[1].display_name = Priya' },
      { stage: '8. Internal Field Mapping', detail: 'Created 2 party rows in application_parties' },
      { stage: '9. Data Validation', detail: 'Count >= 2 minimum directors for Private Limited -> PASSED' },
      { stage: '10. PostgreSQL Storage', detail: 'Inserted 2 records in application_parties' },
      { stage: '11. Next-Question Planning', detail: 'Ask subscriber-cum-director relationship confirmation' },
    ],
    extractedJson: JSON.stringify(
      {
        application_id: 'SPC-2026-00125',
        parties_created: [
          { index: 0, display_name: 'Arun', role: 'PROPOSED_DIRECTOR' },
          { index: 1, display_name: 'Priya', role: 'PROPOSED_DIRECTOR' },
        ],
      },
      null,
      2
    ),
    dbUpdateSqlSummary:
      "INSERT INTO application_parties (application_id, role, display_name) VALUES ('SPC-2026-00125','DIRECTOR','Arun'), ('SPC-2026-00125','DIRECTOR','Priya');",
    nextPlannedQuestion: 'Will both individuals also be subscribers?',
  },
  {
    id: 'turn-4',
    turnNumber: 4,
    germin8Question: 'Will both individuals also be subscribers?',
    customerReply: 'Yes.',
    pipelineSteps: [
      { stage: '1. WhatsApp Webhook', detail: 'POST /webhooks/whatsapp received wamid_04' },
      { stage: '2. Message Validation', detail: 'HMAC verified' },
      { stage: '3. Conversation Lookup', detail: 'CUST-88412' },
      { stage: '4. Application Lookup', detail: 'SPC-2026-00125' },
      { stage: '5. Question Context Lookup', detail: 'Active prompt ctx = PARTB_SUBSCRIBER_CONFIRM' },
      { stage: '6. Intent Interpretation', detail: 'Affirmative boolean confirmation' },
      { stage: '7. Field Extraction', detail: 'person[0].is_subscriber = true, person[1].is_subscriber = true' },
      { stage: '8. Internal Field Mapping', detail: 'Updated role -> SUBSCRIBER_CUM_DIRECTOR' },
      { stage: '9. Data Validation', detail: 'Subscriber count (2) satisfies Private Limited minimum -> PASSED' },
      { stage: '10. PostgreSQL Storage', detail: 'Updated application_parties + recalculated missing sensitive docs' },
      { stage: '11. Next-Question Planning', detail: 'Sensitive Field Detector flags PAN & Aadhaar -> triggers Secure Upload Link' },
    ],
    extractedJson: JSON.stringify(
      {
        application_id: 'SPC-2026-00125',
        role_update: 'SUBSCRIBER_CUM_DIRECTOR',
        sensitive_requirements_triggered: ['PAN_CARD', 'AADHAAR_MASKED', 'RESIDENTIAL_PROOF', 'ADDRESS_PROOF'],
        channel_decision: 'SECURE_FORM_ONLY (Blocked from WhatsApp)',
      },
      null,
      2
    ),
    dbUpdateSqlSummary:
      "UPDATE application_parties SET role = 'SUBSCRIBER_CUM_DIRECTOR' WHERE application_id = 'SPC-2026-00125'; -- Next stage: create secure_upload_sessions",
    nextPlannedQuestion:
      'Switch to Secure Germin8 Upload Link for PAN, Aadhaar, Residential Proof & Address Proof.',
  },
];

export const SECURE_UPLOAD_REQUEST_SPEC = {
  whatsappMessage: `Thank you. We now need a few identity documents to continue your incorporation application.

For your privacy and security, please upload your documents through our secure Germin8 form instead of sending them through WhatsApp.

Application ID: {{1}}

Secure upload link: {{2}}`,
  sessionSecurityRules: [
    'Scoped exclusively to application_id (SPC-2026-00125) and customer_id (CUST-88412).',
    'Opaque token hashed (SHA-256) in secure_upload_sessions.token_hash — raw token never logged.',
    'Short-lived configurable TTL (default 24h) and single-use invalidation after successful batch submission.',
    'Restricted strictly to resolved categories: PAN card, Aadhaar document, Residential proof, Address proof.',
    'All files scanned for MIME magic bytes, size ceiling, and malware signature before entering protected Object Storage.',
  ],
  uploadCategories: [
    { key: 'pan_card', label: 'PAN Card', requiredFor: 'Person 1 & Person 2 Identity Verification', status: 'REQUIRED' },
    { key: 'aadhaar_doc', label: 'Aadhaar Document (Masked preferred)', requiredFor: 'Identity & Residential Proof', status: 'REQUIRED' },
    { key: 'residential_proof', label: 'Residential Proof (Bank Statement / Utility Bill <= 2 mo)', requiredFor: 'Director Residential Proof', status: 'REQUIRED' },
    { key: 'address_proof', label: 'Registered Office Address Proof', requiredFor: 'Company Registered Office', status: 'REQUIRED' },
  ],
};

export interface SensitiveDocDemoPayload {
  docType: 'PAN' | 'AADHAAR';
  label: string;
  ocrSnippet: string;
  aiPromptSummary: string;
  fictionalExtractionJson: Record<string, unknown>;
  fictionalWrongNameJson: Record<string, unknown>;
  maskedDisplayId: string;
  vaultReference: string;
  redactedLogPreview: string;
}

export const SENSITIVE_DOC_EXTRACTIONS: Record<'PAN' | 'AADHAAR', SensitiveDocDemoPayload> = {
  PAN: {
    docType: 'PAN',
    label: 'PAN Document (Fictional Demo Values)',
    ocrSnippet: 'INCOME TAX DEPARTMENT\nGOVT. OF INDIA\nARUN KUMAR\nDOB: 18/04/1991\nPermanent Account Number\nABCDE1234F',
    aiPromptSummary:
      'Extract legal_name and pan_number into strict JSON schema. Redact sensitive identifiers before writing telemetry.',
    fictionalExtractionJson: {
      document_type: 'PAN',
      extracted_fields: {
        'person.legal_name': 'ARUN KUMAR',
        'person.pan_number': 'ABCDE1234F',
      },
      confidence: {
        'person.legal_name': 0.98,
        'person.pan_number': 0.96,
      },
      extraction_status: 'COMPLETED',
    },
    fictionalWrongNameJson: {
      document_type: 'PAN',
      extracted_fields: {
        'person.legal_name': 'ARUN KUMARR (OCR Typo Simulated)',
        'person.pan_number': 'ABCDE1234F',
      },
      confidence: {
        'person.legal_name': 0.72,
        'person.pan_number': 0.96,
      },
      extraction_status: 'NEEDS_REVIEW',
    },
    maskedDisplayId: 'XXXXX1234X',
    vaultReference: 'vault://kms-key-in-01/SPC-2026-00125/enc_pan_p0',
    redactedLogPreview:
      '[AUDIT] extraction_id=EXT-901 app=SPC-2026-00125 doc=PAN masked_id=XXXXX1234X status=COMPLETED vault_ref=stored (raw_redacted)',
  },
  AADHAAR: {
    docType: 'AADHAAR',
    label: 'Aadhaar Document (Fictional Demo Values)',
    ocrSnippet: 'Government of India\nARUN KUMAR\nYOB: 1991\n1234 5678 1234',
    aiPromptSummary:
      'Extract legal_name and aadhaar_number into strict JSON schema; immediately encrypt full value in Vault and project only last 4 digits.',
    fictionalExtractionJson: {
      document_type: 'AADHAAR',
      extracted_fields: {
        'person.legal_name': 'ARUN KUMAR',
        'person.aadhaar_number': '123456781234',
      },
      confidence: {
        'person.legal_name': 0.98,
        'person.aadhaar_number': 0.97,
      },
      extraction_status: 'COMPLETED',
    },
    fictionalWrongNameJson: {
      document_type: 'AADHAAR',
      extracted_fields: {
        'person.legal_name': 'A. KUMAR (Abbreviated OCR Simulated)',
        'person.aadhaar_number': '123456781234',
      },
      confidence: {
        'person.legal_name': 0.76,
        'person.aadhaar_number': 0.97,
      },
      extraction_status: 'NEEDS_REVIEW',
    },
    maskedDisplayId: 'XXXX XXXX 1234',
    vaultReference: 'vault://kms-key-in-01/SPC-2026-00125/enc_aad_p0',
    redactedLogPreview:
      '[AUDIT] extraction_id=EXT-902 app=SPC-2026-00125 doc=AADHAAR masked_id=XXXX XXXX 1234 status=COMPLETED vault_ref=stored (raw_redacted)',
  },
};

export const MASKED_REVIEW_WHATSAPP_NOTIFICATION = `Hello {{1}}, we have processed the identity documents for application {{2}}.

Please review the extracted information and confirm whether the details are correct.

Review securely here: {{3}}.`;

export const ONBOARDING_SEQUENCE_STEPS: OnboardingStepRecord[] = [
  {
    key: 'welcome',
    stepNumber: 1,
    title: 'Welcome Template Sent',
    nodeIds: ['n-welcome-svc', 'n-pg-db', 'n-audit-svc'],
    messageSent: 'WhatsApp Template [DRAFT]: spice_application_welcome -> "Hello Arun, welcome to Germin8! Your Application ID is SPC-2026-00125..."',
    customerAction: 'Receives welcome template with Application ID SPC-2026-00125',
    backendOperation: 'Created customer_id (CUST-88412), application_id (SPC-2026-00125), workflow_run_id (RUN-2026-9941)',
    aiProcessing: 'None (Deterministic template mapping)',
    databaseChanges: 'INSERT customers, INSERT applications, INSERT workflow_runs',
    eventLog: 'APPLICATION_CREATED & WELCOME_TEMPLATE_DISPATCHED (DRAFT template)',
    currentStatus: 'ONBOARDING_STARTED',
    nextAction: 'Dispatch Privacy Introduction & Consent Notice before personal data collection',
  },
  {
    key: 'privacy_intro',
    stepNumber: 2,
    title: 'Privacy Introduction',
    nodeIds: ['n-privacy-svc', 'n-audit-svc'],
    messageSent: 'Explained channel separation: WhatsApp for normal fields, Secure Germin8 Form for PAN & Aadhaar + Privacy Policy & Consent links.',
    customerAction: 'Opens Privacy Policy & Consent Screen (Notice read != consent)',
    backendOperation: 'Generated consent_notice_version spice-notice-v1.3 bound to SPC-2026-00125',
    aiProcessing: 'None',
    databaseChanges: 'No personal field stored yet; waiting for explicit consent',
    eventLog: 'PRIVACY_NOTICE_PRESENTED (waiting explicit confirmation)',
    currentStatus: 'AWAITING_CONSENT',
    nextAction: 'Customer reviews Privacy Policy and chooses Accept or Decline',
  },
  {
    key: 'consent',
    stepNumber: 3,
    title: 'Explicit Consent Recorded',
    nodeIds: ['n-consent-svc', 'n-pg-db', 'n-audit-svc'],
    messageSent: 'Consent Screen confirmation recorded (WhatsApp only confirmed acknowledgement)',
    customerAction: 'Clicks "Accept Privacy Policy & Continue"',
    backendOperation: 'Recorded consent_id, policy v2.4-2026-IN, purpose, timestamp, evidence_reference',
    aiProcessing: 'None',
    databaseChanges: 'INSERT consent_records (consent_status = ACCEPTED)',
    eventLog: 'CONSENT_ACCEPTED -> unlocks normal WhatsApp question engine',
    currentStatus: 'CONSENT_VERIFIED',
    nextAction: 'Start normal WhatsApp Q&A collection engine',
  },
  {
    key: 'whatsapp_qna',
    stepNumber: 4,
    title: 'Normal WhatsApp Data Collection',
    nodeIds: ['n-wa-engine', 'n-pg-db', 'n-audit-svc'],
    messageSent: '4-turn Q&A: Company Type -> Proposed Names -> Proposed Directors -> Subscriber Confirmation',
    customerAction: 'Replies: "Private Limited.", "ABC Technologies...", "Arun and Priya.", "Yes."',
    backendOperation: 'Webhook -> Validate -> Lookup -> Context -> Extract -> Map -> Validate -> Save -> Plan next',
    aiProcessing: 'Structured intent & entity parsing on normal non-sensitive replies only',
    databaseChanges: 'UPSERT application_field_values + INSERT application_parties (Arun, Priya)',
    eventLog: 'WHATSAPP_ANSWERS_SAVED (4 turns committed)',
    currentStatus: 'NORMAL_FIELDS_COLLECTED',
    nextAction: 'Run Sensitive Field Detector to inspect remaining requirements',
  },
  {
    key: 'missing_field_detect',
    stepNumber: 5,
    title: 'Sensitive Field Detection',
    nodeIds: ['n-sensitive-detect', 'n-wa-engine', 'n-audit-svc'],
    messageSent: 'Policy guard blocked WhatsApp from asking for PAN/Aadhaar numbers or photos',
    customerAction: 'None (Backend policy check)',
    backendOperation: 'Evaluated field_registry policy: PAN, Aadhaar, Residential & Office proofs require SECURE_FORM_ONLY',
    aiProcessing: 'None (Deterministic policy engine)',
    databaseChanges: 'Marked pending sensitive requirements in workflow_runs',
    eventLog: 'SENSITIVE_FIELDS_ROUTED_TO_SECURE_FORM',
    currentStatus: 'REQUIRES_SECURE_DOCS',
    nextAction: 'Generate short-lived, single-use upload session link',
  },
  {
    key: 'secure_link',
    stepNumber: 6,
    title: 'Secure Form Link Issued',
    nodeIds: ['n-link-gen', 'n-pg-db', 'n-audit-svc'],
    messageSent: 'WhatsApp: "For your privacy and security, upload via Secure Upload Link: {{2}}" (No raw doc in chat)',
    customerAction: 'Clicks short-lived upload link scoped to SPC-2026-00125',
    backendOperation: 'Created SHA-256 token_hash with 24h TTL & category whitelist [PAN, AADHAAR, RES, ADDR]',
    aiProcessing: 'None',
    databaseChanges: 'INSERT secure_upload_sessions (session_status = ACTIVE)',
    eventLog: 'SECURE_UPLOAD_SESSION_CREATED',
    currentStatus: 'AWAITING_SECURE_UPLOAD',
    nextAction: 'Customer uploads sensitive files inside Secure Germin8 Form',
  },
  {
    key: 'secure_upload',
    stepNumber: 7,
    title: 'PAN & Aadhaar Secure Upload',
    nodeIds: ['n-upload-api', 'n-doc-storage', 'n-pg-db', 'n-audit-svc'],
    messageSent: 'Secure Form confirmation banner rendered inside authenticated session',
    customerAction: 'Uploads PAN Card, Aadhaar Document, Residential Proof, Address Proof',
    backendOperation: 'Verified token_hash, checked MIME magic bytes & file size, scanned file, stored encrypted object',
    aiProcessing: 'Queued asynchronous OCR & AI Extraction job',
    databaseChanges: 'INSERT documents + UPDATE secure_upload_sessions (USED)',
    eventLog: 'DOCUMENTS_STORED_IN_PROTECTED_VAULT',
    currentStatus: 'DOCS_UPLOADED',
    nextAction: 'Execute OCR & AI structured field extraction',
  },
  {
    key: 'ai_extraction',
    stepNumber: 8,
    title: 'AI Extraction & Protection',
    nodeIds: ['n-ocr-ai', 'n-protection-layer', 'n-pg-db', 'n-audit-svc'],
    messageSent: 'Internal pipeline notification (unmasked PAN/Aadhaar blocked from logs & chat)',
    customerAction: 'Waiting briefly while OCR/AI runs',
    backendOperation: 'Extracted fictional demo values; Sensitive Data Protection encrypted raw PAN/Aadhaar in Vault',
    aiProcessing: 'OCR -> Structured JSON: ARUN KUMAR (98%), PAN (96%), Aadhaar (97%)',
    databaseChanges: 'INSERT document_extractions + INSERT identity_verifications (masked + vault ref)',
    eventLog: 'AI_EXTRACTION_COMPLETED (raw identifiers redacted from event log)',
    currentStatus: 'EXTRACTED_PENDING_CUSTOMER_CONFIRM',
    nextAction: 'Notify customer with secure masked review link',
  },
  {
    key: 'masked_preview',
    stepNumber: 9,
    title: 'Masked Details Preview',
    nodeIds: ['n-masked-svc', 'n-wa-engine', 'n-audit-svc'],
    messageSent: 'WhatsApp: "We processed your identity documents for SPC-2026-00125. Review securely here: {{3}}"',
    customerAction: 'Opens Secure Verification Screen: sees PAN XXXXX1234X and Aadhaar XXXX XXXX 1234',
    backendOperation: 'Projected only permitted trailing characters via masking rules; raw files remain locked',
    aiProcessing: 'None',
    databaseChanges: 'Logged masked presentation view event',
    eventLog: 'MASKED_VERIFICATION_VIEW_OPENED',
    currentStatus: 'AWAITING_CUSTOMER_APPROVAL',
    nextAction: 'Customer chooses Approve Details, Request Correction, or Upload Clearer Document',
  },
  {
    key: 'customer_approval',
    stepNumber: 10,
    title: 'Customer Approval Recorded',
    nodeIds: ['n-cust-verify', 'n-correction-svc', 'n-pg-db', 'n-audit-svc'],
    messageSent: 'Customer confirmation receipt inside Secure Verification Screen',
    customerAction: 'Clicks "Approve details" (confirms match with intended input, not legal authenticity)',
    backendOperation: 'Verified session + document ownership; recorded approval decision',
    aiProcessing: 'None',
    databaseChanges: 'INSERT customer_document_approvals + UPDATE identity_verifications (APPROVED)',
    eventLog: 'CUSTOMER_VERIFICATION_APPROVED',
    currentStatus: 'CUSTOMER_CONFIRMED',
    nextAction: 'Promote verified field references to PostgreSQL Part A / Part B staging',
  },
  {
    key: 'pg_update',
    stepNumber: 11,
    title: 'PostgreSQL Update',
    nodeIds: ['n-pg-db', 'n-protection-layer', 'n-audit-svc'],
    messageSent: 'Internal workflow event emitted to Germin8 Operations & CA queue',
    customerAction: 'Completed',
    backendOperation: 'Committed normalized Part A & Part B ready fields with vault references for authorized CA view',
    aiProcessing: 'None',
    databaseChanges: 'COMMIT application_field_values + audit_logs immutable entry',
    eventLog: 'PG_APPLICATION_READY_FOR_VALIDATION_AND_CA',
    currentStatus: 'READY_FOR_CA_REVIEW',
    nextAction: 'Advance application SPC-2026-00125 to 9-Layer Validation & CA Review',
  },
  {
    key: 'next_stage',
    stepNumber: 12,
    title: 'Next Application Stage',
    nodeIds: ['n-cust-verify', 'n-pg-db', 'n-audit-svc'],
    messageSent: 'Customer notified: "All details verified by you are now queued for Chartered Accountant review."',
    customerAction: 'Awaits CA review & SPICe+ preparation',
    backendOperation: 'Enqueued SPC-2026-00125 into Data Validation Engine -> CA Review Workbench',
    aiProcessing: 'None',
    databaseChanges: 'UPDATE applications SET stage = PENDING_CA_REVIEW',
    eventLog: 'WORKFLOW_ADVANCED_TO_CA_REVIEW',
    currentStatus: 'IN_CA_REVIEW',
    nextAction: 'CA performs final Part A & Part B review prior to authorized MCA portal prep',
  },
];
