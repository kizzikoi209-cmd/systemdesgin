import { Menu } from 'lucide-react';

interface TopBarProps {
  onSelectSection: (id: string) => void;
  onOpenLegend: () => void;
  onToggleMobileMenu: () => void;
}

const TOP_NAV_JUMPS = [
  { label: 'Overview', id: 'overview' },
  { label: 'Live Collection', id: 'live-collection' },
  { label: 'Field Explorer', id: 'field-explorer' },
  { label: 'MCA Workflow', id: 'part-b' },
  { label: 'Privacy Onboarding', id: 'privacy-onboarding' },
  { label: 'Secure Form & OCR SD', id: 'secure-form-architecture' },
];

export function TopBar({
  onSelectSection,
  onOpenLegend,
  onToggleMobileMenu,
}: TopBarProps) {
  return (
    <header className="h-12 shrink-0 bg-white dark:bg-[#0A0A0C] border-b border-slate-200 dark:border-zinc-800 px-4 lg:px-6 flex items-center justify-between gap-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-1.5 -ml-1.5 rounded-md text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <Menu className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('overview')}
          className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-zinc-100 whitespace-nowrap shrink-0 hover:text-zinc-600 dark:hover:text-white transition-colors"
        >
          Germin8 SPICe+ Studio
        </button>
      </div>

      <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-slate-600 dark:text-zinc-300">
        {TOP_NAV_JUMPS.map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => onSelectSection(link.id)}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {link.label}
          </button>
        ))}
      </nav>

      <div className="shrink-0">
        <button
          type="button"
          onClick={onOpenLegend}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
        >
          Shapes & Legend
        </button>
      </div>
    </header>
  );
}
