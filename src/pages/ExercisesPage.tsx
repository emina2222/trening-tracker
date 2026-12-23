import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ExerciseManager } from '../components/ExerciseManager';
import type { Exercise, WorkoutTemplate } from '../types';

export function ExercisesPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);

    const [{ data: exData }, { data: tplData }] = await Promise.all([
      supabase.from('exercises').select('*').order('name'),
      supabase
        .from('workout_templates')
        .select(`
          id,
          name,
          is_archived,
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
        .order('name'),
    ]);

    if (exData) setExercises(exData as Exercise[]);
    if (tplData) {
      const sorted = (tplData as unknown as WorkoutTemplate[]).map((t) => ({
        ...t,
        template_exercises: [...t.template_exercises].sort(
          (a, b) => a.order_index - b.order_index
        ),
      }));
      setTemplates(sorted);
    }

    if (showSpinner) setLoading(false);
  };

  useEffect(() => {
    loadData(true);
  }, []);

  if (loading) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-400">
        Učitavam vežbe i setove...
      </div>
    );
  }

  return (
    <ExerciseManager
      exercises={exercises}
      templates={templates}
      onRefresh={() => loadData(false)}
    />
  );
}
