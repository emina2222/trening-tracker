import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

function getWeekBounds(isoDate: string) {
  const d = new Date(isoDate + 'T12:00:00');
  const day = d.getDay(); // 0 = Sun
  const mondayOffset = day === 0 ? -6 : 1 - day;

  const monday = new Date(d);
  monday.setDate(d.getDate() + mondayOffset);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  return {
    weekStart: monday.toISOString().split('T')[0],
    weekEnd: sunday.toISOString().split('T')[0],
  };
}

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

  // Tracks if a body weight entry already exists in the selected date's week
  const [weeklyEntryDate, setWeeklyEntryDate] = useState<string | null>(null);
  const [weeklyEntryWeight, setWeeklyEntryWeight] = useState<string | null>(null);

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

  // Refresh green dots strictly from food entries with at least one macro > 0
  const refreshLoggedDates = async () => {
    const { data: foodDates } = await supabase
      .from('daily_food_entries')
      .select('date')
      .or('protein_g.gt.0,carbs_g.gt.0,fat_g.gt.0');

    setLoggedDates([...new Set((foodDates ?? []).map((d) => d.date))]);
  };

  useEffect(() => {
    const load = async () => {
      const { weekStart, weekEnd } = getWeekBounds(selectedDate);

      const [
        { data: daily },
        { data: weeklyInWeek },
        { data: foodDates },
        { data: wDates },
      ] = await Promise.all([
        supabase
          .from('daily_metrics')
          .select('*')
          .eq('date', selectedDate)
          .maybeSingle(),
        supabase
          .from('weekly_metrics')
          .select('*')
          .gte('date', weekStart)
          .lte('date', weekEnd)
          .order('date', { ascending: true })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('daily_food_entries')
          .select('date')
          .or('protein_g.gt.0,carbs_g.gt.0,fat_g.gt.0'),
        supabase.from('workout_logs').select('date'),
      ]);

      setProtein(daily?.protein_g?.toString() ?? '');
      setFat(daily?.fat_g?.toString() ?? '');
      setCarbs(daily?.carbs_g?.toString() ?? '');
      setCaloriesIn(daily?.calories_in?.toString() ?? '');
      setSteps(daily?.steps?.toString() ?? '');
      setCaloriesBurned(daily?.calories_burned?.toString() ?? '');

      if (weeklyInWeek) {
        setWeeklyEntryDate(weeklyInWeek.date);
        setWeeklyEntryWeight(weeklyInWeek.body_weight_kg?.toString() ?? null);
        setBodyWeight(
          weeklyInWeek.date === selectedDate
            ? weeklyInWeek.body_weight_kg?.toString() ?? ''
            : ''
        );
      } else {
        setWeeklyEntryDate(null);
        setWeeklyEntryWeight(null);
        setBodyWeight('');
      }

      setLoggedDates([...new Set((foodDates ?? []).map((d) => d.date))]);
      setWorkoutDates([...new Set((wDates ?? []).map((d) => d.date))]);
      setStatus('');
    };

    load();
  }, [selectedDate]);

  const isWeightLockedForDay =
    Boolean(weeklyEntryDate) && weeklyEntryDate !== selectedDate;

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

      // Only allow saving body weight if none exists this week or we're editing that same day
      if (bodyWeight && !isWeightLockedForDay) {
        const { error: weeklyErr } = await supabase
          .from('weekly_metrics')
          .upsert(
            { date: selectedDate, body_weight_kg: Number(bodyWeight) },
            { onConflict: 'date' }
          );
        if (weeklyErr) throw weeklyErr;

        setWeeklyEntryDate(selectedDate);
        setWeeklyEntryWeight(bodyWeight);
      }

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
    refreshLoggedDates,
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
    isWeightLockedForDay,
    weeklyEntryDate,
    weeklyEntryWeight,
    saving,
    status,
    save,
  };
}
