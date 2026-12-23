import { useState } from 'react';
import { History, Plus, X } from 'lucide-react';
import type { MacroGoal } from '../hooks/useMacroGoals';

interface Props {
  goals: MacroGoal[];
  saving: boolean;
  onActivate: (payload: {
    label: string;
    protein_g: number;
    fat_g: number;
    carbs_g: number;
    calories: number;
    start_date: string;
  }) => Promise<void>;
  onClose: () => void;
}

export function MacroGoalsModal({ goals, saving, onActivate, onClose }: Props) {
  const [label, setLabel] = useState('');
  const [protein, setProtein] = useState('120');
  const [fat, setFat] = useState('60');
  const [carbs, setCarbs] = useState('220');
  const [calories, setCalories] = useState('1900');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onActivate({
      label: label.trim() || 'Novi cilj',
      protein_g: Number(protein) || 0,
      fat_g: Number(fat) || 0,
      carbs_g: Number(carbs) || 0,
      calories: Number(calories) || 0,
      start_date: startDate,
    });
    setLabel('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-800 sticky top-0 bg-slate-900">
          <h3 className="font-bold text-sm text-slate-100">
            Konfiguracija ciljeva (Trener)
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 space-y-5">
          {/* New Goal Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <p className="text-xs text-slate-400">
              Aktiviranjem novih limita, prethodni automatski dobija krajnji datum
              (dan pre novog početnog datuma).
            </p>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400">Faza / Naziv</span>
                <input
                  type="text"
                  placeholder="npr. Bulking"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Važi od</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400">Protein (g)</span>
                <input
                  type="number"
                  value={protein}
                  onChange={(e) => setProtein(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Masti (g)</span>
                <input
                  type="number"
                  value={fat}
                  onChange={(e) => setFat(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">UH (g)</span>
                <input
                  type="number"
                  value={carbs}
                  onChange={(e) => setCarbs(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Kalorije</span>
                <input
                  type="number"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-2 text-slate-100"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
            >
              <Plus size={15} />
              {saving ? 'Aktiviram...' : 'Aktiviraj nove limite'}
            </button>
          </form>

          {/* Goal History */}
          <div className="space-y-2 border-t border-slate-800 pt-4">
            <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <History size={14} /> Istorija ciljeva
            </h4>
            <div className="space-y-2">
              {goals.map((g) => (
                <div
                  key={g.id}
                  className={`rounded-xl p-3 border text-xs ${
                    !g.end_date
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-slate-100">
                      {g.label ?? 'Cilj'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {g.start_date} → {g.end_date ?? 'Aktivan'}
                    </span>
                  </div>
                  <p className="text-slate-400">
                    P: <strong className="text-slate-200">{g.protein_g}g</strong> • M:{' '}
                    <strong className="text-slate-200">{g.fat_g}g</strong> • UH:{' '}
                    <strong className="text-slate-200">{g.carbs_g}g</strong> •{' '}
                    <strong className="text-emerald-400">{g.calories} kcal</strong>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
