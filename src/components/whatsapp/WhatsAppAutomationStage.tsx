import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  Lock,
  MessageCircle,
  Network,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserCheck,
} from 'lucide-react';
import type { ViewMode } from '../../types/architecture';

interface WhatsAppAutomationStageProps {
  viewMode: ViewMode;
  onSwitchToGraph: () => void;
}

interface StoryScene {
  id: string;
  stepNo: string;
  shortTitle: string;
  title: string;
  simpleSummary: string;
  technicalSummary: string;
  activePipeIndex: number;
  durationMs: number;
}

const SCENES: StoryScene[] = [
  {
    id: 'template',
    stepNo: '01',
    shortTitle: 'Bot Template',
    title: 'Application Created & Bot Sends Welcome Template',
    simpleSummary:
      'Germin8 creates Application ID SPC-2026-00125 and sends a friendly WhatsApp greeting template introducing the step-by-step process.',
    technicalSummary:
      'INSERT applications (SPC-2026-00125) -> Maps {{1}}, {{2}}, {{3}} into spice_application_welcome [DRAFT] -> Dispatches via WhatsApp Cloud API.',
    activePipeIndex: 0,
    durationMs: 4200,
  },
  {
    id: 'privacy',
    stepNo: '02',
    shortTitle: 'Privacy & Consent',
    title: 'Privacy Policy Notice & Explicit Consent Screen',
    simpleSummary:
      'Before asking any personal question, the bot explains how data is protected and sends a dedicated Consent Screen link. Reading a message never counts as consent.',
    technicalSummary:
      'Dispatches policy v2.4-2026-IN notice -> Dedicated Consent Screen records explicit consent_status (ACCEPTED/DECLINED) into PostgreSQL consent_records.',
    activePipeIndex: 1,
    durationMs: 4800,
  },
  {
    id: 'qna',
    stepNo: '03',
    shortTitle: 'Client Replies',
    title: 'Client Replies in WhatsApp -> Normal Fields Extracted & Saved',
    simpleSummary:
      'After consent, the client replies naturally to company type, proposed names, and director questions. Each reply is validated and stored against SPC-2026-00125.',
    technicalSummary:
      'POST /webhooks/whatsapp (HMAC verified) -> Extracts company.class, proposed_name_1/2, application_parties -> UPSERT application_field_values.',
    activePipeIndex: 0,
    durationMs: 5200,
  },
  {
    id: 'secure-link',
    stepNo: '04',
    shortTitle: 'Secure Form Link',
    title: 'Sensitive Policy Guard Blocks Chat PII & Sends Secure Form Link',
    simpleSummary:
      'Germin8 detects PAN and Aadhaar are needed, refuses to ask for them in WhatsApp chat, and sends a single-use encrypted form link instead.',
    technicalSummary:
      'Policy SECURE_FORM_ONLY blocks WhatsApp media -> Mints SHA-256 token in secure_upload_sessions (24h TTL) -> Files MIME/malware scanned & KMS vaulted.',
    activePipeIndex: 1,
    durationMs: 4800,
  },
  {
    id: 'processing',
    stepNo: '05',
    shortTitle: 'OCR & Masking',
    title: 'Live Processing: OCR Scan, AI Extraction & Vault Masking',
    simpleSummary:
      'Uploaded PAN and Aadhaar are scanned automatically, key details are extracted, raw numbers lock inside the encrypted Vault, and logs keep only masked digits (XXXXX1234X).',
    technicalSummary:
      'Async BullMQ job -> 300 DPI OCR -> Schema AI JSON (98% / 96%) -> Vault KMS encryption -> Projects masked_pan (XXXXX1234X) & masked_aadhaar (XXXX XXXX 1234).',
    activePipeIndex: 2,
    durationMs: 5400,
  },
  {
    id: 'customer-review',
    stepNo: '06',
    shortTitle: 'Customer Review',
    title: 'Customer Reviews Masked Preview & Confirms Details',
    simpleSummary:
      'The bot alerts the client to check their extracted details on a secure screen showing only masked IDs. They can approve or request a correction right away.',
    technicalSummary:
      'GET /api/v1/verify-identity/:token -> Renders masked preview -> POST decision writes customer_document_approvals or triggers correction_requests.',
    activePipeIndex: 3,
    durationMs: 4800,
  },
  {
    id: 'ca-review',
    stepNo: '07',
    shortTitle: 'CA Final Review',
    title: 'CA Workbench Review, PostgreSQL Sync & SPICe+ Readiness',
    simpleSummary:
      'Once customer-approved, the Chartered Accountant reviews WhatsApp answers and vaulted documents side-by-side and locks the verified pack for SPICe+ filing.',
    technicalSummary:
      'CA Workbench joins application_field_values + Vault-backed identity_verifications -> CA approval updates stage = READY_FOR_SPICE_FILING + seals audit_logs.',
    activePipeIndex: 4,
    durationMs: 5000,
  },
];

const PIPELINE_NODES = [
  { label: 'WhatsApp Bot', sub: 'Template & Q&A', icon: MessageCircle },
  { label: 'Privacy & Form Guard', sub: 'Consent + Token Link', icon: ShieldCheck },
  { label: 'OCR & AI Scanner', sub: 'Extract + Confidence', icon: ScanLine },
  { label: 'KMS Masker & Review', sub: 'XXXXX1234X + Confirm', icon: Lock },
  { label: 'PostgreSQL & CA', sub: 'SSOT + Filing Pack', icon: Database },
];

const QNA_TURNS = [
  {
    bot: 'What type of company are you planning to incorporate?',
    client: 'Private Limited.',
    fieldKey: 'company.class',
    savedValue: 'Private',
  },
  {
    bot: 'Great! What are your preferred proposed company names?',
    client: 'ABC Technologies Private Limited & ABC Innovations Private Limited.',
    fieldKey: 'company.proposed_name_1',
    savedValue: 'ABC TECHNOLOGIES PRIVATE LIMITED',
  },
  {
    bot: 'Who will be the proposed directors, and will both be subscribers?',
    client: 'Arun and Priya — Yes, both will be subscribers.',
    fieldKey: 'parties[0..1].role',
    savedValue: 'Arun, Priya (SUBSCRIBER_CUM_DIRECTOR)',
  },
];

export function WhatsAppAutomationStage({
  viewMode,
  onSwitchToGraph,
}: WhatsAppAutomationStageProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);

  // Interactive demo states across scenes
  const [consentState, setConsentState] = useState<'ACCEPTED' | 'DECLINED'>('ACCEPTED');
  const [showFullPolicy, setShowFullPolicy] = useState(false);
  const [qnaStep, setQnaStep] = useState(3); // 1..3 visible turns
  const [simulateOcrTypo, setSimulateOcrTypo] = useState(false);
  const [customerDecision, setCustomerDecision] = useState<'PENDING' | 'APPROVED' | 'CORRECTION'>(
    'PENDING'
  );
  const [caSignedOff, setCaSignedOff] = useState(false);
  const [subPulse, setSubPulse] = useState(0);

  const activeScene = SCENES[sceneIdx] ?? SCENES[0];
  const progressScale = (sceneIdx + 1) / SCENES.length;

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const stepElapsedMsRef = useRef(0);
  const stepDurationMsRef = useRef(activeScene.durationMs);
  const stepAdvancingRef = useRef(false);
  const scrubFillRef = useRef<HTMLDivElement | null>(null);
  const scrubPctRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    stepElapsedMsRef.current = 0;
    stepDurationMsRef.current = Math.max(3800, Math.round(activeScene.durationMs * 1.15));
    stepAdvancingRef.current = false;
  }, [sceneIdx, activeScene.durationMs]);

  // 60fps smooth video timeline & live scrubber for WhatsApp Automation Theater
  useEffect(() => {
    let rafId = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dtMs = Math.min(48, Math.max(1, now - lastNow));
      lastNow = now;
      const dur = Math.max(2500, stepDurationMsRef.current);

      if (isPlayingRef.current) {
        stepElapsedMsRef.current += dtMs * speedRef.current;
      }

      const rawT = Math.max(0, Math.min(1, stepElapsedMsRef.current / dur));
      if (scrubFillRef.current) {
        scrubFillRef.current.style.width = `${(rawT * 100).toFixed(2)}%`;
      }
      if (scrubPctRef.current) {
        scrubPctRef.current.textContent = `${Math.round(rawT * 100)}%`;
      }

      if (isPlayingRef.current && rawT >= 1 && !stepAdvancingRef.current) {
        stepAdvancingRef.current = true;
        setSceneIdx((prev) => (prev >= SCENES.length - 1 ? 0 : prev + 1));
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleScrubScene = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    stepElapsedMsRef.current = ratio * stepDurationMsRef.current;
  };

  // Subtle sub-phase counter inside each scene for typing indicator -> message settle & upload scan progress
  useEffect(() => {
    setSubPulse(0);
    const t1 = window.setTimeout(() => setSubPulse(1), Math.round(520 / speed));
    const t2 = window.setTimeout(() => setSubPulse(2), Math.round(1150 / speed));
    const t3 = window.setTimeout(() => setSubPulse(3), Math.round(1850 / speed));
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [sceneIdx, speed]);

  // Sync realistic scene defaults when advancing automatically
  useEffect(() => {
    if (sceneIdx === 2) setQnaStep(3);
    if (sceneIdx === 6 && customerDecision === 'PENDING') {
      setCustomerDecision('APPROVED');
    }
  }, [sceneIdx, customerDecision]);

  const auditFeed = useMemo(() => {
    const base = [
      { time: '10:00:02', event: 'APPLICATION_CREATED', detail: 'SPC-2026-00125 · CUST-88412' },
    ];
    if (sceneIdx >= 0) {
      base.push({
        time: '10:00:06',
        event: 'TEMPLATE_DISPATCHED',
        detail: 'spice_application_welcome [DRAFT] -> +91 98*** **410',
      });
    }
    if (sceneIdx >= 1) {
      base.push({
        time: '10:01:14',
        event: consentState === 'ACCEPTED' ? 'CONSENT_ACCEPTED' : 'CONSENT_DECLINED',
        detail: `consent_records policy=v2.4-2026-IN status=${consentState}`,
      });
    }
    if (sceneIdx >= 2 && consentState === 'ACCEPTED') {
      base.push({
        time: '10:02:41',
        event: 'WA_QNA_SAVED',
        detail: 'company.class=Private · proposed_name_1 · parties[0..1]',
      });
    }
    if (sceneIdx >= 3 && consentState === 'ACCEPTED') {
      base.push({
        time: '10:03:05',
        event: 'SECURE_LINK_ISSUED',
        detail: 'Blocked PAN/Aadhaar in chat · token_hash SHA-256 saved',
      });
    }
    if (sceneIdx >= 4 && consentState === 'ACCEPTED') {
      base.push({
        time: '10:04:19',
        event: simulateOcrTypo ? 'OCR_NEEDS_REVIEW' : 'EXTRACTION_MASKED',
        detail: simulateOcrTypo
          ? 'name="ARUN KUMARR" conf=72% -> Flagged NEEDS_REVIEW'
          : 'PAN XXXXX1234X (96%) · AAD XXXX XXXX 1234 (97%) · raw vaulted',
      });
    }
    if (sceneIdx >= 5 && consentState === 'ACCEPTED') {
      base.push({
        time: '10:05:08',
        event:
          customerDecision === 'CORRECTION'
            ? 'CORRECTION_REQUESTED'
            : customerDecision === 'APPROVED'
            ? 'CUSTOMER_APPROVED'
            : 'MASKED_VIEW_OPENED',
        detail:
          customerDecision === 'CORRECTION'
            ? 'correction_requests opened -> fresh upload link queued'
            : 'customer_document_approvals intent confirmed',
      });
    }
    if (sceneIdx >= 6 && consentState === 'ACCEPTED') {
      base.push({
        time: '10:06:22',
        event: caSignedOff ? 'CA_APPROVED_SPICE_READY' : 'CA_REVIEW_QUEUED',
        detail: caSignedOff
          ? 'SPC-2026-00125 locked for SPICe+ Part A & Part B prep'
          : 'Awaiting final CA sign-off on Part A & Part B workbench',
      });
    }
    return base.reverse();
  }, [sceneIdx, consentState, simulateOcrTypo, customerDecision, caSignedOff]);

  const handleRestart = () => {
    setConsentState('ACCEPTED');
    setSimulateOcrTypo(false);
    setCustomerDecision('PENDING');
    setCaSignedOff(false);
    setSceneIdx(0);
    setIsPlaying(true);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-slate-50 dark:bg-[#050505] overflow-hidden">
      {/* Smooth Story Progress Track */}
      <div className="h-[2.5px] w-full bg-slate-200 dark:bg-slate-800/80 shrink-0 overflow-hidden">
        <div
          style={{ transform: `scaleX(${progressScale})`, transformOrigin: 'left center' }}
          className="h-full w-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-blue-500 transition-transform duration-500 ease-out"
        />
      </div>

      {/* Top Story Navigation & Playback Controls */}
      <div className="shrink-0 bg-white dark:bg-[#0A0A0C] border-b border-slate-200 dark:border-zinc-800 px-4 lg:px-6 py-2.5 space-y-2.5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeScene.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                    Scene {activeScene.stepNo}/07
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {activeScene.title}
                  </span>
                </div>
                <p className="text-[12.5px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                  {viewMode === 'technical' ? activeScene.technicalSummary : activeScene.simpleSummary}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRestart}
              title="Restart Walkthrough"
              aria-label="Restart Walkthrough"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setSceneIdx((p) => Math.max(0, p - 1));
              }}
              disabled={sceneIdx === 0}
              title="Previous Scene"
              aria-label="Previous Scene"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-200 dark:hover:bg-white text-white dark:text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Play</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setSceneIdx((p) => Math.min(SCENES.length - 1, p + 1));
              }}
              disabled={sceneIdx >= SCENES.length - 1}
              title="Next Scene"
              aria-label="Next Scene"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 disabled:opacity-40"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
              {[0.75, 1, 1.5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded-md transition-colors ${
                    speed === s
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-white font-semibold'
                      : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onSwitchToGraph}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Network className="w-3.5 h-3.5 text-zinc-400" />
              <span>Architecture Graph</span>
            </button>
          </div>
        </div>

        {/* Live 60fps Video Scrubber + 7-Chapter Interactive Strip */}
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-mono text-emerald-500 shrink-0">
            SCENE {activeScene.stepNo}
          </span>
          <div
            onClick={handleScrubScene}
            title="Click to scrub within current scene"
            className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden cursor-pointer relative"
          >
            <div
              ref={scrubFillRef}
              className="h-full rounded-full bg-gradient-to-r from-zinc-400 via-zinc-100 to-emerald-400"
              style={{ width: '0%' }}
            />
          </div>
          <span
            ref={scrubPctRef}
            className="text-[10px] font-mono tabular-nums text-zinc-400 w-8 text-right shrink-0"
          >
            0%
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {SCENES.map((sc, i) => {
            const isCurr = i === sceneIdx;
            const isPast = i < sceneIdx;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSceneIdx(i);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all duration-200 whitespace-nowrap shrink-0 flex items-center gap-1.5 border ${
                  isCurr
                    ? 'bg-zinc-900 text-white border-zinc-700 dark:bg-zinc-200 dark:text-zinc-950 dark:border-zinc-300 font-semibold'
                    : isPast
                    ? 'bg-slate-100 text-slate-700 border-transparent dark:bg-emerald-950/35 dark:border-emerald-800/60 dark:text-emerald-400'
                    : 'text-slate-500 hover:bg-slate-100 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 border-transparent'
                }`}
              >
                <span className="font-mono tabular-nums">{sc.stepNo}</span>
                <span>{sc.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Zone Interactive Animation Theater */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 lg:p-6">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT ZONE (5 cols): Realistic Animated Customer WhatsApp & Secure Form Screen */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] overflow-hidden shadow-sm">
            {/* Phone / Client Frame Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#111115] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  G8
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    Germin8 Incorporation Assistant
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                    SPC-2026-00125 · {sceneIdx === 3 || sceneIdx === 5 ? 'WhatsApp + Secure Form' : 'WhatsApp Demo'}
                  </div>
                </div>
              </div>
              <span className="text-[10.5px] font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
                {subPulse === 0 ? 'Typing...' : 'Encrypted'}
              </span>
            </div>

            {/* Animated Conversation / Screen Viewport */}
            <div className="p-4 space-y-3 min-h-[460px] bg-slate-100/70 dark:bg-[#050505]">
              <AnimatePresence mode="wait">
                {/* SCENE 1: WELCOME TEMPLATE */}
                {sceneIdx === 0 && (
                  <motion.div
                    key="phone-template"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <div className="text-center text-[10.5px] font-mono text-slate-400">
                      Today · Automated Template Trigger
                    </div>

                    {subPulse === 0 ? (
                      <TypingBubble />
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 6 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="max-w-[92%] rounded-xl rounded-tl-sm bg-white dark:bg-[#121216] border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-800 dark:text-slate-100 space-y-2 shadow-xs"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-amber-600 dark:text-amber-400">
                          <span>TEMPLATE: spice_application_welcome</span>
                          <span>DRAFT</span>
                        </div>
                        <p className="leading-relaxed">
                          Hello <span className="font-semibold text-blue-600 dark:text-blue-400">Arun</span>, welcome to Germin8!
                        </p>
                        <p className="leading-relaxed">
                          We are happy to assist you with your company incorporation process.
                        </p>
                        <p className="leading-relaxed">
                          Your Application ID is{' '}
                          <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                            SPC-2026-00125
                          </span>
                          . We will guide you step by step to collect the required information and documents.
                        </p>
                        <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-400">
                          <span>10:00 AM</span>
                          <span className="flex items-center gap-1 text-sky-500">
                            {subPulse >= 2 ? <CheckCheck className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                            {subPulse >= 2 ? 'Read' : 'Sent'}
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </motion.div>
                )}

                {/* SCENE 2: PRIVACY POLICY & CONSENT SCREEN */}
                {sceneIdx === 1 && (
                  <motion.div
                    key="phone-privacy"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="max-w-[94%] rounded-xl rounded-tl-sm bg-white dark:bg-[#121216] border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-700 dark:text-slate-200 space-y-1.5"
                    >
                      <div className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400">
                        PRIVACY INTRODUCTION · STEP 2
                      </div>
                      <p className="leading-relaxed">
                        We collect <strong>normal company info</strong> in WhatsApp, and collect{' '}
                        <strong>PAN &amp; Aadhaar</strong> separately via our secure Germin8 form.
                      </p>
                      <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400 underline">
                        https://secure.germin8.demo/consent/SPC-2026-00125
                      </div>
                    </motion.div>

                    {/* Dedicated Interactive Consent Screen Card */}
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.18, duration: 0.3 }}
                      className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111115] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-emerald-500" />
                          Privacy Policy &amp; Consent Screen
                        </span>
                        <span
                          className={`text-[10px] font-mono font-semibold ${
                            consentState === 'ACCEPTED' ? 'text-emerald-500' : 'text-red-500'
                          }`}
                        >
                          {consentState}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-snug">
                        Purpose: Incorporation filing, OCR document extraction, CA review, and SPICe+ preparation. Delivery or reading a message never counts as consent.
                      </p>

                      {showFullPolicy && (
                        <div className="rounded-lg bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-slate-800 p-2.5 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                          <div>1. PAN/Aadhaar are encrypted in KMS Vault and excluded from WhatsApp chat.</div>
                          <div>2. You may decline optional data collection at any time before submitting.</div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setConsentState('ACCEPTED')}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                            consentState === 'ACCEPTED'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 hover:bg-emerald-600 hover:text-white'
                          }`}
                        >
                          Accept &amp; Continue
                        </button>
                        <button
                          type="button"
                          onClick={() => setConsentState('DECLINED')}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                            consentState === 'DECLINED'
                              ? 'bg-red-600 text-white'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 hover:bg-red-600 hover:text-white'
                          }`}
                        >
                          Decline &amp; Stop
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowFullPolicy((p) => !p)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {showFullPolicy ? 'Hide Policy' : 'Read Full Policy'}
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}

                {/* SCENE 3: CLIENT REPLIES & CONVERSATIONAL Q&A */}
                {sceneIdx === 2 && (
                  <motion.div
                    key="phone-qna"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-2.5"
                  >
                    {consentState === 'DECLINED' ? (
                      <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-700 dark:text-red-200 space-y-2">
                        <div className="font-semibold">WhatsApp Collection Paused (Consent Declined)</div>
                        <p>No personal questions are sent because consent_status is DECLINED.</p>
                        <button
                          type="button"
                          onClick={() => setConsentState('ACCEPTED')}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold"
                        >
                          Accept Consent to Resume Demo
                        </button>
                      </div>
                    ) : (
                      <>
                        {QNA_TURNS.slice(0, qnaStep).map((turn, idx) => (
                          <motion.div
                            key={turn.fieldKey}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.16, duration: 0.25 }}
                            className="space-y-2"
                          >
                            {/* Bot Question */}
                            <div className="max-w-[85%] rounded-xl rounded-tl-sm bg-white dark:bg-[#121216] border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs text-slate-800 dark:text-slate-100">
                              {turn.bot}
                            </div>
                            {/* Client Reply */}
                            <div className="ml-auto max-w-[85%] rounded-xl rounded-tr-sm bg-emerald-600 text-white px-3 py-2 text-xs shadow-xs">
                              <div>{turn.client}</div>
                              <div className="text-[9.5px] font-mono text-emerald-100/80 text-right mt-0.5 flex items-center justify-end gap-1">
                                <span>Saved to PG</span>
                                <CheckCheck className="w-3 h-3" />
                              </div>
                            </div>
                          </motion.div>
                        ))}
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400">
                            Showing {qnaStep}/3 normal WhatsApp turns
                          </span>
                          <div className="flex gap-1">
                            {[1, 2, 3].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setQnaStep(n)}
                                className={`px-2 py-0.5 rounded text-[10.5px] font-mono border ${
                                  qnaStep === n
                                     ? 'bg-zinc-200 border-zinc-300 text-zinc-950 font-semibold'
                                     : 'bg-white dark:bg-zinc-800 border-slate-300 dark:border-zinc-700 text-slate-600 dark:text-zinc-300'
                                }`}
                              >
                                Turn {n}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </motion.div>
                )}

                {/* SCENE 4: SENSITIVE POLICY GUARD & SECURE FORM LINK */}
                {sceneIdx === 3 && (
                  <motion.div
                    key="phone-secure-link"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    {/* Security Policy Notice */}
                    <div className="rounded-lg border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 p-2.5 flex items-start gap-2 text-[11.5px] text-amber-800 dark:text-amber-200">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                      <div>
                        <strong>Channel Rule Enforced:</strong> PAN &amp; Aadhaar are blocked from WhatsApp chat. Bot switches to Secure Upload Link.
                      </div>
                    </div>

                    {/* Bot Message with Secure Link */}
                    <div className="max-w-[92%] rounded-xl rounded-tl-sm bg-white dark:bg-[#121216] border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-800 dark:text-slate-100 space-y-1.5">
                      <p>
                        For your privacy and security, please upload your identity documents through our secure Germin8 form:
                      </p>
                      <div className="rounded-md bg-slate-100 dark:bg-[#0A0A0C] border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-mono text-[10.5px] text-cyan-700 dark:text-cyan-300 truncate">
                        https://secure.germin8.demo/upload?s=tok_sha256_00125
                      </div>
                    </div>

                    {/* Animated Secure Form Sheet */}
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2, duration: 0.3 }}
                      className="rounded-xl border border-cyan-300 dark:border-cyan-800/70 bg-white dark:bg-[#111115] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <UploadCloud className="w-4 h-4 text-cyan-500" />
                          Secure Germin8 Upload Form
                        </span>
                        <span className="font-mono text-[10px] text-emerald-500">HTTPS · 24h TTL</span>
                      </div>

                      {[
                        { name: 'PAN_Card_Arun.pdf', size: '412 KB' },
                        { name: 'Aadhaar_Masked_Arun.pdf', size: '680 KB' },
                        { name: 'Office_Utility_Bill.jpg', size: '845 KB' },
                      ].map((doc, idx) => {
                        const uploaded = subPulse >= idx + 1;
                        return (
                          <div
                            key={doc.name}
                            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] px-2.5 py-2 space-y-1"
                          >
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-mono text-slate-800 dark:text-slate-200 truncate">
                                {doc.name}
                              </span>
                              <span
                                className={`font-mono text-[10px] ${
                                  uploaded ? 'text-emerald-500 font-semibold' : 'text-cyan-500'
                                }`}
                              >
                                {uploaded ? 'VAULTED' : 'SCANNING...'}
                              </span>
                            </div>
                            <div className="h-1 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                style={{
                                  transform: `scaleX(${uploaded ? 1 : 0.45})`,
                                  transformOrigin: 'left center',
                                }}
                                className={`h-full transition-transform duration-500 ${
                                  uploaded ? 'bg-emerald-500' : 'bg-cyan-400'
                                }`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </motion.div>
                  </motion.div>
                )}

                {/* SCENE 5: PROCESSING NOTIFICATION IN CLIENT VIEW */}
                {sceneIdx === 4 && (
                  <motion.div
                    key="phone-processing"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <div className="max-w-[92%] rounded-xl rounded-tl-sm bg-white dark:bg-[#121216] border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-800 dark:text-slate-100 space-y-2">
                      <div className="flex items-center gap-1.5 font-semibold text-cyan-600 dark:text-cyan-400">
                        <Sparkles className="w-3.5 h-3.5" />
                        Documents Received — Extracting Securely
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        Your uploaded documents are safely encrypted. Germin8 is running OCR and structured validation now.
                      </p>
                      <div className="rounded-lg bg-slate-50 dark:bg-[#0A0A0C] border border-slate-200 dark:border-slate-800 p-2.5 font-mono text-[11px] space-y-1">
                        <div className="flex justify-between">
                          <span className="text-slate-500">1. Virus &amp; MIME Gate</span>
                          <span className="text-emerald-500">PASSED</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">2. OCR &amp; AI Schema</span>
                          <span className={simulateOcrTypo ? 'text-amber-500' : 'text-cyan-500'}>
                            {simulateOcrTypo ? '72% REVIEW' : '96% MATCH'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">3. PII Vault Masking</span>
                          <span className="text-emerald-500">XXXXX1234X</span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111115] p-3 text-[11px] text-slate-600 dark:text-slate-300">
                      Notice: Raw PAN &amp; Aadhaar digits are never printed back into WhatsApp messages or activity timelines.
                    </div>
                  </motion.div>
                )}

                {/* SCENE 6: CUSTOMER MASKED REVIEW */}
                {sceneIdx === 5 && (
                  <motion.div
                    key="phone-customer-review"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <div className="max-w-[92%] rounded-xl rounded-tl-sm bg-white dark:bg-[#121216] border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-800 dark:text-slate-100">
                      <p>
                        Hello Arun, we processed your documents for <strong>SPC-2026-00125</strong>. Please review and confirm safely here.
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111115] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <Eye className="w-4 h-4 text-blue-500" />
                          Masked Identity Confirmation
                        </span>
                        <span
                          className={`font-mono text-[10px] font-semibold ${
                            customerDecision === 'APPROVED'
                              ? 'text-emerald-500'
                              : customerDecision === 'CORRECTION'
                              ? 'text-amber-500'
                              : 'text-cyan-500'
                          }`}
                        >
                          {customerDecision}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="rounded-lg bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-slate-800 p-2.5">
                          <div className="text-[10px] font-mono text-slate-400">PAN CARD</div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                            {simulateOcrTypo ? 'ARUN KUMARR' : 'ARUN KUMAR'}
                          </div>
                          <div className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                            XXXXX1234X
                          </div>
                        </div>
                        <div className="rounded-lg bg-slate-50 dark:bg-[#050505] border border-slate-200 dark:border-slate-800 p-2.5">
                          <div className="text-[10px] font-mono text-slate-400">AADHAAR</div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                            ARUN KUMAR
                          </div>
                          <div className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                            XXXX XXXX 1234
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSimulateOcrTypo(false);
                            setCustomerDecision('APPROVED');
                          }}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve Details
                        </button>
                        <button
                          type="button"
                          onClick={() => setCustomerDecision('CORRECTION')}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Request Correction
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* SCENE 7: CUSTOMER FINAL STATUS + CA REVIEW READY */}
                {sceneIdx === 6 && (
                  <motion.div
                    key="phone-final"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <div className="max-w-[92%] rounded-xl rounded-tl-sm bg-white dark:bg-[#121216] border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-800 dark:text-slate-100 space-y-2">
                      <div className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                        <UserCheck className="w-4 h-4" />
                        Verified &amp; Sent to CA Review
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        Thank you, Arun! All your company answers and masked identity confirmations for{' '}
                        <strong>SPC-2026-00125</strong> are now with our Chartered Accountant for final SPICe+ preparation.
                      </p>
                      <div className="pt-1 border-t border-slate-100 dark:border-slate-800 text-[10.5px] font-mono text-slate-400">
                        Stage: {caSignedOff ? 'READY_FOR_SPICE_FILING' : 'PENDING_CA_REVIEW'}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* RIGHT ZONE (7 cols): Live System Animation, Processing Theater & PG Trace */}
          <div className="lg:col-span-7 space-y-4">
            {/* Animated 5-Node Live Pipeline Ribbon */}
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] p-4">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-3">
                <span>LIVE SYSTEM PIPELINE ANIMATION (DEMO MODE)</span>
                <span>SPC-2026-00125</span>
              </div>

              <div className="grid grid-cols-5 gap-2 items-center">
                {PIPELINE_NODES.map((node, idx) => {
                  const Icon = node.icon;
                  const isActive = idx === activeScene.activePipeIndex;
                  const isPassed = idx < activeScene.activePipeIndex;
                  return (
                    <div key={node.label} className="relative flex flex-col items-center text-center">
                      {idx < PIPELINE_NODES.length - 1 && (
                        <div className="hidden sm:block absolute top-5 left-[62%] w-[76%] h-[2px] bg-slate-200 dark:bg-zinc-800 overflow-visible">
                          {(isPassed || isActive) && (
                            <motion.div
                              initial={{ left: '0%', opacity: 0.3 }}
                              animate={{ left: '100%', opacity: [0.3, 1, 1, 0.3] }}
                              transition={{
                                repeat: Infinity,
                                duration: isActive ? 1.2 : 2.1,
                                ease: 'easeInOut',
                              }}
                              className={`absolute -top-[4px] w-2.5 h-2.5 -ml-1 rounded-full border border-white ${
                                isActive
                                  ? 'bg-cyan-400 shadow-[0_0_10px_#22d3ee]'
                                  : 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                              }`}
                            />
                          )}
                        </div>
                      )}

                      <motion.div
                        animate={{ scale: isActive ? 1.07 : 1 }}
                        transition={{ duration: 0.25 }}
                        className={`relative z-10 w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                          isActive
                            ? 'bg-emerald-600 border-emerald-400 text-white shadow-sm'
                            : isPassed
                            ? 'bg-emerald-950/30 border-emerald-700/60 text-emerald-500'
                            : 'bg-slate-100 dark:bg-[#111115] border-slate-200 dark:border-zinc-800 text-zinc-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </motion.div>
                      <div
                        className={`mt-1.5 text-[11px] font-semibold leading-tight ${
                          isActive
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {node.label}
                      </div>
                      <div className="text-[9.5px] text-slate-400 dark:text-slate-500 hidden sm:block">
                        {node.sub}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Scene-Specific Interactive Visual Animation Theater */}
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] p-4 min-h-[265px]">
              <AnimatePresence mode="wait">
                {/* SCENE 1 RIGHT: TEMPLATE PARAMETER BINDING */}
                {sceneIdx === 0 && (
                  <motion.div
                    key="right-template"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="space-y-3"
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Backend Template Binding &amp; Initial DB Records
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                      {[
                        ['{{1}} customer.first_name', 'Arun'],
                        ['{{2}} application_id', 'SPC-2026-00125'],
                        ['{{3}} onboarding_url', 'portal.germin8.demo/...'],
                      ].map(([k, v], i) => (
                        <motion.div
                          key={k}
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.14 }}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-2.5"
                        >
                          <div className="text-[10px] text-blue-500">{k}</div>
                          <div className="text-slate-800 dark:text-slate-100 font-semibold mt-0.5 truncate">
                            {v}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                      <div>INSERT INTO customers (customer_id = 'CUST-88412')</div>
                      <div>INSERT INTO applications (application_id = 'SPC-2026-00125', status = 'ONBOARDING')</div>
                      <div className="text-amber-600 dark:text-amber-400">
                        Template Status: DRAFT (Pending Meta Approval)
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* SCENE 2 RIGHT: CONSENT LEDGER */}
                {sceneIdx === 1 && (
                  <motion.div
                    key="right-privacy"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="space-y-3"
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Consent Gate Rule &amp; PostgreSQL consent_records
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11.5px]">
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-3 space-y-1">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          What Never Counts as Consent
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          WhatsApp delivery check, blue read tick, or opening the link NEVER grants consent.
                        </div>
                      </div>
                      <div className="rounded-lg border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/20 p-3 space-y-1">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                          Explicit Screen Record
                        </div>
                        <div className="font-mono text-[10.5px] text-slate-700 dark:text-slate-200">
                          consent_status: {consentState} · v2.4-2026-IN
                        </div>
                        <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                          evidence_ref: s3://audit/consent_v1.json
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* SCENE 3 RIGHT: LIVE POSTGRESQL FIELD COMMITS */}
                {sceneIdx === 2 && (
                  <motion.div
                    key="right-qna"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="space-y-2.5"
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Real-Time Extraction &amp; PostgreSQL Storage (Normal Inputs Only)
                    </div>
                    <div className="space-y-1.5">
                      {QNA_TURNS.slice(0, qnaStep).map((turn, idx) => (
                        <motion.div
                          key={turn.fieldKey}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.14 }}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] px-3 py-2 text-[11px] font-mono"
                        >
                          <span className="text-blue-600 dark:text-blue-400">{turn.fieldKey}</span>
                          <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="text-slate-800 dark:text-slate-100 font-semibold truncate max-w-[240px]">
                            {turn.savedValue}
                          </span>
                          <span className="text-emerald-500">COMMITTED</span>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* SCENE 4 RIGHT: POLICY GUARD & UPLOAD TOKEN */}
                {sceneIdx === 3 && (
                  <motion.div
                    key="right-secure"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="space-y-3"
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Sensitive Channel Router &amp; Single-Use Upload Session
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                      <div className="rounded-lg border border-red-300 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/20 p-3 space-y-1">
                        <div className="font-semibold text-red-700 dark:text-red-400 flex items-center gap-1.5">
                          <EyeOff className="w-3.5 h-3.5" />
                          Blocked from WhatsApp
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">
                          PAN Card, Aadhaar, Residential Proof &amp; Office Proof cannot be requested or uploaded in WhatsApp.
                        </div>
                      </div>
                      <div className="rounded-lg border border-cyan-300 dark:border-cyan-900/70 bg-cyan-50/60 dark:bg-cyan-950/20 p-3 space-y-1 font-mono">
                        <div className="font-semibold text-cyan-700 dark:text-cyan-300 font-sans">
                          secure_upload_sessions Row
                        </div>
                        <div className="text-[10.5px] text-slate-700 dark:text-slate-200">
                          app_id: SPC-2026-00125
                        </div>
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          token_hash: sha256(single_use_24h)
                        </div>
                        <div className="text-[10.5px] text-emerald-600 dark:text-emerald-400">
                          MIME + Malware Scan -&gt; KMS Vault
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* SCENE 5 RIGHT: OCR LASER SCANLINE + VAULT MASKING THEATER */}
                {sceneIdx === 4 && (
                  <motion.div
                    key="right-ocr-theater"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Live OCR Scanline, AI Extraction &amp; KMS PII Masking (Demo)
                      </span>
                      <button
                        type="button"
                        onClick={() => setSimulateOcrTypo((p) => !p)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                          simulateOcrTypo
                            ? 'bg-amber-600 border-amber-500 text-white'
                            : 'border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                        }`}
                      >
                        {simulateOcrTypo ? 'Reset Clean OCR' : 'Simulate OCR Typo'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Animated Fictional PAN Card with sweeping laser scanline */}
                      <div className="relative overflow-hidden rounded-xl border border-cyan-500/40 bg-[#050505] text-zinc-100 p-3.5 space-y-1.5">
                        <motion.div
                          animate={{ y: [0, 94, 0] }}
                          transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                          className="absolute inset-x-0 top-1 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-90 pointer-events-none"
                        />
                        <div className="flex items-center justify-between text-[9.5px] font-mono text-cyan-400">
                          <span>FICTIONAL PAN SCAN</span>
                          <span>300 DPI OCR</span>
                        </div>
                        <div className="text-[11px] font-semibold">
                          {simulateOcrTypo ? 'ARUN KUMARR (72%)' : 'ARUN KUMAR (98%)'}
                        </div>
                        <div className="font-mono text-xs text-amber-300">
                          Raw: ABCDE1234F
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          Locked in KMS Vault immediately
                        </div>
                      </div>

                      {/* Masking Transformation Output */}
                      <div className="rounded-xl border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 space-y-2 text-[11px]">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" />
                          Protected Output &amp; Log Redaction
                        </div>
                        <div className="font-mono space-y-1 text-slate-700 dark:text-slate-200">
                          <div>
                            PAN Display: <strong className="text-emerald-600 dark:text-emerald-400">XXXXX1234X</strong>
                          </div>
                          <div>
                            Aadhaar Display:{' '}
                            <strong className="text-emerald-600 dark:text-emerald-400">XXXX XXXX 1234</strong>
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            vault://kms-key-in-01/SPC-2026-00125/enc_pan
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* SCENE 6 RIGHT: CUSTOMER APPROVAL vs CORRECTION LOOP */}
                {sceneIdx === 5 && (
                  <motion.div
                    key="right-customer-review"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="space-y-3"
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Customer Confirmation State &amp; Correction Loop
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-3.5 space-y-2 text-[11.5px]">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-slate-500">customer_document_approvals</span>
                        <span
                          className={`font-semibold ${
                            customerDecision === 'APPROVED'
                              ? 'text-emerald-500'
                              : customerDecision === 'CORRECTION'
                              ? 'text-amber-500'
                              : 'text-cyan-500'
                          }`}
                        >
                          {customerDecision}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        {customerDecision === 'CORRECTION'
                          ? 'Customer requested a correction -> system creates correction_requests row, preserves audit history, and issues a fresh secure upload link.'
                          : 'Customer approval confirms displayed masked details match what they intended to submit (never treated as government authenticity).'}
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* SCENE 7 RIGHT: CA REVIEW WORKBENCH & SPICE+ READINESS */}
                {sceneIdx === 6 && (
                  <motion.div
                    key="right-ca-review"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <FileCheck2 className="w-4 h-4 text-emerald-500" />
                        Chartered Accountant Review Workbench (SPC-2026-00125)
                      </span>
                      <button
                        type="button"
                        onClick={() => setCaSignedOff((p) => !p)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                          caSignedOff
                            ? 'bg-emerald-600 text-white'
                            : 'bg-zinc-200 hover:bg-white text-zinc-950'
                        }`}
                      >
                        {caSignedOff ? 'CA Approved · Ready for MCA' : 'Approve as CA'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-2.5">
                        <div className="text-[10px] font-mono text-slate-400">WHATSAPP DATA</div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          ABC Technologies Pvt Ltd
                        </div>
                        <div className="text-emerald-500 font-mono text-[10px] mt-0.5">2 Directors · Validated</div>
                      </div>
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-2.5">
                        <div className="text-[10px] font-mono text-slate-400">VAULT + CUSTOMER OK</div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          PAN &amp; Aadhaar Masked
                        </div>
                        <div className="text-emerald-500 font-mono text-[10px] mt-0.5">Customer Intent Confirmed</div>
                      </div>
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#050505] p-2.5">
                        <div className="text-[10px] font-mono text-slate-400">SPICe+ BUNDLE</div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          Part A + Part B Pack
                        </div>
                        <div className="text-cyan-500 font-mono text-[10px] mt-0.5">
                          {caSignedOff ? 'READY FOR MANUAL MCA' : 'PENDING CA SIGN-OFF'}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Live Redacted Audit & DB Event Feed */}
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <FileText className="w-3.5 h-3.5 text-blue-500" />
                  Live PostgreSQL &amp; Audit Trace (Redacted Demo)
                </span>
                <span>{auditFeed.length} events</span>
              </div>
              <div className="space-y-1.5 max-h-[155px] overflow-y-auto pr-1">
                {auditFeed.map((item, i) => (
                  <div
                    key={`${item.event}-${i}`}
                    className="flex flex-wrap items-baseline gap-2 text-[11px] font-mono border-t border-slate-100 dark:border-slate-800/80 pt-1.5"
                  >
                    <span className="text-cyan-600 dark:text-cyan-400 tabular-nums shrink-0">
                      {item.time}
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100 shrink-0">
                      {item.event}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      {item.detail}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl rounded-tl-sm bg-white dark:bg-[#121216] border border-slate-200 dark:border-slate-800 px-3 py-2.5">
      {[0, 1, 2].map((dot) => (
        <motion.span
          key={dot}
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
          transition={{
            repeat: Infinity,
            duration: 0.9,
            delay: dot * 0.16,
            ease: 'easeInOut',
          }}
          className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-400"
        />
      ))}
    </div>
  );
}
