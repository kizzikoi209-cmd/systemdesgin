import { X } from 'lucide-react';

interface LegendModalProps {
  open: boolean;
  onClose: () => void;
}

const CONNECTION_LEGEND = [
  { name: 'API Request / Response', style: 'Blue Solid', color: 'bg-blue-600', dashed: false },
  { name: 'Webhook & Async Event', style: 'Purple Dashed', color: 'bg-purple-600', dashed: true },
  { name: 'Database READ / INSERT / UPDATE', style: 'Green Solid', color: 'bg-emerald-600', dashed: false },
  { name: 'Document & File Transfer', style: 'Cyan Dashed', color: 'bg-cyan-600', dashed: true },
  { name: 'Human Action & Approval', style: 'Orange Solid', color: 'bg-amber-600', dashed: false },
  { name: 'Error, Retry & Failure Path', style: 'Red Dashed', color: 'bg-red-600', dashed: true },
  { name: 'Standard Process Connection', style: 'Grey Solid', color: 'bg-slate-500', dashed: false },
];

const SHAPE_LEGEND = [
  { shape: 'Cylinder', meaning: 'PostgreSQL Relational Database' },
  { shape: 'Folder / Bucket', meaning: 'Object Storage (Original PDFs & Images)' },
  { shape: 'Hexagon', meaning: 'REST API Endpoint' },
  { shape: 'Dashed Event Box', meaning: 'Webhook Receiver / Async Trigger' },
  { shape: 'Diamond', meaning: 'Validation or Routing Decision Gate' },
  { shape: 'Folded Document', meaning: 'Document / Form / JSON Payload' },
  { shape: 'Browser Window', meaning: 'Frontend Dashboard / Web Form' },
  { shape: 'Cloud', meaning: 'External Platform (WhatsApp / MCA)' },
  { shape: 'Shield', meaning: 'Security, Auth & Privacy Control' },
  { shape: 'Warning Octagon', meaning: 'Error, Retry or Exception Node' },
  { shape: 'Stacked Layers', meaning: 'Background Processing Queue' },
  { shape: 'Rounded Stadium', meaning: 'Start / Final Outcome Terminal' },
];

const STATUS_LEGEND = [
  { tag: 'EXISTING & VERIFIED', desc: 'Confirmed real-world entity or manual CA/MCA step.' },
  { tag: 'PROPOSED', desc: 'Recommended Germin8 architecture component pending schema confirmation.' },
  { tag: 'NEEDS VERIFICATION', desc: 'External lookup or form mapping detail awaiting snapshot verification.' },
  { tag: 'SIMULATED DEMO', desc: 'Interactive demonstration flow (fictional demo values, no live API calls).' },
  { tag: 'FUTURE', desc: 'Planned enhancement outside initial scope.' },
];

export function LegendModal({ open, onClose }: LegendModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-3xl max-h-[85vh] overflow-y-auto bg-white dark:bg-[#0A0A0C] border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xl">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
              Architecture Notation & Visual Legend
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Consistent symbols, semantic connection lines, and verification labels across all 18 sections (A–R).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legend"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-3">
              Connection Semantics
            </h3>
            <div className="space-y-2.5">
              {CONNECTION_LEGEND.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-0.5 shrink-0 ${
                        item.dashed ? 'border-b-2 border-dashed bg-transparent' : item.color
                      }`}
                      style={
                        item.dashed
                          ? {
                              borderColor:
                                item.color === 'bg-purple-600'
                                  ? '#7C3AED'
                                  : item.color === 'bg-cyan-600'
                                  ? '#0891B2'
                                  : '#DC2626',
                            }
                          : undefined
                      }
                    />
                    <span className="text-slate-800 dark:text-zinc-200 font-medium truncate">
                      {item.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500 shrink-0">{item.style}</span>
                </div>
              ))}
            </div>

            <h3 className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-6 mb-3">
              Verification Status Labels
            </h3>
            <div className="space-y-2">
              {STATUS_LEGEND.map((s) => (
                <div key={s.tag} className="text-xs">
                  <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200">
                    {s.tag}
                  </span>
                  <span className="text-slate-500 dark:text-zinc-400"> — {s.desc}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-3">
              Architecture Shapes
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {SHAPE_LEGEND.map((s) => (
                <div key={s.shape} className="py-1.5 flex items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">{s.shape}</span>
                  <span className="text-slate-500 dark:text-zinc-400 text-right">{s.meaning}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
