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
import { Activity, Footprints, Scale } from 'lucide-react';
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

export function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [weights, setWeights] = useState<WeightRow[]>([]);
  const [stepsData, setStepsData] = useState<StepsRow[]>([]);
  const [muscleData, setMuscleData] = useState<IExerciseData[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const since = new Date();
      since.setDate(since.getDate() - 30);
      const sinceIso = since.toISOString().split('T')[0];

      const [{ data: wRows }, { data: sRows }, { data: logRows }] =
        await Promise.all([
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
        supabase
            .from('exercise_logs')
            .select('exercise:exercises(name, muscle_groups), workout_log:workout_logs!inner(date)')
            .gte('workout_log.date', sinceIso),
        ]);

      setWeights((wRows ?? []) as WeightRow[]);
      setStepsData((sRows ?? []) as StepsRow[]);

      // Aggregate frequency per exercise for react-body-highlighter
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

      setLoading(false);
    };

    load();
  }, []);

  const shortWeights = useMemo(
    () => weights.map((w) => ({ ...w, label: w.date.slice(5) })),
    [weights]
  );

  const shortSteps = useMemo(
    () => stepsData.map((s) => ({ ...s, label: s.date.slice(5) })),
    [stepsData]
  );

  if (loading) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-400">
        Učitavam analitiku...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Muscle Anatomy Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400">
            <Activity size={16} />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-100 leading-tight">
              Aktivacija mišića (poslednjih 30 dana)
            </h2>
            <p className="text-[11px] text-slate-400">
              Intenzitet boje prati broj odrađenih serija
            </p>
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

        {muscleData.length === 0 && (
          <p className="text-[11px] text-slate-400 text-center">
            Nema zabeleženih treninga sa označenim mišićnim grupama.
          </p>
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

        {shortWeights.length === 0 ? (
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

        {shortSteps.length === 0 ? (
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
