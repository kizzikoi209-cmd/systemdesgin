import { X } from 'lucide-react';
import { NAV_GROUPS } from '../../data/navigation';

interface SidebarProps {
  activeSectionId: string;
  onSelectSection: (id: string) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  isCollapsedDesktop?: boolean;
}

export function Sidebar({
  activeSectionId,
  onSelectSection,
  isOpenMobile,
  onCloseMobile,
  isCollapsedDesktop = false,
}: SidebarProps) {
  return (
    <>
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/75 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[248px] shrink-0 bg-white dark:bg-[#0A0A0C] border-r border-slate-200 dark:border-zinc-800 flex flex-col transition-transform duration-200 ease-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsedDesktop ? 'lg:hidden' : 'lg:translate-x-0'}`}
      >
        <div className="lg:hidden px-4 py-3 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            Architecture Sections
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="p-1 rounded-md text-slate-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3.5 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="px-2.5 mb-1 text-[10px] font-semibold tracking-wider text-slate-400 dark:text-zinc-500">
                {group.label}
              </div>
              <nav className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = item.id === activeSectionId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectSection(item.id);
                        onCloseMobile();
                      }}
                      className={`w-full text-left flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 ${
                        isActive
                          ? 'bg-zinc-900 text-white font-semibold dark:bg-zinc-800 dark:text-white border border-zinc-700/70'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-900'
                      }`}
                    >
                      <span
                        className={`font-mono text-[11px] tabular-nums shrink-0 ${
                          isActive
                            ? 'text-zinc-200 dark:text-zinc-200'
                            : 'text-slate-400 dark:text-zinc-500'
                        }`}
                      >
                        {item.letter}.
                      </span>
                      <span className="truncate">{item.title}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </aside>
    </>
  );
}
