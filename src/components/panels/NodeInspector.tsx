import { ArrowRight, X } from 'lucide-react';
import { ArchIcon } from '../icons/ArchIcon';
import type { ArchNode, ImplementationStatus } from '../../types/architecture';

interface NodeInspectorProps {
  node: ArchNode | null;
  onClose: () => void;
  onNavigateSection?: (sectionId: string) => void;
}

const STATUS_COLOR: Record<ImplementationStatus, string> = {
  'EXISTING & VERIFIED': 'text-emerald-700 dark:text-emerald-400',
  PROPOSED: 'text-blue-700 dark:text-blue-400',
  'NEEDS VERIFICATION': 'text-amber-700 dark:text-amber-400',
  'SIMULATED DEMO': 'text-cyan-700 dark:text-cyan-400',
  FUTURE: 'text-purple-700 dark:text-purple-400',
};

export function NodeInspector({
  node,
  onClose,
  onNavigateSection,
}: NodeInspectorProps) {
  if (!node) return null;
  const { data } = node;
  const { details } = data;

  const rows: { label: string; value?: string; mono?: boolean }[] = [
    { label: 'What Component Does', value: details.purpose },
    { label: 'Data Received (Input)', value: details.input },
    { label: 'Processing Logic', value: details.processing },
    { label: 'Data Produced (Output)', value: details.output },
    { label: 'Fields Processed', value: details.fieldsProcessed, mono: true },
    { label: 'Database Interaction', value: details.database, mono: true },
    { label: 'API / Service Dependency', value: details.api, mono: true },
    { label: 'Validation Rules', value: details.validationRules },
    { label: 'Error Handling', value: details.failureBehaviour },
    { label: 'Previous Components', value: details.prevComponents },
    { label: 'Next Components', value: details.nextStep },
  ];

  return (
    <aside className="w-full sm:w-[390px] shrink-0 bg-white dark:bg-[#0A0A0C] border-l border-slate-200 dark:border-zinc-800 flex flex-col h-full overflow-hidden z-20">
      <div className="px-4 py-3.5 border-b border-slate-200 dark:border-zinc-800 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 flex items-center justify-center shrink-0 mt-0.5">
            <ArchIcon name={data.icon} className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
              {data.label}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="capitalize">{data.shape}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-medium ${STATUS_COLOR[data.status]}`}>
                {data.status}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{data.appId ?? 'SPC-2026-00125'}</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close component details"
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
        {data.technicalLabel && (
          <div className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 rounded-lg px-3 py-2">
            {data.technicalLabel}
          </div>
        )}

        <dl className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {rows.map((row) =>
            row.value ? (
              <div key={row.label} className="py-2 first:pt-0 last:pb-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {row.label}
                </dt>
                <dd
                  className={`mt-0.5 text-[12.5px] leading-relaxed text-slate-700 dark:text-slate-200 ${
                    row.mono ? 'font-mono text-xs' : ''
                  }`}
                >
                  {row.value}
                </dd>
              </div>
            ) : null
          )}
        </dl>

        {details.eventHistory && details.eventHistory.length > 0 && (
          <div className="pt-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1.5">
              Event History (Demo Simulation)
            </div>
            <div className="space-y-1 border border-slate-200 dark:border-zinc-800 rounded-lg p-2.5 bg-slate-50 dark:bg-[#050505]">
              {details.eventHistory.map((ev, i) => (
                <div key={i} className="text-[11px] font-mono text-slate-700 dark:text-zinc-300">
                  {ev}
                </div>
              ))}
            </div>
          </div>
        )}

        {details.samplePayload && (
          <div className="pt-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1.5">
              Demo Payload Snapshot
            </div>
            <pre className="text-[11px] font-mono leading-relaxed p-3 rounded-lg bg-[#050505] text-zinc-100 overflow-x-auto border border-zinc-800">
              {details.samplePayload}
            </pre>
          </div>
        )}
      </div>

      {data.targetSectionId && onNavigateSection && (
        <div className="p-3.5 border-t border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-[#0A0A0C]">
          <button
            type="button"
            onClick={() => onNavigateSection(data.targetSectionId!)}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-200 hover:bg-white text-zinc-950 text-xs font-semibold transition-colors"
          >
            <span>Open Detailed Architecture</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </aside>
  );
}
