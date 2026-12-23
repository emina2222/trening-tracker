import { Flame, Footprints, Scale, Zap } from 'lucide-react';

interface DailyMetricsProps {
  selectedDate: string;
  protein: string;
  setProtein: (v: string) => void;
  fat: string;
  setFat: (v: string) => void;
  carbs: string;
  setCarbs: (v: string) => void;
  caloriesIn: string;
  setCaloriesIn: (v: string) => void;
  steps: string;
  setSteps: (v: string) => void;
  caloriesBurned: string;
  setCaloriesBurned: (v: string) => void;
  bodyWeight: string;
  setBodyWeight: (v: string) => void;
}

export function DailyMetricsCard({
  selectedDate,
  protein,
  setProtein,
  fat,
  setFat,
  carbs,
  setCarbs,
  caloriesIn,
  setCaloriesIn,
  steps,
  setSteps,
  caloriesBurned,
  setCaloriesBurned,
  bodyWeight,
  setBodyWeight,
}: DailyMetricsProps) {
  const isSunday = new Date(selectedDate + 'T12:00:00').getDay() === 0;

  return (
    <div className="space-y-4">
      {/* Macros Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400">
              <Flame size={16} />
            </span>
            Dnevni unos
          </h2>
          <span className="text-[11px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
            PureFuel
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <MetricInput label="Protein" unit="g" value={protein} onChange={setProtein} accent="border-sky-500/30 focus-within:border-sky-400" />
          <MetricInput label="Masti" unit="g" value={fat} onChange={setFat} accent="border-amber-500/30 focus-within:border-amber-400" />
          <MetricInput label="UH" unit="g" value={carbs} onChange={setCarbs} accent="border-violet-500/30 focus-within:border-violet-400" />
          <MetricInput label="Kalorije" unit="kcal" value={caloriesIn} onChange={setCaloriesIn} accent="border-emerald-500/30 focus-within:border-emerald-400" />
        </div>
      </div>

      {/* Activity Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-teal-500/15 text-teal-400">
              <Footprints size={18} />
            </span>
            <div>
              <p className="text-xs text-slate-400">Broj koraka</p>
              <input
                type="number"
                placeholder="0"
                value={steps}
                onChange={(e) => setSteps(e.target.value)}
                className="w-28 bg-transparent text-lg font-bold text-slate-100 focus:outline-none placeholder:text-slate-600"
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-orange-500/15 text-orange-400">
              <Zap size={18} />
            </span>
            <div>
              <p className="text-xs text-slate-400">Potrošene kcal</p>
              <input
                type="number"
                placeholder="0"
                value={caloriesBurned}
                onChange={(e) => setCaloriesBurned(e.target.value)}
                className="w-28 bg-transparent text-lg font-bold text-slate-100 focus:outline-none placeholder:text-slate-600"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Body Weight */}
      <div
        className={`rounded-2xl p-4 border shadow-lg flex items-center justify-between ${
          isSunday
            ? 'bg-indigo-950/40 border-indigo-500/50'
            : 'bg-slate-900/90 border-slate-800'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-400">
            <Scale size={18} />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-100">Telesna kilaža</p>
            <p className="text-xs text-slate-400">
              {isSunday ? 'Nedeljno merenje (danas)' : 'Unos svake nedelje'}
            </p>
          </div>
        </div>
        <div className="flex items-baseline gap-1.5 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">
          <input
            type="number"
            step="0.1"
            placeholder="0.0"
            value={bodyWeight}
            onChange={(e) => setBodyWeight(e.target.value)}
            className="w-16 bg-transparent text-right text-base font-bold text-slate-100 focus:outline-none placeholder:text-slate-600"
          />
          <span className="text-xs font-medium text-slate-400">kg</span>
        </div>
      </div>
    </div>
  );
}

function MetricInput({
  label,
  unit,
  value,
  onChange,
  accent,
}: {
  label: string;
  unit: string;
  value: string;
  onChange: (v: string) => void;
  accent: string;
}) {
  return (
    <div className={`bg-slate-950/80 border rounded-xl px-3 py-2.5 transition ${accent}`}>
      <span className="text-[11px] font-medium text-slate-400 block">{label}</span>
      <div className="flex items-baseline justify-between mt-1">
        <input
          type="number"
          placeholder="0"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent text-base font-bold text-slate-100 focus:outline-none placeholder:text-slate-700"
        />
        <span className="text-[11px] text-slate-500 ml-1">{unit}</span>
      </div>
    </div>
  );
}
