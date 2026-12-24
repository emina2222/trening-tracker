import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import type { MacroGoal } from '../hooks/useMacroGoals';
import type { FoodEntry } from '../hooks/useDailyFoodEntries';

interface Props {
  activeGoal: MacroGoal | null;
  entries: FoodEntry[];
  totals: { protein_g: number; fat_g: number; carbs_g: number; calories: number };
  onAddEntry: (entry: Omit<FoodEntry, 'id' | 'date'>) => Promise<void>;
  onUpdateEntry: (id: string, entry: Omit<FoodEntry, 'id' | 'date'>) => Promise<void>;
  onDeleteEntry: (id: string) => Promise<void>;
  onOpenGoals: () => void;
}

export function MacroProgressCard({
  activeGoal,
  entries,
  totals,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onOpenGoals,
}: Props) {
  const [expanded, setExpanded] = useState(true);
  const [name, setName] = useState('');
  const [p, setP] = useState('');
  const [f, setF] = useState('');
  const [c, setC] = useState('');
  const [kcal, setKcal] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editP, setEditP] = useState('');
  const [editF, setEditF] = useState('');
  const [editC, setEditC] = useState('');
  const [editKcal, setEditKcal] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!p && !f && !c && !kcal) return;
    await onAddEntry({
      name: name.trim() || `Obrok ${entries.length + 1}`,
      protein_g: Number(p) || 0,
      fat_g: Number(f) || 0,
      carbs_g: Number(c) || 0,
      calories: Number(kcal) || 0,
    });
    setName('');
    setP('');
    setF('');
    setC('');
    setKcal('');
  };

  const startEdit = (e: FoodEntry) => {
    setEditingId(e.id);
    setEditName(e.name);
    setEditP(String(e.protein_g));
    setEditF(String(e.fat_g));
    setEditC(String(e.carbs_g));
    setEditKcal(String(e.calories));
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = async (id: string) => {
    await onUpdateEntry(id, {
      name: editName.trim() || 'Obrok',
      protein_g: Number(editP) || 0,
      fat_g: Number(editF) || 0,
      carbs_g: Number(editC) || 0,
      calories: Number(editKcal) || 0,
    });
    setEditingId(null);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-lg overflow-hidden">
      {/* Collapsible Header */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-800/40 transition"
      >
        <div className="flex items-center gap-2.5">
          <span className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400">
            <Flame size={16} />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-100 leading-tight">
              Kalorije
            </h2>
            {!expanded ? (
              <p className="text-[11px] text-slate-400 mt-0.5">
                {Math.round(totals.calories)}
                {activeGoal ? ` / ${activeGoal.calories}` : ''} kcal • P:{' '}
                {Math.round(totals.protein_g)}g • M: {Math.round(totals.fat_g)}g •
                UH: {Math.round(totals.carbs_g)}g
              </p>
            ) : (
              activeGoal && (
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Cilj: {activeGoal.label ?? 'Aktivni'}
                </p>
              )
            )}
          </div>
        </div>

        <span className="text-slate-400 p-1">
          {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </span>
      </button>

      {/* Collapsible Body */}
      {expanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-slate-800/80 pt-3">
          {/* Goals & PureFuel Row */}
          <div className="flex items-center justify-between gap-2">
            <a
              href="https://pure-fuel-nine.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition"
            >
              PureFuel kalkulator <ExternalLink size={12} />
            </a>

            <button
              type="button"
              onClick={onOpenGoals}
              className="text-xs text-slate-300 hover:text-emerald-400 bg-slate-800/90 border border-slate-700 px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 transition"
            >
              <Settings2 size={14} /> Ciljevi
            </button>
          </div>

          {/* Progress Bars vs Active Goal */}
          {activeGoal ? (
            <div className="space-y-3">
              {/* Full-width Calories Bar */}
              <ProgressBar
                label="Kalorije"
                current={totals.calories}
                target={activeGoal.calories}
                unit="kcal"
                large
              />

              {/* Macros Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <ProgressBar
                  label="Protein"
                  current={totals.protein_g}
                  target={activeGoal.protein_g}
                  unit="g"
                />
                <ProgressBar
                  label="Masti"
                  current={totals.fat_g}
                  target={activeGoal.fat_g}
                  unit="g"
                />
                <ProgressBar
                  label="UH"
                  current={totals.carbs_g}
                  target={activeGoal.carbs_g}
                  unit="g"
                />
              </div>
            </div>
          ) : (
            <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5">
              Nema definisanih ciljeva za ovaj datum. Kliknite{' '}
              <strong>Ciljevi</strong> da ih dodate.
            </p>
          )}

          {/* Multiple Food Entry Form */}
          <form
            onSubmit={handleAdd}
            className="space-y-2 pt-2 border-t border-slate-800"
          >
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
              <input
                type="text"
                placeholder="Obrok (npr. Ručak)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="sm:col-span-5 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
              />
              <input
                type="number"
                placeholder="P (g)"
                value={p}
                onChange={(e) => setP(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
              />
              <input
                type="number"
                placeholder="M (g)"
                value={f}
                onChange={(e) => setF(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
              />
              <input
                type="number"
                placeholder="UH (g)"
                value={c}
                onChange={(e) => setC(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
              />
              <input
                type="number"
                placeholder="kcal"
                value={kcal}
                onChange={(e) => setKcal(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
              />
              <button
                type="submit"
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl py-2 flex items-center justify-center gap-1 transition"
              >
                <Plus size={14} /> Dodaj
              </button>
            </div>
          </form>

          {/* Logged Entries List */}
          {entries.length > 0 && (
            <div className="space-y-1.5">
              {entries.map((e) => {
                const isEditing = editingId === e.id;

                if (isEditing) {
                  return (
                    <div
                      key={e.id}
                      className="bg-slate-950 border border-emerald-500/40 rounded-xl p-2.5 space-y-2 text-xs"
                    >
                      <input
                        type="text"
                        value={editName}
                        onChange={(ev) => setEditName(ev.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-100"
                      />
                      <div className="grid grid-cols-4 gap-1.5">
                        <input
                          type="number"
                          placeholder="P"
                          value={editP}
                          onChange={(ev) => setEditP(ev.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-100"
                        />
                        <input
                          type="number"
                          placeholder="M"
                          value={editF}
                          onChange={(ev) => setEditF(ev.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-100"
                        />
                        <input
                          type="number"
                          placeholder="UH"
                          value={editC}
                          onChange={(ev) => setEditC(ev.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-100"
                        />
                        <input
                          type="number"
                          placeholder="kcal"
                          value={editKcal}
                          onChange={(ev) => setEditKcal(ev.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-100"
                        />
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 flex items-center gap-1"
                        >
                          <X size={13} /> Otkaži
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(e.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 flex items-center gap-1"
                        >
                          <Check size={13} /> Sačuvaj
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={e.id}
                    className="flex items-center justify-between bg-slate-950/70 border border-slate-800/80 rounded-xl px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-200">{e.name}</p>
                      <p className="text-[11px] text-slate-400">
                        P: {e.protein_g}g • M: {e.fat_g}g • UH: {e.carbs_g}g •{' '}
                        <span className="text-emerald-400 font-medium">
                          {e.calories} kcal
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(e)}
                        className="text-slate-400 hover:text-emerald-400 p-1"
                        aria-label="Izmeni unos"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(e.id)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                        aria-label="Obriši unos"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ProgressBar({
  label,
  current,
  target,
  unit,
  large = false,
}: {
  label: string;
  current: number;
  target: number;
  unit: string;
  large?: boolean;
}) {
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  const isOver = current > target;
  const diff = Math.round(target - current);

  return (
    <div
      className={`bg-slate-950/70 border border-slate-800/80 rounded-xl ${
        large ? 'p-3.5 space-y-2' : 'p-2.5 space-y-1.5'
      }`}
    >
      <div
        className={`flex items-baseline justify-between gap-2 ${
          large ? 'text-sm' : 'text-xs'
        }`}
      >
        <span className="font-semibold text-slate-200">{label}</span>
        <span
          className={`tabular-nums ${
            isOver ? 'text-rose-400 font-bold' : 'text-emerald-400 font-semibold'
          }`}
        >
          {Math.round(current)} / {target} {unit}
        </span>
      </div>
      <div
        className={`${
          large ? 'h-2.5 sm:h-3' : 'h-1.5'
        } bg-slate-800 rounded-full overflow-hidden`}
      >
        <div
          className={`h-full rounded-full transition-all ${
            isOver ? 'bg-rose-500' : 'bg-emerald-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className={large ? 'text-[11px] text-slate-400' : 'text-[10px] text-slate-400'}>
        {isOver
          ? `Prekoračeno za ${Math.abs(diff)} ${unit}`
          : `Preostalo: ${diff} ${unit}`}
      </p>
    </div>
  );
}
