import { BarChart3, CalendarDays, Dumbbell, ListChecks } from 'lucide-react';
import type { ReactNode } from 'react';

export type TabId = 'kalendar' | 'trening' | 'vezbe' | 'analitika';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof CalendarDays }> = [
  { id: 'kalendar', label: 'Kalendar', icon: CalendarDays },
  { id: 'trening', label: 'Trening', icon: Dumbbell },
  { id: 'vezbe', label: 'Vežbe', icon: ListChecks },
  { id: 'analitika', label: 'Analitika', icon: BarChart3 },
];

interface LayoutProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  children: ReactNode;
}

export function Layout({ activeTab, onTabChange, children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24">
      <div className="max-w-xl mx-auto px-4 py-5 space-y-5">
        <header className="flex items-center gap-2.5 px-1">
          <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
            <Dumbbell size={20} />
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight">Trening Tracker</h1>
            <p className="text-[11px] text-slate-400">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </p>
          </div>
        </header>

        <main>{children}</main>
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 bg-slate-900/95 backdrop-blur border-t border-slate-800 z-40">
        <div className="max-w-xl mx-auto grid grid-cols-4 h-16">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`flex flex-col items-center justify-center gap-1 transition ${
                  isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
                <span className="text-[11px] font-medium">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
