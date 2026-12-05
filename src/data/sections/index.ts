import { PART_1_SECTIONS } from './part1Overview';
import { PART_2_SECTIONS } from './part2DataPipeline';
import { PART_3_SECTIONS } from './part3ReviewMca';
import { PART_4_SECTIONS } from './part4OpsBackend';
import { PART_5_SECTIONS } from './part5PrivacyOnboarding';
import { PART_6_SECTIONS } from './part6WhatsappAutomation';
import { PART_7_SECTIONS } from './part7NamePrediction';
import { PART_8_SECTIONS } from './part8SecureForm';
import { PART_9_SECTIONS } from './part9Encryption';
import type { SectionConfig } from '../../types/architecture';

export const SECTIONS: SectionConfig[] = [
  ...PART_1_SECTIONS,
  ...PART_2_SECTIONS,
  ...PART_3_SECTIONS,
  ...PART_4_SECTIONS,
  ...PART_5_SECTIONS,
  ...PART_6_SECTIONS,
  ...PART_7_SECTIONS,
  ...PART_8_SECTIONS,
  ...PART_9_SECTIONS,
];

export const SECTIONS_BY_ID: Record<string, SectionConfig> = Object.fromEntries(
  SECTIONS.map((s) => [s.id, s])
);
