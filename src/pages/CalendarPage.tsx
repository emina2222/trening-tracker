import { Save } from 'lucide-react';
import { MonthlyCalendar } from '../components/MonthlyCalendar';
import { useDailyMetrics } from '../hooks/useDailyMetrics';
import { DailyMetricsCard } from '../components/DailyMetricsCard';


interface CalendarPageProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function CalendarPage({ selectedDate, onSelectDate }: CalendarPageProps) {
  const m = useDailyMetrics(selectedDate);

  return (
    <div className="space-y-5">
      <MonthlyCalendar
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        loggedDates={m.loggedDates}
        workoutDates={m.workoutDates}
      />

      <DailyMetricsCard
        selectedDate={selectedDate}
        protein={m.protein}
        setProtein={m.setProtein}
        fat={m.fat}
        setFat={m.setFat}
        carbs={m.carbs}
        setCarbs={m.setCarbs}
        caloriesIn={m.caloriesIn}
        setCaloriesIn={m.setCaloriesIn}
        steps={m.steps}
        setSteps={m.setSteps}
        caloriesBurned={m.caloriesBurned}
        setCaloriesBurned={m.setCaloriesBurned}
        bodyWeight={m.bodyWeight}
        setBodyWeight={m.setBodyWeight}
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
    </div>
  );
}
