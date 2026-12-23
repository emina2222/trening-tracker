import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function useDailyMetrics(selectedDate: string) {
  const [loggedDates, setLoggedDates] = useState<string[]>([]);
  const [workoutDates, setWorkoutDates] = useState<string[]>([]);
  const [protein, setProtein] = useState('');
  const [fat, setFat] = useState('');
  const [carbs, setCarbs] = useState('');
  const [caloriesIn, setCaloriesIn] = useState('');
  const [steps, setSteps] = useState('');
  const [caloriesBurned, setCaloriesBurned] = useState('');
  const [bodyWeight, setBodyWeight] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  // PureFuel URL handoff: ?p=140&f=60&c=200&kcal=1900
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('p')) setProtein(params.get('p')!);
    if (params.get('f')) setFat(params.get('f')!);
    if (params.get('c')) setCarbs(params.get('c')!);
    if (params.get('kcal')) setCaloriesIn(params.get('kcal')!);
  }, []);

  useEffect(() => {
    const load = async () => {
      const [
        { data: daily },
        { data: weekly },
        { data: dailyDates },
        { data: wDates },
      ] = await Promise.all([
        supabase.from('daily_metrics').select('*').eq('date', selectedDate).maybeSingle(),
        supabase.from('weekly_metrics').select('*').eq('date', selectedDate).maybeSingle(),
        supabase.from('daily_metrics').select('date'),
        supabase.from('workout_logs').select('date'),
      ]);

      setProtein(daily?.protein_g?.toString() ?? '');
      setFat(daily?.fat_g?.toString() ?? '');
      setCarbs(daily?.carbs_g?.toString() ?? '');
      setCaloriesIn(daily?.calories_in?.toString() ?? '');
      setSteps(daily?.steps?.toString() ?? '');
      setCaloriesBurned(daily?.calories_burned?.toString() ?? '');
      setBodyWeight(weekly?.body_weight_kg?.toString() ?? '');
      setLoggedDates((dailyDates ?? []).map((d) => d.date));
      setWorkoutDates([...new Set((wDates ?? []).map((d) => d.date))]);
      setStatus('');
    };

    load();
  }, [selectedDate]);

  const save = async () => {
    setSaving(true);
    setStatus('');
    try {
      const { error: dailyErr } = await supabase.from('daily_metrics').upsert({
        date: selectedDate,
        protein_g: Number(protein) || 0,
        fat_g: Number(fat) || 0,
        carbs_g: Number(carbs) || 0,
        calories_in: Number(caloriesIn) || 0,
        steps: Number(steps) || 0,
        calories_burned: Number(caloriesBurned) || 0,
      });
      if (dailyErr) throw dailyErr;

      if (bodyWeight) {
        const { error: weeklyErr } = await supabase
          .from('weekly_metrics')
          .upsert(
            { date: selectedDate, body_weight_kg: Number(bodyWeight) },
            { onConflict: 'date' }
          );
        if (weeklyErr) throw weeklyErr;
      }

      setLoggedDates((prev) =>
        prev.includes(selectedDate) ? prev : [...prev, selectedDate]
      );
      setStatus('Sačuvano.');
    } catch (err) {
      console.error(err);
      setStatus('Greška pri čuvanju.');
    } finally {
      setSaving(false);
    }
  };

  return {
    loggedDates,
    workoutDates,
    protein, setProtein,
    fat, setFat,
    carbs, setCarbs,
    caloriesIn, setCaloriesIn,
    steps, setSteps,
    caloriesBurned, setCaloriesBurned,
    bodyWeight, setBodyWeight,
    saving,
    status,
    save,
  };
}
