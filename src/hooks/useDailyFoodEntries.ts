import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';

export interface FoodEntry {
  id: string;
  date: string;
  name: string;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  calories: number;
}

export function useDailyFoodEntries(selectedDate: string) {
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const loadEntries = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('daily_food_entries')
      .select('*')
      .eq('date', selectedDate)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setEntries(data as FoodEntry[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadEntries();
  }, [selectedDate]);

  const addEntry = async (entry: Omit<FoodEntry, 'id' | 'date'>) => {
    const { error } = await supabase.from('daily_food_entries').insert({
      ...entry,
      date: selectedDate,
    });
    if (!error) await loadEntries();
  };

  const updateEntry = async (
    id: string,
    updates: Omit<FoodEntry, 'id' | 'date'>
  ) => {
    const { error } = await supabase
      .from('daily_food_entries')
      .update(updates)
      .eq('id', id);
    if (!error) {
      setEntries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...updates } : e))
      );
    }
  };

  const deleteEntry = async (id: string) => {
    const { error } = await supabase
      .from('daily_food_entries')
      .delete()
      .eq('id', id);
    if (!error) setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const totals = useMemo(() => {
    return entries.reduce(
      (acc, e) => ({
        protein_g: acc.protein_g + Number(e.protein_g || 0),
        fat_g: acc.fat_g + Number(e.fat_g || 0),
        carbs_g: acc.carbs_g + Number(e.carbs_g || 0),
        calories: acc.calories + Number(e.calories || 0),
      }),
      { protein_g: 0, fat_g: 0, carbs_g: 0, calories: 0 }
    );
  }, [entries]);

  return { entries, totals, loading, addEntry, updateEntry, deleteEntry };
}
