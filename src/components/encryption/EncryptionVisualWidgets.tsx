import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Eye,
  EyeOff,
  FileKey2,
  Flame,
  HardDrive,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import type { EncryptionVisualWidgetMode } from '../../data/encryptionArchitectureData';

interface EncryptionVisualWidgetsProps {
  mode: EncryptionVisualWidgetMode;
  subState?: string;
  stepNo: string;
  isDark: boolean;
}

export function EncryptionVisualWidgets({
  mode,
  subState,
  stepNo,
  isDark,
}: EncryptionVisualWidgetsProps) {
  const [simulateTamper, setSimulateTamper] = useState(false);

  if (mode === 'none') return null;

  const cardSurface = isDark
    ? 'bg-[#111114] border-zinc-800 text-zinc-100'
    : 'bg-slate-50 border-slate-200 text-slate-900';
  const mutedText = isDark ? 'text-zinc-400' : 'text-slate-500';
  const codeBox = 'bg-[#050506] border-zinc-800 text-zinc-200';

  const headerTitle = (() => {
    switch (mode) {
      case 'tls-session-handshake':
        return 'Transport & Opaque Token Auth';
      case 'envelope-encryption':
        return '2-Tier Envelope Encryption (KEK + DEK)';
      case 'field-pii-cipher':
        return 'Field-Level PII Cipher & Blind Index';
      case 'storage-split-vault':
        return 'Zero-Plaintext Storage Split';
      case 'scoped-decryption-enclave':
        return 'Scoped RAM Decryption & Enclave Wipe';
      case 'masked-vs-ca-mfa':
        return 'Masked Review vs MFA CA JIT Decrypt';
      case 'rotation-and-shredding':
        return 'Key Rotation & Crypto-Shredding';
      default:
        return 'Cryptographic Detail';
    }
  })();

  const effectiveTamper = simulateTamper || subState === 'tamper-error' || subState === 'aad-error';

  return (
    <div className={`w-full overflow-hidden rounded-xl border ${cardSurface}`}>
      <div className="px-3 py-2 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-mono text-[10px] font-bold shrink-0">
            STEP {stepNo}
          </span>
          <span className="text-xs font-bold truncate">{headerTitle}</span>
        </div>
        <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
      </div>

      <div className="p-3 space-y-2.5 text-[11px]">
        {mode === 'tls-session-handshake' && (
          <div className="space-y-2 font-mono text-[10px]">
            <div className="rounded-lg border border-zinc-800 bg-[#08080A] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-emerald-400 font-bold">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  In-Transit Pipeline
                </span>
                <span>TLS 1.3 + mTLS</span>
              </div>
              <div className="space-y-1 text-zinc-300">
                <div className="flex justify-between">
                  <span className={mutedText}>Transport Cipher:</span>
                  <span className="text-cyan-300">TLS_AES_256_GCM_SHA384</span>
                </div>
                <div className="flex justify-between">
                  <span className={mutedText}>Token Check:</span>
                  <span className={subState === 'token-error' ? 'text-red-400' : 'text-emerald-400'}>
                    {subState === 'token-error' ? 'SHA-256 MISMATCH (401)' : 'sha256(token) == MATCH'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={mutedText}>AV / Magic Gate:</span>
                  <span className={subState === 'av-error' ? 'text-red-400' : 'text-emerald-400'}>
                    {subState === 'av-error' ? 'BLOCKED MZ EXE' : 'RAM-Only (%PDF-1.7)'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {mode === 'envelope-encryption' && (
          <div className="space-y-2 font-mono text-[10px]">
            <div className="rounded-lg border border-cyan-500/35 bg-cyan-950/20 p-2 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-cyan-300">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Tier 1: HSM Root KEK (Never Leaves HSM)</span>
              </div>
              <div className="text-zinc-300">kms://in-south/spice-kek-v4</div>
            </div>

            <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/20 p-2 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                <FileKey2 className="w-3.5 h-3.5" />
                <span>Tier 2: Per-Document 256-bit DEK + AES-GCM</span>
              </div>
              <div className="text-zinc-300">DEK: 256-bit ephemeral · IV: 96-bit CSPRNG</div>
              <div className="text-amber-300">AAD: SPC-2026-00125|DOC-DEMO-001|PAN|v4</div>
            </div>

            <pre className={`rounded-lg border p-2 overflow-x-auto leading-snug ${codeBox}`}>
{`Ciphertext = AES_256_GCM_Encrypt(
  key = DEK_doc_001,
  iv  = 0x9f4a7b2e110c84d2a190c201,
  aad = "SPC-2026-00125|DOC-DEMO-001",
  plaintext = RAM_PDF_BYTES
) -> [encrypted_blob || 128-bit_GMAC_Tag]`}
            </pre>
          </div>
        )}

        {mode === 'field-pii-cipher' && (
          <div className="space-y-2 font-mono text-[10px]">
            <div className="rounded-lg border border-zinc-800 bg-[#08080A] p-2 space-y-1.5">
              <div className="text-zinc-300 font-bold">Client Data Transformation (Demo)</div>
              <div className="grid grid-cols-1 gap-1">
                <div className="p-1.5 rounded bg-zinc-900 border border-zinc-800 flex justify-between">
                  <span className={mutedText}>Fictional Input:</span>
                  <span className="text-amber-300">[DEMO_PAN_REDACTED]</span>
                </div>
                <div className="p-1.5 rounded bg-zinc-900 border border-zinc-800 flex justify-between">
                  <span className={mutedText}>AEAD Ciphertext:</span>
                  <span className="text-cyan-300">enc_v4:9xQ2m...k8Lp==</span>
                </div>
                <div className="p-1.5 rounded bg-zinc-900 border border-zinc-800 flex justify-between">
                  <span className={mutedText}>HMAC Blind Idx:</span>
                  <span className="text-purple-300">0x7d81c4...e92b</span>
                </div>
                <div className="p-1.5 rounded bg-emerald-950/30 border border-emerald-500/30 flex justify-between">
                  <span className="text-emerald-300">Masked UI / Log:</span>
                  <span className="text-emerald-400 font-bold">XXXXX1234X</span>
                </div>
              </div>
            </div>
            {subState === 'leak-scrubbed' && (
              <div className="p-2 rounded bg-red-950/30 border border-red-500/40 text-red-300 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>Log Redaction Shield intercepted &amp; masked raw PII pattern.</span>
              </div>
            )}
          </div>
        )}

        {mode === 'storage-split-vault' && (
          <div className="space-y-2 font-mono text-[10px]">
            <div className="grid grid-cols-1 gap-2">
              <div className="rounded-lg border border-cyan-500/35 bg-cyan-950/20 p-2 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-cyan-300">
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>Object Storage Vault (Bytes Only)</span>
                </div>
                <div className="text-zinc-300">s3://vault/SPC-2026-00125/doc_001.enc</div>
                <div className={mutedText}>Contains: Version + 96b IV + Ciphertext + 128b Tag</div>
              </div>
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/20 p-2 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                  <Database className="w-3.5 h-3.5" />
                  <span>PostgreSQL (Keys &amp; Refs Only)</span>
                </div>
                <div className="text-zinc-300">encrypted_dek (KMS wrapped) · kek-v4 · XXXXX1234X</div>
                <div className={mutedText}>Contains ZERO plaintext DEKs or raw file bytes</div>
              </div>
            </div>
          </div>
        )}

        {mode === 'scoped-decryption-enclave' && (
          <div className="space-y-2 font-mono text-[10px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-300 font-bold">AEAD Integrity &amp; Enclave Simulation</span>
              <button
                type="button"
                onClick={() => setSimulateTamper((t) => !t)}
                className={`px-2 py-0.5 rounded border text-[9.5px] font-semibold transition-colors ${
                  effectiveTamper
                    ? 'bg-red-600 border-red-500 text-white'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {effectiveTamper ? 'Reset Clean Ciphertext' : 'Simulate 1-Bit Tamper'}
              </button>
            </div>

            {effectiveTamper ? (
              <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-2.5 space-y-1 text-red-200">
                <div className="flex items-center gap-1.5 font-bold text-red-400">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>FAIL-CLOSED: GMAC Auth Tag Mismatch!</span>
                </div>
                <div>Altered byte detected before releasing plaintext.</div>
                <div className="text-emerald-300">0 plaintext bytes leaked · Audit Alert sealed</div>
              </div>
            ) : (
              <div className="space-y-1.5">
                {[
                  { label: '1. Policy Gate (OCR_ENCLAVE lease)', done: true },
                  { label: '2. KMS Unwrap DEK into mlock RAM', done: subState !== 'policy-check' },
                  { label: '3. Verify 128-bit GCM Tag & Decrypt', done: subState === 'tag-verified' || subState === 'memory-wiped' },
                  { label: '4. OCR Done -> crypto.zeroFill(DEK + Buf)', done: subState === 'memory-wiped' },
                ].map((st) => (
                  <div
                    key={st.label}
                    className={`px-2 py-1.5 rounded border flex items-center justify-between ${
                      st.done
                        ? 'bg-emerald-950/25 border-emerald-500/35 text-emerald-300'
                        : 'bg-zinc-900/70 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <span>{st.label}</span>
                    {st.done ? <CheckCircle2 className="w-3 h-3 shrink-0" /> : <Cpu className="w-3 h-3 shrink-0" />}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {mode === 'masked-vs-ca-mfa' && (
          <div className="space-y-2 font-mono text-[10px]">
            <div className="rounded-lg border border-zinc-800 bg-[#08080A] p-2 space-y-1">
              <div className="flex items-center justify-between text-cyan-300 font-bold">
                <span className="flex items-center gap-1.5">
                  <EyeOff className="w-3.5 h-3.5" />
                  Customer Masked Preview
                </span>
                <span className="text-emerald-400">0 DECRYPTS</span>
              </div>
              <div className="text-zinc-300">Displays XXXXX1234X directly from PG masked_pan</div>
            </div>

            <div
              className={`rounded-lg border p-2 space-y-1 ${
                subState === 'mfa-denied'
                  ? 'border-red-500/40 bg-red-950/25'
                  : 'border-amber-500/40 bg-amber-950/20'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span className={`flex items-center gap-1.5 ${subState === 'mfa-denied' ? 'text-red-400' : 'text-amber-300'}`}>
                  {subState === 'mfa-denied' ? <Lock className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  CA MFA JIT Stream
                </span>
                <span>{subState === 'mfa-denied' ? '403 DENIED' : '120s TTL'}</span>
              </div>
              <div className="text-zinc-300">
                {subState === 'mfa-denied'
                  ? 'WebAuthn MFA expired -> KMS Unwrap blocked.'
                  : 'Watermarked canvas stream · Download disabled · Audited'}
              </div>
            </div>
          </div>
        )}

        {mode === 'rotation-and-shredding' && (
          <div className="space-y-2 font-mono text-[10px]">
            <div className="rounded-lg border border-purple-500/35 bg-purple-950/20 p-2 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-purple-300">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Envelope Key Rotation (kek-v3 -&gt; kek-v4)</span>
              </div>
              <div className="text-zinc-300">
                KMS ReEncrypt updates 32-byte encrypted_dek in PG; multi-MB Object Vault blobs stay untouched.
              </div>
            </div>
            <div className="rounded-lg border border-red-500/35 bg-red-950/20 p-2 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-red-300">
                <Flame className="w-3.5 h-3.5" />
                <span>Crypto-Shredding (DPDP Erasure)</span>
              </div>
              <div className="text-zinc-300 flex items-center gap-1">
                <Unlock className="w-3 h-3 text-red-400 shrink-0" />
                <span>Purging DEKs makes remaining ciphertext permanently unrecoverable.</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
