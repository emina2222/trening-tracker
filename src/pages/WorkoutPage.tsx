import { useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Clock,
  Play,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useWorkoutLogger } from '../hooks/useWorkoutLogger';
import { YouTubeModal } from '../components/YoutubeModal';

const SR_DAYS_FULL = [
  'Nedelja',
  'Ponedeljak',
  'Utorak',
  'Sreda',
  'Četvrtak',
  'Petak',
  'Subota',
];

const SR_MONTHS = [
  'Januar',
  'Februar',
  'Mart',
  'April',
  'Maj',
  'Jun',
  'Jul',
  'Avgust',
  'Septembar',
  'Oktobar',
  'Novembar',
  'Decembar',
];

function formatSerbianDate(isoDate: string) {
  const d = new Date(isoDate + 'T12:00:00');
  const dayName = SR_DAYS_FULL[d.getDay()];
  const dayNum = d.getDate();
  const monthName = SR_MONTHS[d.getMonth()];
  const year = d.getFullYear();
  return `${dayName}, ${dayNum}. ${monthName} ${year}.`;
}

interface WorkoutPageProps {
  selectedDate: string;
}

export function WorkoutPage({ selectedDate }: WorkoutPageProps) {
  const w = useWorkoutLogger(selectedDate);
  const [videoPreview, setVideoPreview] = useState<{
    title: string;
    url: string;
  } | null>(null);

  return (
    <div className="space-y-5">
      {/* Clear Date Banner */}
      <div className="bg-gradient-to-r from-emerald-500/15 to-slate-900 border border-emerald-500/30 rounded-2xl px-4 py-3.5 flex items-center gap-3 shadow-lg">
        <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
          <CalendarDays size={20} />
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">
            Datum treninga
          </p>
          <p className="text-base font-bold text-slate-100">
            {formatSerbianDate(selectedDate)}
          </p>
        </div>
      </div>

      {w.loading ? (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-400">
          Učitavam trening...
        </div>
      ) : (
        <>
          {/* Template Picker */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">
                {w.existingLogId
                  ? `Odrađen set: ${w.activeTemplate?.name ?? ''}`
                  : 'Izaberi set vežbi'}
              </h2>
              {w.existingLogId && (
                <span className="text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  Sačuvano
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {w.templates.map((t) => {
                const isActive = w.selectedTemplateId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => w.selectTemplate(t.id)}
                    className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition ${
                      isActive
                        ? 'bg-emerald-500 border-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>

            {w.activeTemplate && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Clock size={14} /> Trajanje treninga (min)
                </span>
                <input
                  type="number"
                  placeholder="npr. 55"
                  value={w.durationMinutes}
                  onChange={(e) => w.setDurationMinutes(e.target.value)}
                  className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-right text-sm focus:outline-none focus:border-emerald-400"
                />
              </div>
            )}
          </div>

          {/* Exercise Cards */}
          {w.activeTemplate && (
            <div className="space-y-3">
              {w.activeTemplate.template_exercises.map((te) => {
                const ex = te.exercise;
                const rows = w.setInputs[ex.id] || [];
                const targetSets = te.target_sets ?? 1;

                return (
                  <div
                    key={te.id}
                    className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-100">
                          {ex.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {ex.is_cardio
                            ? `${te.duration_note ?? ''} • Cilj RPE ${
                                te.target_rpe ?? '-'
                              }`
                            : `Cilj: ${targetSets}×${te.target_reps} • RPE ${te.target_rpe}`}
                        </p>
                      </div>

                      {ex.youtube_url && (
                        <button
                          type="button"
                          onClick={() =>
                            setVideoPreview({
                              title: ex.name,
                              url: ex.youtube_url!,
                            })
                          }
                          className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 transition"
                          aria-label={`Video za ${ex.name}`}
                        >
                          <Play size={15} />
                        </button>
                      )}
                    </div>

                    {/* Column Headers */}
                    <div className="grid grid-cols-12 gap-2 text-[10px] uppercase tracking-wider text-slate-500 px-1">
                      <span className="col-span-2">Set</span>
                      {ex.is_cardio ? (
                        <span className="col-span-6">Minuti</span>
                      ) : (
                        <>
                          <span className="col-span-3">Težina</span>
                          <span className="col-span-3">Pon.</span>
                        </>
                      )}
                      <span className="col-span-3">RPE</span>
                      <span className="col-span-1" />
                    </div>

                    {/* Set Rows */}
                    <div className="space-y-2">
                      {rows.map((row, idx) => {
                        const isExtraSet = idx >= targetSets;
                        return (
                          <div
                            key={idx}
                            className="grid grid-cols-12 gap-2 items-center"
                          >
                            <span
                              className={`col-span-2 text-xs font-semibold pl-1 ${
                                isExtraSet ? 'text-emerald-400' : 'text-slate-400'
                              }`}
                            >
                              #{row.set_number}
                            </span>

                            {ex.is_cardio ? (
                              <input
                                type="number"
                                placeholder="min"
                                value={row.duration_minutes}
                                onChange={(e) =>
                                  w.updateSetField(
                                    ex.id,
                                    idx,
                                    'duration_minutes',
                                    e.target.value
                                  )
                                }
                                className="col-span-6 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-400"
                              />
                            ) : (
                              <>
                                <input
                                  type="number"
                                  step="0.5"
                                  placeholder="kg"
                                  value={row.weight_kg}
                                  onChange={(e) =>
                                    w.updateSetField(
                                      ex.id,
                                      idx,
                                      'weight_kg',
                                      e.target.value
                                    )
                                  }
                                  className="col-span-3 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-400"
                                />
                                <input
                                  type="number"
                                  placeholder="pon."
                                  value={row.reps}
                                  onChange={(e) =>
                                    w.updateSetField(
                                      ex.id,
                                      idx,
                                      'reps',
                                      e.target.value
                                    )
                                  }
                                  className="col-span-3 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-400"
                                />
                              </>
                            )}

                            <input
                              type="number"
                              step="0.5"
                              placeholder="RPE"
                              value={row.rpe}
                              onChange={(e) =>
                                w.updateSetField(ex.id, idx, 'rpe', e.target.value)
                              }
                              className="col-span-3 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-400"
                            />

                            <div className="col-span-1 flex justify-center">
                              {isExtraSet && (
                                <button
                                  type="button"
                                  onClick={() => w.removeSet(ex.id, idx)}
                                  className="text-slate-500 hover:text-rose-400 transition"
                                  aria-label="Ukloni set"
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add Extra Set */}
                    <button
                      type="button"
                      onClick={() => w.addSet(ex.id)}
                      className="w-full py-2 rounded-xl border border-dashed border-slate-700 hover:border-emerald-500/60 text-xs font-medium text-slate-400 hover:text-emerald-400 flex items-center justify-center gap-1.5 transition"
                    >
                      <Plus size={14} /> Dodaj set
                    </button>
                  </div>
                );
              })}

              {/* Warning Banner for Incomplete Workout */}
              {w.warning && (
                <div className="bg-amber-500/10 border border-amber-500/40 rounded-2xl p-3.5 flex items-start gap-2.5 text-amber-300 text-xs">
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{w.warning}</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => w.saveWorkout(Boolean(w.warning))}
                disabled={w.saving}
                className={`w-full py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-50 ${
                  w.warning
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                }`}
              >
                <Save size={18} />
                {w.saving
                  ? 'Čuvam trening...'
                  : w.warning
                  ? 'Sačuvaj nedovršen trening'
                  : w.existingLogId
                  ? 'Ažuriraj trening'
                  : 'Sačuvaj trening'}
              </button>

              {w.status && (
                <p className="text-center text-xs font-medium text-emerald-400">
                  {w.status}
                </p>
              )}
            </div>
          )}
        </>
      )}

      {videoPreview && (
        <YouTubeModal
          title={videoPreview.title}
          url={videoPreview.url}
          onClose={() => setVideoPreview(null)}
        />
      )}
    </div>
  );
}
