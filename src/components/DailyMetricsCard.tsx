import { useState } from 'react';
import { ChevronDown, ChevronUp, Footprints, Lock, Scale, Zap } from 'lucide-react';

interface DailyMetricsProps {
  selectedDate: string;
  steps: string;
  setSteps: (v: string) => void;
  caloriesBurned: string;
  setCaloriesBurned: (v: string) => void;
  bodyWeight: string;
  setBodyWeight: (v: string) => void;
  isWeightLockedForDay: boolean;
  weeklyEntryDate: string | null;
  weeklyEntryWeight: string | null;
}

export function DailyMetricsCard({
  selectedDate,
  steps,
  setSteps,
  caloriesBurned,
  setCaloriesBurned,
  bodyWeight,
  setBodyWeight,
  isWeightLockedForDay,
  weeklyEntryDate,
  weeklyEntryWeight,
}: DailyMetricsProps) {
  const [expanded, setExpanded] = useState(true);
  const isSunday = new Date(selectedDate + 'T12:00:00').getDay() === 0;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-lg overflow-hidden">
      {/* Collapsible Header */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-800/40 transition"
      >
        <div className="flex items-center gap-2.5">
          <span className="p-1.5 rounded-lg bg-teal-500/15 text-teal-400">
            <Footprints size={16} />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-100 leading-tight">
              Aktivnost i kilaža
            </h2>
            {!expanded && (
              <p className="text-[11px] text-slate-400 mt-0.5">
                {steps || 0} koraka • {caloriesBurned || 0} kcal
                {bodyWeight
                  ? ` • ${bodyWeight} kg`
                  : weeklyEntryWeight
                  ? ` • ${weeklyEntryWeight} kg (uneto)`
                  : ''}
              </p>
            )}
          </div>
        </div>

        <span className="text-slate-400 p-1">
          {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </span>
      </button>

      {/* Collapsible Body */}
      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-slate-800/80 pt-3">
          {/* Activity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
              <span className="p-2 rounded-lg bg-teal-500/15 text-teal-400">
                <Footprints size={16} />
              </span>
              <div>
                <p className="text-[11px] text-slate-400">Broj koraka</p>
                <input
                  type="number"
                  placeholder="0"
                  value={steps}
                  onChange={(e) => setSteps(e.target.value)}
                  className="w-28 bg-transparent text-base font-bold text-slate-100 focus:outline-none placeholder:text-slate-600"
                />
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
              <span className="p-2 rounded-lg bg-orange-500/15 text-orange-400">
                <Zap size={16} />
              </span>
              <div>
                <p className="text-[11px] text-slate-400">Potrošene kcal</p>
                <input
                  type="number"
                  placeholder="0"
                  value={caloriesBurned}
                  onChange={(e) => setCaloriesBurned(e.target.value)}
                  className="w-28 bg-transparent text-base font-bold text-slate-100 focus:outline-none placeholder:text-slate-600"
                />
              </div>
            </div>
          </div>

          {/* Weekly Body Weight */}
          <div
            className={`rounded-xl p-3 border flex items-center justify-between gap-2 ${
              isWeightLockedForDay
                ? 'bg-slate-950/40 border-slate-800 opacity-75'
                : isSunday
                ? 'bg-indigo-950/40 border-indigo-500/50'
                : 'bg-slate-950/70 border-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="p-2 rounded-lg bg-indigo-500/15 text-indigo-400">
                {isWeightLockedForDay ? <Lock size={16} /> : <Scale size={16} />}
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-100">Telesna kilaža</p>
                <p className="text-[11px] text-slate-400">
                  {isWeightLockedForDay
                    ? `Već uneto ove nedelje (${weeklyEntryDate}): ${weeklyEntryWeight} kg`
                    : isSunday
                    ? 'Nedeljno merenje (danas)'
                    : 'Dozvoljen 1 unos nedeljno'}
                </p>
              </div>
            </div>

            <div className="flex items-baseline gap-1.5 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5">
              <input
                type="number"
                step="0.1"
                placeholder="0.0"
                disabled={isWeightLockedForDay}
                value={isWeightLockedForDay ? weeklyEntryWeight ?? '' : bodyWeight}
                onChange={(e) => setBodyWeight(e.target.value)}
                className="w-16 bg-transparent text-right text-sm font-bold text-slate-100 focus:outline-none placeholder:text-slate-600 disabled:text-slate-500 disabled:cursor-not-allowed"
              />
              <span className="text-[11px] font-medium text-slate-400">kg</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
