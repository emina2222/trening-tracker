import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { SetInput, WorkoutTemplate } from '../types';

interface SavedExerciseLog {
  exercise_id: string;
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  rpe: number | null;
  duration_minutes: number | null;
}

export function useWorkoutLogger(selectedDate: string) {
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [existingLogId, setExistingLogId] = useState<string | null>(null);
  const [setInputs, setSetInputs] = useState<Record<string, SetInput[]>>({});
  const [durationMinutes, setDurationMinutes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [warning, setWarning] = useState('');

  // 1. Load templates once
  useEffect(() => {
    const loadTemplates = async () => {
      const { data, error } = await supabase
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
  }, []);

  // Helper to build empty/pre-filled inputs from a template
  const buildEmptyInputs = (tpl: WorkoutTemplate) => {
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
    return initial;
  };

  // 2. Whenever date or templates change, check if a workout is already logged
  useEffect(() => {
    if (templates.length === 0) return;

    const loadExistingWorkout = async () => {
      setLoading(true);
      setStatus('');
      setWarning('');

      const { data: existing, error } = await supabase
        .from('workout_logs')
        .select(`
          id,
          template_id,
          duration_minutes,
          exercise_logs (
            exercise_id,
            set_number,
            reps,
            weight_kg,
            rpe,
            duration_minutes
          )
        `)
        .eq('date', selectedDate)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error || !existing) {
        setExistingLogId(null);
        setSelectedTemplateId('');
        setDurationMinutes('');
        setSetInputs({});
        setLoading(false);
        return;
      }

      setExistingLogId(existing.id);
      setSelectedTemplateId(existing.template_id ?? '');
      setDurationMinutes(existing.duration_minutes?.toString() ?? '');

      const tpl = templates.find((t) => t.id === existing.template_id);
      const baseInputs = tpl ? buildEmptyInputs(tpl) : {};
      const savedLogs = (existing.exercise_logs ?? []) as SavedExerciseLog[];

      // Merge saved sets onto the template inputs (keeping any extra sets added)
      const grouped: Record<string, SetInput[]> = { ...baseInputs };

      const byExercise: Record<string, SavedExerciseLog[]> = {};
      savedLogs.forEach((log) => {
        if (!byExercise[log.exercise_id]) byExercise[log.exercise_id] = [];
        byExercise[log.exercise_id].push(log);
      });

      Object.entries(byExercise).forEach(([exerciseId, logs]) => {
        const sortedLogs = [...logs].sort((a, b) => a.set_number - b.set_number);
        const existingRows = grouped[exerciseId] ?? [];
        const maxLen = Math.max(existingRows.length, sortedLogs.length);

        grouped[exerciseId] = Array.from({ length: maxLen }, (_, idx) => {
          const saved = sortedLogs.find((l) => l.set_number === idx + 1) ?? sortedLogs[idx];
          const fallback = existingRows[idx];
          if (saved) {
            return {
              exercise_id: exerciseId,
              set_number: idx + 1,
              reps: saved.reps?.toString() ?? '',
              weight_kg: saved.weight_kg?.toString() ?? '',
              rpe: saved.rpe?.toString() ?? '',
              duration_minutes: saved.duration_minutes?.toString() ?? '',
            };
          }
          return (
            fallback ?? {
              exercise_id: exerciseId,
              set_number: idx + 1,
              reps: '',
              weight_kg: '',
              rpe: '',
              duration_minutes: '',
            }
          );
        });
      });

      setSetInputs(grouped);
      setLoading(false);
    };

    loadExistingWorkout();
  }, [selectedDate, templates]);

  const selectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    setStatus('');
    setWarning('');
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;
    setSetInputs(buildEmptyInputs(tpl));
  };

  const updateSetField = (
    exerciseId: string,
    index: number,
    field: keyof SetInput,
    value: string
  ) => {
    setWarning('');
    setSetInputs((prev) => ({
      ...prev,
      [exerciseId]: prev[exerciseId].map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      ),
    }));
  };

  const addSet = (exerciseId: string) => {
    setSetInputs((prev) => {
      const current = prev[exerciseId] || [];
      const last = current[current.length - 1];
      return {
        ...prev,
        [exerciseId]: [
          ...current,
          {
            exercise_id: exerciseId,
            set_number: current.length + 1,
            reps: last?.reps ?? '',
            weight_kg: last?.weight_kg ?? '',
            rpe: last?.rpe ?? '',
            duration_minutes: last?.duration_minutes ?? '',
          },
        ],
      };
    });
  };

  const removeSet = (exerciseId: string, index: number) => {
    setSetInputs((prev) => {
      const filtered = (prev[exerciseId] || [])
        .filter((_, i) => i !== index)
        .map((row, idx) => ({ ...row, set_number: idx + 1 }));
      return { ...prev, [exerciseId]: filtered };
    });
  };

  const activeTemplate = templates.find((t) => t.id === selectedTemplateId);

  const getMissingSetsInfo = () => {
    if (!activeTemplate) return { missingSets: 0, missingExercises: [] as string[] };
    let missingSets = 0;
    const missingExercises: string[] = [];

    activeTemplate.template_exercises.forEach((te) => {
      const ex = te.exercise;
      const rows = setInputs[ex.id] || [];
      const target = te.target_sets ?? 1;
      let exMissing = 0;

      for (let i = 0; i < target; i++) {
        const row = rows[i];
        if (!row) {
          exMissing++;
        } else if (ex.is_cardio && !row.duration_minutes.trim()) {
          exMissing++;
        } else if (!ex.is_cardio && (!row.weight_kg.trim() || !row.reps.trim())) {
          exMissing++;
        }
      }

      if (exMissing > 0) {
        missingSets += exMissing;
        missingExercises.push(ex.name);
      }
    });

    return { missingSets, missingExercises };
  };

  const saveWorkout = async (force = false) => {
    if (!selectedTemplateId) return;

    if (!force) {
      const { missingSets, missingExercises } = getMissingSetsInfo();
      if (missingSets > 0) {
        setWarning(
          `Niste popunili sve predefinisane setove (${missingSets} nedostaje: ${missingExercises.join(', ')}). Kliknite ponovo da sačuvate svakako.`
        );
        return;
      }
    }

    setSaving(true);
    setStatus('');
    setWarning('');
    try {
      let workoutId = existingLogId;

      if (workoutId) {
        // Update existing workout header
        const { error: uErr } = await supabase
          .from('workout_logs')
          .update({
            template_id: selectedTemplateId,
            duration_minutes: durationMinutes ? Number(durationMinutes) : null,
          })
          .eq('id', workoutId);
        if (uErr) throw uErr;

        // Replace exercise_logs for this workout
        const { error: dErr } = await supabase
          .from('exercise_logs')
          .delete()
          .eq('workout_log_id', workoutId);
        if (dErr) throw dErr;
      } else {
        // Create new workout log
        const { data: workout, error: wErr } = await supabase
          .from('workout_logs')
          .insert({
            date: selectedDate,
            template_id: selectedTemplateId,
            duration_minutes: durationMinutes ? Number(durationMinutes) : null,
          })
          .select()
          .single();

        if (wErr) throw wErr;
        workoutId = workout.id;
        setExistingLogId(workoutId);
      }

      const rows = Object.values(setInputs)
        .flat()
        .filter((s) => s.weight_kg || s.reps || s.duration_minutes)
        .map((s) => ({
          workout_log_id: workoutId,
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

      setStatus(existingLogId ? 'Trening ažuriran.' : 'Trening sačuvan.');
    } catch (err) {
      console.error(err);
      setStatus('Greška pri čuvanju treninga.');
    } finally {
      setSaving(false);
    }
  };

    const visibleTemplates = templates.filter(
      (t) => !t.is_archived || t.id === selectedTemplateId
    );

  return {
    templates: visibleTemplates,
    selectedTemplateId,
    activeTemplate,
    existingLogId,
    setInputs,
    durationMinutes,
    setDurationMinutes,
    loading,
    saving,
    status,
    warning,
    selectTemplate,
    updateSetField,
    addSet,
    removeSet,
    saveWorkout,
  };
}
