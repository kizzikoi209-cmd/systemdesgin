import type { StudioNavGroup } from '../types/architecture';

export interface NavItem {
  id: string;
  letter: string;
  title: string;
  group: StudioNavGroup;
}

export const NAV_GROUPS: {
  label: StudioNavGroup;
  items: NavItem[];
}[] = [
  {
    label: 'SYSTEM OVERVIEW',
    items: [
      { id: 'overview', letter: 'A', title: 'Complete System Overview', group: 'SYSTEM OVERVIEW' },
      { id: 'customer-app', letter: 'B', title: 'Customer & App Management', group: 'SYSTEM OVERVIEW' },
    ],
  },
  {
    label: 'FIELD & DATA PIPELINE',
    items: [
      { id: 'field-explorer', letter: 'C', title: 'Complete Field Explorer', group: 'FIELD & DATA PIPELINE' },
      { id: 'live-collection', letter: 'D', title: 'Live Customer Collection', group: 'FIELD & DATA PIPELINE' },
      { id: 'ai-extraction', letter: 'E', title: 'Document & AI Extraction', group: 'FIELD & DATA PIPELINE' },
      { id: 'validation-engine', letter: 'F', title: 'Data Validation Engine', group: 'FIELD & DATA PIPELINE' },
      { id: 'postgres-explorer', letter: 'G', title: 'PostgreSQL DB Explorer', group: 'FIELD & DATA PIPELINE' },
    ],
  },
  {
    label: 'REVIEW & MCA WORKFLOW',
    items: [
      { id: 'ca-review', letter: 'H', title: 'CA Review & Correction', group: 'REVIEW & MCA WORKFLOW' },
      { id: 'part-a', letter: 'I', title: 'SPICe+ Part A Process', group: 'REVIEW & MCA WORKFLOW' },
      { id: 'part-b', letter: 'J', title: 'SPICe+ Part B & Linked Forms', group: 'REVIEW & MCA WORKFLOW' },
      { id: 'mca-portal', letter: 'K', title: 'MCA Portal & Final Result', group: 'REVIEW & MCA WORKFLOW' },
    ],
  },
  {
    label: 'OPERATIONS & BACKEND',
    items: [
      { id: 'error-recovery', letter: 'L', title: 'Error Handling & Recovery', group: 'OPERATIONS & BACKEND' },
      { id: 'ops-dashboard', letter: 'M', title: 'Application Ops & Trace', group: 'OPERATIONS & BACKEND' },
      { id: 'backend-arch', letter: 'N', title: 'Backend & Custom vs n8n', group: 'OPERATIONS & BACKEND' },
    ],
  },
  {
    label: 'PRIVACY & ONBOARDING',
    items: [
      { id: 'privacy-onboarding', letter: 'O', title: 'Full Animated System Design', group: 'PRIVACY & ONBOARDING' },
    ],
  },
  {
    label: 'WHATSAPP AUTOMATION SD',
    items: [
      { id: 'whatsapp-automation-sd', letter: 'P', title: 'WhatsApp Automation SD', group: 'WHATSAPP AUTOMATION SD' },
    ],
  },
  {
    label: 'COMPANY NAME PREDICTION ENGINE',
    items: [
      { id: 'name-prediction', letter: 'Q', title: 'Company Name Prediction Engine', group: 'COMPANY NAME PREDICTION ENGINE' },
    ],
  },
  {
    label: 'SECURE FORM & DOCUMENT EXTRACTION',
    items: [
      { id: 'secure-form-architecture', letter: 'R', title: 'Secure Form & OCR System Design', group: 'SECURE FORM & DOCUMENT EXTRACTION' },
    ],
  },
  {
    label: 'ENCRYPTION & DECRYPTION',
    items: [
      { id: 'encryption-architecture', letter: 'S', title: 'Encryption & Decryption', group: 'ENCRYPTION & DECRYPTION' },
    ],
  },
];
