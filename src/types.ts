export interface Exercise {
  id: string;
  name: string;
  youtube_url: string | null;
  primary_muscles: string[];
  secondary_muscles: string[];
  is_cardio: boolean;
  muscle_groups?: string[];
}

export interface TemplateExercise {
  id: string;
  target_sets: number | null;
  target_reps: number | null;
  target_rpe: number | null;
  duration_note: string | null;
  order_index: number;
  exercise: Exercise;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  is_archived?: boolean;
  template_exercises: TemplateExercise[];
}

export interface SetInput {
  exercise_id: string;
  set_number: number;
  reps: string;
  weight_kg: string;
  rpe: string;
  duration_minutes: string;
}
