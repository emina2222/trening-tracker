import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export interface MacroGoal {
  id: string;
  label: string | null;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  calories: number;
  start_date: string;
  end_date: string | null;
}

function getPreviousDay(isoDate: string): string {
  const d = new Date(isoDate + 'T12:00:00');
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

export function useMacroGoals(selectedDate: string) {
  const [goals, setGoals] = useState<MacroGoal[]>([]);
  const [activeGoalForDate, setActiveGoalForDate] = useState<MacroGoal | null>(null);
  const [saving, setSaving] = useState(false);

  const loadGoals = async () => {
    const { data, error } = await supabase
      .from('macro_goals')
      .select('*')
      .order('start_date', { ascending: false });

    if (!error && data) {
      const list = data as MacroGoal[];
      setGoals(list);

      // Find the goal active on selectedDate
      const match =
        list.find(
          (g) =>
            g.start_date <= selectedDate &&
            (!g.end_date || g.end_date >= selectedDate)
        ) ?? null;
      setActiveGoalForDate(match);
    }
  };

  useEffect(() => {
    loadGoals();
  }, [selectedDate]);

  const activateNewGoal = async (payload: {
    label: string;
    protein_g: number;
    fat_g: number;
    carbs_g: number;
    calories: number;
    start_date: string;
  }) => {
    setSaving(true);
    try {
      const currentActive = goals.find((g) => !g.end_date) ?? null;

      if (currentActive && payload.start_date <= currentActive.start_date) {
        // Same-day (or earlier) replacement: update the active goal in place
        // instead of creating an inverted date range
        const { error } = await supabase
          .from('macro_goals')
          .update({
            label: payload.label || 'Novi cilj',
            protein_g: payload.protein_g,
            fat_g: payload.fat_g,
            carbs_g: payload.carbs_g,
            calories: payload.calories,
            start_date: payload.start_date,
            end_date: null,
          })
          .eq('id', currentActive.id);

        if (error) throw error;
      } else {
        // New goal starts on a later date: close the previous active goal
        if (currentActive) {
          const prevEndDate = getPreviousDay(payload.start_date);
          const { error: closeErr } = await supabase
            .from('macro_goals')
            .update({ end_date: prevEndDate })
            .eq('id', currentActive.id);

          if (closeErr) throw closeErr;
        }

        // Insert the new active goal
        const { error } = await supabase.from('macro_goals').insert({
          label: payload.label || 'Novi cilj',
          protein_g: payload.protein_g,
          fat_g: payload.fat_g,
          carbs_g: payload.carbs_g,
          calories: payload.calories,
          start_date: payload.start_date,
          end_date: null,
        });

        if (error) throw error;
      }

      await loadGoals();
    } finally {
      setSaving(false);
    }
  };

  return {
    goals,
    activeGoalForDate,
    saving,
    activateNewGoal,
    refreshGoals: loadGoals,
  };
}
