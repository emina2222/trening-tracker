import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const SR_WEEKDAYS = ['Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub', 'Ned'];
const SR_MONTHS = [
  'Januar', 'Februar', 'Mart', 'April', 'Maj', 'Jun',
  'Jul', 'Avgust', 'Septembar', 'Oktobar', 'Novembar', 'Decembar',
];

function toISO(year: number, month: number, day: number) {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

interface MonthlyCalendarProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  loggedDates: string[];
  workoutDates?: string[];
}

export function MonthlyCalendar({
  selectedDate,
  onSelectDate,
  loggedDates,
  workoutDates = [],
}: MonthlyCalendarProps) {
  const initial = new Date(selectedDate + 'T12:00:00');
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const today = new Date();
  const todayISO = toISO(today.getFullYear(), today.getMonth(), today.getDate());

  const loggedSet = useMemo(() => new Set(loggedDates), [loggedDates]);
  const workoutSet = useMemo(() => new Set(workoutDates), [workoutDates]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    // Convert JS getDay() (0=Sun..6=Sat) to Monday-first (0=Mon..6=Sun)
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: Array<{ day: number; iso: string } | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ day, iso: toISO(viewYear, viewMonth, day) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    onSelectDate(todayISO);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-100">
          {SR_MONTHS[viewMonth]}{' '}
          <span className="text-slate-400 font-medium">{viewYear}</span>
        </h2>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Prethodni mesec"
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={goToday}
            className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs font-medium text-slate-200 transition"
          >
            Danas
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Sledeći mesec"
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {SR_WEEKDAYS.map((day, idx) => (
          <span
            key={day}
            className={`text-[11px] font-semibold uppercase tracking-wider pb-1 ${
              idx === 6 ? 'text-indigo-400' : 'text-slate-500'
            }`}
          >
            {day}
          </span>
        ))}

        {/* Day Cells */}
        {calendarCells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-11" />;
          }

          const isSelected = cell.iso === selectedDate;
          const isToday = cell.iso === todayISO;
          const hasDailyLog = loggedSet.has(cell.iso);
          const hasWorkout = workoutSet.has(cell.iso);
          const isSunday = idx % 7 === 6;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelectDate(cell.iso)}
              className={`h-11 rounded-xl flex flex-col items-center justify-center transition border ${
                isSelected
                  ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-bold shadow-md shadow-emerald-500/20'
                  : isToday
                  ? 'bg-slate-800/90 border-emerald-500/50 text-slate-100 font-semibold'
                  : 'bg-slate-950/40 border-transparent text-slate-300 hover:bg-slate-800/60 hover:border-slate-700'
              }`}
            >
              <span
                className={`text-sm leading-none ${
                  !isSelected && isSunday ? 'text-indigo-300' : ''
                }`}
              >
                {cell.day}
              </span>

              {/* Dots container */}
              <div className="flex items-center gap-1 mt-1.5 h-1.5">
                {hasDailyLog && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-slate-950' : 'bg-emerald-400'
                    }`}
                  />
                )}
                {hasWorkout && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-slate-950/70' : 'bg-indigo-400'
                    }`}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          Dnevni unos
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-indigo-400" />
          Trening
        </span>
      </div>
    </div>
  );
}
