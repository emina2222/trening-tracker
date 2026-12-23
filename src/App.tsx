import { useEffect, useState } from 'react';
import { Calendar, Dumbbell, Flame, Footprints, Save, Scale } from 'lucide-react';
import { supabase } from './lib/supabase';
import type { SetInput, WorkoutTemplate } from './types';

function formatDate(d: Date) {
  return d.toISOString().split('T')[0];
}

export default function App() {
  const [selectedDate, setSelectedDate] = useState<string>(formatDate(new Date()));
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [setInputs, setSetInputs] = useState<Record<string, SetInput[]>>({});
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>('');

  // Daily metrics
  const [protein, setProtein] = useState('');
  const [fat, setFat] = useState('');
  const [carbs, setCarbs] = useState('');
  const [caloriesIn, setCaloriesIn] = useState('');
  const [steps, setSteps] = useState('');
  const [caloriesBurned, setCaloriesBurned] = useState('');

  // Weekly body weight (Sunday)
  const [bodyWeight, setBodyWeight] = useState('');
  const isSunday = new Date(selectedDate + 'T12:00:00').getDay() === 0;

  // Load templates & check PureFuel URL params once
  useEffect(() => {
    const loadTemplates = async () => {
      const { data, error } = await supabase
        .from('workout_templates')
        .select(`
          id,
          name,
          template_exercises (
            id,
            target_sets,
            target_reps,
            target_rpe,
            duration_note,
            order_index,
            exercise:exercises (*)
          )
        `)
        .order('name');

      if (!error && data) {
        const sorted = (data as unknown as WorkoutTemplate[]).map((t) => ({
          ...t,
          template_exercises: [...t.template_exercises].sort(
            (a, b) => a.order_index - b.order_index
          ),
        }));
        setTemplates(sorted);
      }
    };

    loadTemplates();

    // PureFuel URL handoff support: ?p=140&f=60&c=200&kcal=1900
    const params = new URLSearchParams(window.location.search);
    if (params.get('p')) setProtein(params.get('p')!);
    if (params.get('f')) setFat(params.get('f')!);
    if (params.get('c')) setCarbs(params.get('c')!);
    if (params.get('kcal')) setCaloriesIn(params.get('kcal')!);
  }, []);

  // Load daily & weekly metrics when date changes
  useEffect(() => {
    const loadDayData = async () => {
      const { data: daily } = await supabase
        .from('daily_metrics')
        .select('*')
        .eq('date', selectedDate)
        .maybeSingle();

      if (daily) {
        setProtein(daily.protein_g?.toString() ?? '');
        setFat(daily.fat_g?.toString() ?? '');
        setCarbs(daily.carbs_g?.toString() ?? '');
        setCaloriesIn(daily.calories_in?.toString() ?? '');
        setSteps(daily.steps?.toString() ?? '');
        setCaloriesBurned(daily.calories_burned?.toString() ?? '');
      }

      const { data: weekly } = await supabase
        .from('weekly_metrics')
        .select('*')
        .eq('date', selectedDate)
        .maybeSingle();

      setBodyWeight(weekly?.body_weight_kg?.toString() ?? '');
    };

    loadDayData();
  }, [selectedDate]);

  // Pre-fill set inputs when a template (Set 1–4) is selected
  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;

    const initial: Record<string, SetInput[]> = {};
    tpl.template_exercises.forEach((te) => {
      const count = te.target_sets ?? 1;
      initial[te.exercise.id] = Array.from({ length: count }, (_, idx) => ({
        exercise_id: te.exercise.id,
        set_number: idx + 1,
        reps: te.target_reps?.toString() ?? '',
        weight_kg: '',
        rpe: te.target_rpe?.toString() ?? '',
        duration_minutes: '',
      }));
    });
    setSetInputs(initial);
  };

  const updateSetField = (
    exerciseId: string,
    index: number,
    field: keyof SetInput,
    value: string
  ) => {
    setSetInputs((prev) => ({
      ...prev,
      [exerciseId]: prev[exerciseId].map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      ),
    }));
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setStatusMsg('');
    try {
      // 1. Save Daily Metrics
      await supabase.from('daily_metrics').upsert({
        date: selectedDate,
        protein_g: Number(protein) || 0,
        fat_g: Number(fat) || 0,
        carbs_g: Number(carbs) || 0,
        calories_in: Number(caloriesIn) || 0,
        steps: Number(steps) || 0,
        calories_burned: Number(caloriesBurned) || 0,
      });

      // 2. Save Weekly Body Weight if entered
      if (bodyWeight) {
        await supabase.from('weekly_metrics').upsert(
          { date: selectedDate, body_weight_kg: Number(bodyWeight) },
          { onConflict: 'date' }
        );
      }

      // 3. Save Workout Log + Sets if a template is chosen
      if (selectedTemplateId) {
        const { data: workout, error: wErr } = await supabase
          .from('workout_logs')
          .insert({
            date: selectedDate,
            template_id: selectedTemplateId,
          })
          .select()
          .single();

        if (wErr) throw wErr;

        const rows = Object.values(setInputs)
          .flat()
          .map((s) => ({
            workout_log_id: workout.id,
            exercise_id: s.exercise_id,
            set_number: s.set_number,
            reps: s.reps ? Number(s.reps) : null,
            weight_kg: s.weight_kg ? Number(s.weight_kg) : null,
            rpe: s.rpe ? Number(s.rpe) : null,
            duration_minutes: s.duration_minutes ? Number(s.duration_minutes) : null,
          }));

        if (rows.length > 0) {
          const { error: sErr } = await supabase.from('exercise_logs').insert(rows);
          if (sErr) throw sErr;
        }
      }

      setStatusMsg('Sačuvano u bazu.');
    } catch (err) {
      console.error(err);
      setStatusMsg('Greška pri čuvanju.');
    } finally {
      setSaving(false);
    }
  };

  const activeTemplate = templates.find((t) => t.id === selectedTemplateId);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 max-w-2xl mx-auto space-y-6">
      {/* Header & Date */}
      <header className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <Dumbbell className="text-emerald-400" />
          <h1 className="text-xl font-bold">Trening Tracker</h1>
        </div>
        <div className="flex items-center gap-2">
          <Calendar size={18} className="text-slate-400" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-sm"
          />
        </div>
      </header>

      {/* Dnevni unos */}
      <section className="bg-slate-900 rounded-xl p-4 border border-slate-800 space-y-3">
        <h2 className="font-semibold flex items-center gap-2 text-emerald-400">
          <Flame size={18} /> Dnevni unos
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <label className="space-y-1">
            <span className="text-slate-400">Protein (g)</span>
            <input
              type="number"
              value={protein}
              onChange={(e) => setProtein(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Masti (g)</span>
            <input
              type="number"
              value={fat}
              onChange={(e) => setFat(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">UH (g)</span>
            <input
              type="number"
              value={carbs}
              onChange={(e) => setCarbs(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Kalorije</span>
            <input
              type="number"
              value={caloriesIn}
              onChange={(e) => setCaloriesIn(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5"
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm pt-2 border-t border-slate-800">
          <label className="space-y-1">
            <span className="text-slate-400 flex items-center gap-1">
              <Footprints size={14} /> Broj koraka
            </span>
            <input
              type="number"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Potrošene kcal</span>
            <input
              type="number"
              value={caloriesBurned}
              onChange={(e) => setCaloriesBurned(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5"
            />
          </label>
        </div>
      </section>

      {/* Nedeljni unos (highlights on Sunday) */}
      <section className={`rounded-xl p-4 border ${isSunday ? 'bg-indigo-950/40 border-indigo-500/50' : 'bg-slate-900 border-slate-800'}`}>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold flex items-center gap-2 text-indigo-300">
            <Scale size={18} /> Telesna kilaža {isSunday && '(Nedeljno merenje)'}
          </h2>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="0.1"
              placeholder="npr. 82.5"
              value={bodyWeight}
              onChange={(e) => setBodyWeight(e.target.value)}
              className="w-24 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-sm text-right"
            />
            <span className="text-sm text-slate-400">kg</span>
          </div>
        </div>
      </section>

      {/* Trening Logger */}
      <section className="bg-slate-900 rounded-xl p-4 border border-slate-800 space-y-4">
        <h2 className="font-semibold text-lg">Izaberi set vežbi</h2>
        <div className="grid grid-cols-4 gap-2">
          {templates.map((t) => (
            <button
              key={t.id}
              onClick={() => handleSelectTemplate(t.id)}
              className={`py-2 px-3 rounded-lg text-sm font-medium border transition ${
                selectedTemplateId === t.id
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        {activeTemplate && (
          <div className="space-y-4 pt-2">
            {activeTemplate.template_exercises.map((te) => {
              const ex = te.exercise;
              const rows = setInputs[ex.id] || [];
              return (
                <div key={te.id} className="bg-slate-950 rounded-lg p-3 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <h3 className="font-medium">{ex.name}</h3>
                    <span className="text-xs text-slate-400">
                      {ex.is_cardio
                        ? `${te.duration_note} • RPE ${te.target_rpe}`
                        : `Cilj: ${te.target_sets}/${te.target_reps}/${te.target_rpe}`}
                    </span>
                  </div>

                  {rows.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-4 gap-2 text-xs items-center">
                      <span className="text-slate-400">Set {row.set_number}</span>
                      {ex.is_cardio ? (
                        <input
                          type="number"
                          placeholder="Minuti"
                          value={row.duration_minutes}
                          onChange={(e) =>
                            updateSetField(ex.id, idx, 'duration_minutes', e.target.value)
                          }
                          className="col-span-2 bg-slate-900 border border-slate-700 rounded px-2 py-1"
                        />
                      ) : (
                        <>
                          <input
                            type="number"
                            placeholder="kg"
                            value={row.weight_kg}
                            onChange={(e) =>
                              updateSetField(ex.id, idx, 'weight_kg', e.target.value)
                            }
                            className="bg-slate-900 border border-slate-700 rounded px-2 py-1"
                          />
                          <input
                            type="number"
                            placeholder="Pon."
                            value={row.reps}
                            onChange={(e) =>
                              updateSetField(ex.id, idx, 'reps', e.target.value)
                            }
                            className="bg-slate-900 border border-slate-700 rounded px-2 py-1"
                          />
                        </>
                      )}
                      <input
                        type="number"
                        step="0.5"
                        placeholder="RPE"
                        value={row.rpe}
                        onChange={(e) =>
                          updateSetField(ex.id, idx, 'rpe', e.target.value)
                        }
                        className="bg-slate-900 border border-slate-700 rounded px-2 py-1"
                      />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Save Button */}
      <div className="space-y-2 pb-10">
        <button
          onClick={handleSaveAll}
          disabled={saving}
          className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center gap-2 transition disabled:opacity-50"
        >
          <Save size={18} />
          {saving ? 'Čuvam...' : 'Sačuvaj dan'}
        </button>
        {statusMsg && (
          <p className="text-center text-sm text-emerald-400">{statusMsg}</p>
        )}
      </div>
    </div>
  );
}
