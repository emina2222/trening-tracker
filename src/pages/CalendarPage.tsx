import { useState } from 'react';
import { Save } from 'lucide-react';
import { MonthlyCalendar } from '../components/MonthlyCalendar';
import { DailyMetricsCard } from '../components/DailyMetricsCard';
import { MacroProgressCard } from '../components/MacroProgressCard';
import { MacroGoalsModal } from '../components/MacroGoalsModal';
import { useDailyMetrics } from '../hooks/useDailyMetrics';
import { useMacroGoals } from '../hooks/useMacroGoals';
import { useDailyFoodEntries } from '../hooks/useDailyFoodEntries';

interface CalendarPageProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function CalendarPage({ selectedDate, onSelectDate }: CalendarPageProps) {
  const m = useDailyMetrics(selectedDate);
  const g = useMacroGoals(selectedDate);
  const f = useDailyFoodEntries(selectedDate);
  const [goalsOpen, setGoalsOpen] = useState(false);

  return (
    <div className="space-y-5">
      <MonthlyCalendar
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        loggedDates={m.loggedDates}
        workoutDates={m.workoutDates}
      />

      <MacroProgressCard
        activeGoal={g.activeGoalForDate}
        entries={f.entries}
        totals={f.totals}
        onAddEntry={f.addEntry}
        onDeleteEntry={f.deleteEntry}
        onOpenGoals={() => setGoalsOpen(true)}
        onUpdateEntry={f.updateEntry}
      />

      <DailyMetricsCard
        selectedDate={selectedDate}
        steps={m.steps}
        setSteps={m.setSteps}
        caloriesBurned={m.caloriesBurned}
        setCaloriesBurned={m.setCaloriesBurned}
        bodyWeight={m.bodyWeight}
        setBodyWeight={m.setBodyWeight}
        isWeightLockedForDay={m.isWeightLockedForDay}
        weeklyEntryDate={m.weeklyEntryDate}
        weeklyEntryWeight={m.weeklyEntryWeight}
      />

      <button
        type="button"
        onClick={m.save}
        disabled={m.saving}
        className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition disabled:opacity-50"
      >
        <Save size={18} />
        {m.saving ? 'Čuvam...' : 'Sačuvaj dnevni unos'}
      </button>

      {m.status && (
        <p className="text-center text-xs font-medium text-emerald-400">{m.status}</p>
      )}

      {goalsOpen && (
        <MacroGoalsModal
          goals={g.goals}
          saving={g.saving}
          onActivate={g.activateNewGoal}
          onClose={() => setGoalsOpen(false)}
        />
      )}
    </div>
  );
}
