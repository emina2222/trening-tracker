import { useEffect, useMemo, useState } from 'react';
import Model, { type IExerciseData, type Muscle } from 'react-body-highlighter';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Footprints,
  Scale,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface WeightRow {
  date: string;
  body_weight_kg: number;
}

interface StepsRow {
  date: string;
  steps: number;
}

interface LogExerciseRow {
  exercise: {
    name: string;
    muscle_groups: string[] | null;
  } | null;
}

const getTodayIso = () => new Date().toISOString().split('T')[0];

const formatDisplayDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

const shiftIsoDate = (iso: string, days: number) => {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export function AnalyticsPage() {
  const [selectedDate, setSelectedDate] = useState(getTodayIso());
  const [loadingCharts, setLoadingCharts] = useState(true);
  const [loadingMuscles, setLoadingMuscles] = useState(true);
  const [weights, setWeights] = useState<WeightRow[]>([]);
  const [stepsData, setStepsData] = useState<StepsRow[]>([]);
  const [muscleData, setMuscleData] = useState<IExerciseData[]>([]);

  // Load weight & steps charts once
  useEffect(() => {
    const loadCharts = async () => {
      setLoadingCharts(true);
      const since = new Date();
      since.setDate(since.getDate() - 30);
      const sinceIso = since.toISOString().split('T')[0];

      const [{ data: wRows }, { data: sRows }] = await Promise.all([
        supabase
          .from('weekly_metrics')
          .select('date, body_weight_kg')
          .order('date', { ascending: true }),
        supabase
          .from('daily_metrics')
          .select('date, steps')
          .gte('date', sinceIso)
          .gt('steps', 0)
          .order('date', { ascending: true }),
      ]);

      setWeights((wRows ?? []) as WeightRow[]);
      setStepsData((sRows ?? []) as StepsRow[]);
      setLoadingCharts(false);
    };

    loadCharts();
  }, []);

  // Load muscle activation strictly for selectedDate
  useEffect(() => {
    const loadMusclesForDate = async () => {
      setLoadingMuscles(true);

      const { data: logRows, error } = await supabase
        .from('exercise_logs')
        .select(
          'exercise:exercises(name, muscle_groups), workout_log:workout_logs!inner(date)'
        )
        .eq('workout_log.date', selectedDate);

      if (error) {
        console.error('Error loading muscle data:', error);
        setMuscleData([]);
        setLoadingMuscles(false);
        return;
      }

      const freqMap = new Map<string, { muscles: Muscle[]; count: number }>();
      for (const row of (logRows ?? []) as unknown as LogExerciseRow[]) {
        const ex = row.exercise;
        if (!ex || !ex.muscle_groups?.length) continue;
        const existing = freqMap.get(ex.name);
        if (existing) {
          existing.count += 1;
        } else {
          freqMap.set(ex.name, {
            muscles: ex.muscle_groups as Muscle[],
            count: 1,
          });
        }
      }

      setMuscleData(
        Array.from(freqMap.entries()).map(([name, val]) => ({
          name,
          muscles: val.muscles,
          frequency: val.count,
        }))
      );
      setLoadingMuscles(false);
    };

    loadMusclesForDate();
  }, [selectedDate]);

  const shortWeights = useMemo(
    () => weights.map((w) => ({ ...w, label: w.date.slice(5) })),
    [weights]
  );

  const shortSteps = useMemo(
    () => stepsData.map((s) => ({ ...s, label: s.date.slice(5) })),
    [stepsData]
  );

  return (
    <div className="space-y-4">
      {/* Daily Muscle Anatomy Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 shrink-0">
              <Activity size={16} />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-100 leading-tight">
                Aktivacija mišića
              </h2>
              <p className="text-[11px] text-slate-400">Izabrani datum</p>
            </div>
          </div>

          {/* Full-width, easy-to-tap dd/MM/yyyy date control */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate((prev) => shiftIsoDate(prev, -1))}
              className="p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-300 hover:border-emerald-500 hover:text-emerald-400 transition shrink-0"
              aria-label="Prethodni dan"
            >
              <ChevronLeft size={18} />
            </button>

            <div className="relative flex-1">
              <div className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-100 flex items-center justify-center gap-2 pointer-events-none">
                <Calendar size={16} className="text-emerald-400" />
                <span>{formatDisplayDate(selectedDate)}</span>
              </div>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                aria-label="Izaberi datum"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={() => setSelectedDate((prev) => shiftIsoDate(prev, 1))}
              className="p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-300 hover:border-emerald-500 hover:text-emerald-400 transition shrink-0"
              aria-label="Sledeći dan"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 justify-items-center bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
          <Model
            data={muscleData}
            type="anterior"
            highlightedColors={['#065f46', '#10b981', '#34d399']}
            style={{ width: '100%', maxWidth: '150px' }}
          />
          <Model
            data={muscleData}
            type="posterior"
            highlightedColors={['#065f46', '#10b981', '#34d399']}
            style={{ width: '100%', maxWidth: '150px' }}
          />
        </div>

        {loadingMuscles ? (
          <p className="text-[11px] text-slate-400 text-center">
            Učitavam trening za izabrani datum...
          </p>
        ) : muscleData.length === 0 ? (
          <p className="text-[11px] text-slate-400 text-center">
            Nema zabeleženih mišićnih grupa za {formatDisplayDate(selectedDate)}.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5 justify-center pt-1">
            {muscleData.map((ex) => (
              <span
                key={ex.name}
                className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full"
              >
                {ex.name} ({ex.frequency})
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Weekly Body Weight Chart */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-400">
            <Scale size={16} />
          </span>
          <h2 className="text-sm font-semibold text-slate-100">Telesna kilaža (kg)</h2>
        </div>

        {loadingCharts ? (
          <p className="text-xs text-slate-400 text-center py-6">Učitavam...</p>
        ) : shortWeights.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">
            Još nema unetih merenja kilaže.
          </p>
        ) : (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={shortWeights}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="body_weight_kg"
                  name="kg"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#10b981' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Daily Steps Chart */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-teal-500/15 text-teal-400">
            <Footprints size={16} />
          </span>
          <h2 className="text-sm font-semibold text-slate-100">Dnevni koraci</h2>
        </div>

        {loadingCharts ? (
          <p className="text-xs text-slate-400 text-center py-6">Učitavam...</p>
        ) : shortSteps.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">
            Još nema unetih koraka.
          </p>
        ) : (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={shortSteps}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="steps" name="Koraci" fill="#14b8a6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
