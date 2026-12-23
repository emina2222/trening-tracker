import { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Exercise, WorkoutTemplate } from '../types';

const MUSCLE_OPTIONS: { slug: string; label: string }[] = [
  { slug: 'chest', label: 'Grudi' },
  { slug: 'upper-back', label: 'Gornja leđa' },
  { slug: 'lower-back', label: 'Donja leđa' },
  { slug: 'trapezius', label: 'Trapez' },
  { slug: 'front-deltoids', label: 'Prednje rame' },
  { slug: 'back-deltoids', label: 'Zadnje rame' },
  { slug: 'biceps', label: 'Biceps' },
  { slug: 'triceps', label: 'Triceps' },
  { slug: 'forearm', label: 'Podlaktica' },
  { slug: 'abs', label: 'Trbušnjaci' },
  { slug: 'obliques', label: 'Bočni trb.' },
  { slug: 'quadriceps', label: 'Kvadriceps' },
  { slug: 'hamstring', label: 'Zadnja loža' },
  { slug: 'gluteal', label: 'Gluteus' },
  { slug: 'calves', label: 'Listovi' },
];

const getMuscleLabel = (slug: string) =>
  MUSCLE_OPTIONS.find((m) => m.slug === slug)?.label ?? slug;

interface ExerciseManagerProps {
  exercises: Exercise[];
  templates: WorkoutTemplate[];
  onRefresh: () => Promise<void>;
}

export function ExerciseManager({
  exercises,
  templates,
  onRefresh,
}: ExerciseManagerProps) {
  const [section, setSection] = useState<'templates' | 'library'>('templates');

  // New template state
  const [newTemplateName, setNewTemplateName] = useState('');
  const [creatingTemplate, setCreatingTemplate] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  // New exercise form state
  const [newName, setNewName] = useState('');
  const [newYoutube, setNewYoutube] = useState('');
  const [newIsCardio, setNewIsCardio] = useState(false);
  const [newMuscles, setNewMuscles] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  // Inline delete warning (anchored to the specific exercise)
  const [deleteWarning, setDeleteWarning] = useState<{
    exerciseId: string;
    message: string;
  } | null>(null);

  // Inline edit state for exercises
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editYoutube, setEditYoutube] = useState('');
  const [editIsCardio, setEditIsCardio] = useState(false);
  const [editMuscles, setEditMuscles] = useState<string[]>([]);

  // Expanded template state (all collapsed by default)
  const activeTemplates = templates.filter((t) => !t.is_archived);
  const archivedTemplates = templates.filter((t) => t.is_archived);
  const [expandedTemplateId, setExpandedTemplateId] = useState<string | null>(null);

  // Add exercise to template form state
  const [selectedExId, setSelectedExId] = useState('');
  const [targetSets, setTargetSets] = useState('3');
  const [targetReps, setTargetReps] = useState('10');
  const [targetRpe, setTargetRpe] = useState('8');
  const [durationNote, setDurationNote] = useState('');
  const [addingToTpl, setAddingToTpl] = useState(false);

  const toggleMuscle = (
    slug: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(list.includes(slug) ? list.filter((m) => m !== slug) : [...list, slug]);
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTemplateName.trim()) return;
    setCreatingTemplate(true);
    try {
      const { data, error } = await supabase
        .from('workout_templates')
        .insert({ name: newTemplateName.trim(), is_archived: false })
        .select('id')
        .single();
      if (error) throw error;
      setNewTemplateName('');
      if (data?.id) setExpandedTemplateId(data.id);
      await onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingTemplate(false);
    }
  };

  const handleToggleArchive = async (tpl: WorkoutTemplate) => {
    const nextArchived = !tpl.is_archived;
    const { error } = await supabase
      .from('workout_templates')
      .update({ is_archived: nextArchived })
      .eq('id', tpl.id);
    if (!error) {
      if (nextArchived && expandedTemplateId === tpl.id) {
        setExpandedTemplateId(null);
      }
      await onRefresh();
    }
  };

  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const { error } = await supabase.from('exercises').insert({
        name: newName.trim(),
        youtube_url: newYoutube.trim() || null,
        is_cardio: newIsCardio,
        muscle_groups: newMuscles,
      });
      if (error) throw error;
      setNewName('');
      setNewYoutube('');
      setNewIsCardio(false);
      setNewMuscles([]);
      await onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (ex: Exercise) => {
    setDeleteWarning(null);
    setEditingId(ex.id);
    setEditName(ex.name);
    setEditYoutube(ex.youtube_url ?? '');
    setEditIsCardio(Boolean(ex.is_cardio));
    setEditMuscles(ex.muscle_groups ?? []);
  };

  const handleUpdateExercise = async (id: string) => {
    if (!editName.trim()) return;
    const { error } = await supabase
      .from('exercises')
      .update({
        name: editName.trim(),
        youtube_url: editYoutube.trim() || null,
        is_cardio: editIsCardio,
        muscle_groups: editMuscles,
      })
      .eq('id', id);

    if (!error) {
      setEditingId(null);
      await onRefresh();
    }
  };

  const handleDeleteExercise = async (ex: Exercise) => {
    setDeleteWarning(null);

    const [{ count: tplCount, error: tplErr }, { count: logCount, error: logErr }] =
      await Promise.all([
        supabase
          .from('template_exercises')
          .select('id', { count: 'exact', head: true })
          .eq('exercise_id', ex.id),
        supabase
          .from('exercise_logs')
          .select('id', { count: 'exact', head: true })
          .eq('exercise_id', ex.id),
      ]);

    if (tplErr || logErr) {
      setDeleteWarning({
        exerciseId: ex.id,
        message: 'Greška pri proveri da li je vežba u upotrebi.',
      });
      return;
    }

    if ((tplCount ?? 0) > 0 || (logCount ?? 0) > 0) {
      const reasons: string[] = [];
      if ((tplCount ?? 0) > 0) reasons.push(`setovima (${tplCount})`);
      if ((logCount ?? 0) > 0) reasons.push(`odrađenim treninzima (${logCount})`);
      setDeleteWarning({
        exerciseId: ex.id,
        message: `Nije moguće obrisati „${ex.name}“ jer se koristi u: ${reasons.join(' i ')}.`,
      });
      return;
    }

    const { error } = await supabase.from('exercises').delete().eq('id', ex.id);
    if (!error) {
      await onRefresh();
    } else {
      setDeleteWarning({
        exerciseId: ex.id,
        message: 'Greška pri brisanju vežbe.',
      });
    }
  };

  const handleAddToTemplate = async (template: WorkoutTemplate) => {
    if (!selectedExId) return;
    setAddingToTpl(true);
    try {
      const nextOrder =
        template.template_exercises.length > 0
          ? Math.max(...template.template_exercises.map((t) => t.order_index)) + 1
          : 0;

      const ex = exercises.find((e) => e.id === selectedExId);
      const { error } = await supabase.from('template_exercises').insert({
        template_id: template.id,
        exercise_id: selectedExId,
        target_sets: Number(targetSets) || 1,
        target_reps: ex?.is_cardio ? null : Number(targetReps) || null,
        target_rpe: targetRpe ? Number(targetRpe) : null,
        duration_note: ex?.is_cardio ? durationNote.trim() || null : null,
        order_index: nextOrder,
      });
      if (error) throw error;
      setSelectedExId('');
      setDurationNote('');
      await onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setAddingToTpl(false);
    }
  };

  const handleRemoveFromTemplate = async (templateExerciseId: string) => {
    const { error } = await supabase
      .from('template_exercises')
      .delete()
      .eq('id', templateExerciseId);
    if (!error) await onRefresh();
  };

  const renderMuscleSelector = (
    selected: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => (
    <div className="space-y-1.5 pt-1">
      <p className="text-[11px] text-slate-400">Mišićne grupe (za analitiku):</p>
      <div className="flex flex-wrap gap-1.5">
        {MUSCLE_OPTIONS.map((m) => {
          const active = selected.includes(m.slug);
          return (
            <button
              key={m.slug}
              type="button"
              onClick={() => toggleMuscle(m.slug, selected, setter)}
              className={`px-2 py-1 rounded-lg text-[11px] border transition ${
                active
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-semibold'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderTemplateCard = (tpl: WorkoutTemplate) => {
    const isOpen = expandedTemplateId === tpl.id;
    const pickedExercise = exercises.find((e) => e.id === selectedExId);

    return (
      <div
        key={tpl.id}
        className={`border rounded-2xl shadow-lg overflow-hidden ${
          tpl.is_archived
            ? 'bg-slate-900/50 border-slate-800/70 opacity-80'
            : 'bg-slate-900/90 border-slate-800'
        }`}
      >
        <div className="px-4 py-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpandedTemplateId(isOpen ? null : tpl.id)}
            className="flex-1 flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`p-1.5 rounded-lg ${
                  tpl.is_archived
                    ? 'bg-slate-800 text-slate-400'
                    : 'bg-indigo-500/15 text-indigo-400'
                }`}
              >
                <Dumbbell size={16} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-100">{tpl.name}</h3>
                <p className="text-[11px] text-slate-400">
                  {tpl.template_exercises.length} vežbi
                  {tpl.is_archived ? ' • Arhiviran' : ''}
                </p>
              </div>
            </div>
            <span className="text-slate-400 mr-1">
              {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleToggleArchive(tpl)}
            title={tpl.is_archived ? 'Vrati iz arhive' : 'Arhiviraj set'}
            aria-label={tpl.is_archived ? 'Vrati iz arhive' : 'Arhiviraj set'}
            className={`p-2 rounded-xl border transition ${
              tpl.is_archived
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-amber-400 hover:border-amber-500/40'
            }`}
          >
            {tpl.is_archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
          </button>
        </div>

        {isOpen && (
          <div className="px-4 pb-4 pt-3 border-t border-slate-800/80 space-y-3">
            {tpl.template_exercises.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-2">
                Nema vežbi u ovom setu.
              </p>
            ) : (
              <div className="space-y-2">
                {tpl.template_exercises.map((te) => (
                  <div
                    key={te.id}
                    className="flex items-center justify-between bg-slate-950/70 border border-slate-800/80 rounded-xl px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-200">
                        {te.exercise.name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {te.exercise.is_cardio
                          ? `${te.duration_note ?? 'Kardio'} • RPE ${te.target_rpe ?? '-'}`
                          : `${te.target_sets}×${te.target_reps ?? '-'} • RPE ${te.target_rpe ?? '-'}`}
                      </p>
                    </div>
                    {!tpl.is_archived && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFromTemplate(te.id)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                        aria-label="Ukloni iz seta"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Add Exercise to Active Template */}
            {!tpl.is_archived && (
              <div className="pt-2 border-t border-slate-800/80 space-y-2 text-xs">
                <p className="text-[11px] font-semibold text-slate-400">
                  Dodaj vežbu u {tpl.name}
                </p>
                <select
                  value={selectedExId}
                  onChange={(e) => setSelectedExId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
                >
                  <option value="">Izaberi vežbu...</option>
                  {exercises.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name} {ex.is_cardio ? '(Kardio)' : ''}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    placeholder="Setovi"
                    value={targetSets}
                    onChange={(e) => setTargetSets(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
                  />
                  {pickedExercise?.is_cardio ? (
                    <input
                      type="text"
                      placeholder="npr. 15 min"
                      value={durationNote}
                      onChange={(e) => setDurationNote(e.target.value)}
                      className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
                    />
                  ) : (
                    <input
                      type="number"
                      placeholder="Pon."
                      value={targetReps}
                      onChange={(e) => setTargetReps(e.target.value)}
                      className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
                    />
                  )}
                  <input
                    type="number"
                    step="0.5"
                    placeholder="RPE"
                    value={targetRpe}
                    onChange={(e) => setTargetRpe(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-slate-100"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleAddToTemplate(tpl)}
                  disabled={!selectedExId || addingToTpl}
                  className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center gap-1 transition disabled:opacity-50"
                >
                  <Plus size={14} /> Dodaj u set
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation Switch */}
      <div className="grid grid-cols-2 gap-2 bg-slate-900/90 border border-slate-800 p-1 rounded-2xl">
        <button
          type="button"
          onClick={() => setSection('templates')}
          className={`py-2 rounded-xl text-xs font-semibold transition ${
            section === 'templates'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Setovi ({activeTemplates.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('library')}
          className={`py-2 rounded-xl text-xs font-semibold transition ${
            section === 'library'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Sve vežbe ({exercises.length})
        </button>
      </div>

      {/* SECTION 1: TEMPLATES */}
      {section === 'templates' && (
        <div className="space-y-4">
          {/* Create New Set Form */}
          <form
            onSubmit={handleCreateTemplate}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 shadow-lg flex items-center gap-2 text-xs"
          >
            <input
              type="text"
              placeholder="Novi set (npr. Set 5 - Noge)"
              value={newTemplateName}
              onChange={(e) => setNewTemplateName(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
            />
            <button
              type="submit"
              disabled={!newTemplateName.trim() || creatingTemplate}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1 transition disabled:opacity-50 shrink-0"
            >
              <Plus size={14} /> Kreiraj
            </button>
          </form>

          {/* Active Templates */}
          <div className="space-y-3">
            {activeTemplates.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                Nema aktivnih setova. Kreirajte novi iznad.
              </p>
            ) : (
              activeTemplates.map(renderTemplateCard)
            )}
          </div>

          {/* Archived Templates Section */}
          {archivedTemplates.length > 0 && (
            <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
              <button
                type="button"
                onClick={() => setShowArchived((prev) => !prev)}
                className="w-full flex items-center justify-between px-1 text-xs font-semibold text-slate-400 hover:text-slate-200 transition"
              >
                <span className="flex items-center gap-1.5">
                  <Archive size={14} />
                  Arhivirani setovi ({archivedTemplates.length})
                </span>
                {showArchived ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>

              {showArchived && (
                <div className="space-y-2.5">
                  {archivedTemplates.map(renderTemplateCard)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: EXERCISE LIBRARY */}
      {section === 'library' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateExercise}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-2.5 text-xs"
          >
            <h3 className="text-sm font-semibold text-slate-100">Nova vežba</h3>
            <input
              type="text"
              placeholder="Naziv vežbe (npr. Bench Press)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
            />
            <input
              type="url"
              placeholder="YouTube link (opciono)"
              value={newYoutube}
              onChange={(e) => setNewYoutube(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-100"
            />

            {renderMuscleSelector(newMuscles, setNewMuscles)}

            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newIsCardio}
                  onChange={(e) => setNewIsCardio(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-950 text-emerald-500"
                />
                Kardio vežba (unos u minutima)
              </label>

              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1 transition disabled:opacity-50"
              >
                <Plus size={14} /> Dodaj
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {exercises.map((ex) => {
              const isEditing = editingId === ex.id;

              if (isEditing) {
                return (
                  <div
                    key={ex.id}
                    className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-3 space-y-2.5 text-xs"
                  >
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-100"
                    />
                    <input
                      type="url"
                      placeholder="YouTube link"
                      value={editYoutube}
                      onChange={(e) => setEditYoutube(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-100"
                    />

                    {renderMuscleSelector(editMuscles, setEditMuscles)}

                    <div className="flex items-center justify-between pt-1">
                      <label className="flex items-center gap-2 text-slate-300">
                        <input
                          type="checkbox"
                          checked={editIsCardio}
                          onChange={(e) => setEditIsCardio(e.target.checked)}
                        />
                        Kardio
                      </label>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 flex items-center gap-1"
                        >
                          <X size={13} /> Otkaži
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateExercise(ex.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1"
                        >
                          <Check size={13} /> Sačuvaj
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={ex.id} className="space-y-1.5">
                  {deleteWarning?.exerciseId === ex.id && (
                    <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-2.5 flex items-center justify-between gap-2 text-amber-300 text-xs">
                      <span>{deleteWarning.message}</span>
                      <button
                        type="button"
                        onClick={() => setDeleteWarning(null)}
                        className="text-amber-300/80 hover:text-amber-200 p-0.5 shrink-0"
                        aria-label="Zatvori upozorenje"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-2xl px-4 py-3 text-xs">
                    <div className="min-w-0 pr-2 space-y-1">
                      <p className="font-semibold text-slate-100 truncate">
                        {ex.name}{' '}
                        {ex.is_cardio && (
                          <span className="ml-1 text-[10px] bg-teal-500/15 text-teal-400 px-1.5 py-0.5 rounded-full">
                            Kardio
                          </span>
                        )}
                      </p>

                      {ex.muscle_groups && ex.muscle_groups.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {ex.muscle_groups.map((slug) => (
                            <span
                              key={slug}
                              className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded-md"
                            >
                              {getMuscleLabel(slug)}
                            </span>
                          ))}
                        </div>
                      )}

                      {ex.youtube_url && (
                        <a
                          href={ex.youtube_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-emerald-400 hover:underline inline-flex items-center gap-1"
                        >
                          YouTube video <ExternalLink size={11} />
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(ex)}
                        className="text-slate-400 hover:text-emerald-400 p-1.5"
                        aria-label="Izmeni vežbu"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExercise(ex)}
                        className="text-slate-500 hover:text-rose-400 p-1.5"
                        aria-label="Obriši vežbu"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
