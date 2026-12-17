// Written by hand from supabase/migrations (halter_* tables only). Keep in
// sync with the migrations, or regenerate with the Supabase CLI or MCP.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Required extends keyof Row> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type PlanRow = {
  id: string;
  user_id: string;
  letter: string;
  title: string;
  weekday: number | null;
  position: number;
  created_at: string;
};

export type PlanExerciseRow = {
  id: string;
  user_id: string;
  plan_id: string;
  exercise_id: string;
  position: number;
  sets: number;
  reps_min: number;
  reps_max: number;
  note: string | null;
  link_next: boolean;
};

export type SessionRow = {
  id: string;
  user_id: string;
  plan_id: string | null;
  date: string;
  started_at: string;
  finished_at: string | null;
  source: string;
};

export type SetRow = {
  id: string;
  user_id: string;
  session_id: string;
  exercise_id: string;
  set_number: number;
  reps: number;
  weight_kg: number;
  rir: number | null;
  knee_pain: number | null;
  created_at: string;
};

export type CardioRow = {
  id: string;
  user_id: string;
  session_id: string;
  kind: string;
  duration_min: number;
  distance_km: number | null;
  speed_kmh: number | null;
  incline_pct: number | null;
  level: number | null;
  calories: number | null;
  created_at: string;
};

export type BodyWeightRow = {
  id: string;
  user_id: string;
  date: string;
  weight_kg: number;
  body_fat_pct: number | null;
};

export type Database = {
  public: {
    Tables: {
      halter_plans: Table<PlanRow, 'letter' | 'title'>;
      halter_plan_exercises: Table<PlanExerciseRow, 'plan_id' | 'exercise_id'>;
      halter_sessions: Table<SessionRow, 'date'>;
      halter_sets: Table<
        SetRow,
        'session_id' | 'exercise_id' | 'set_number' | 'reps'
      >;
      halter_cardio: Table<CardioRow, 'session_id' | 'kind' | 'duration_min'>;
      halter_body_weights: Table<BodyWeightRow, 'date' | 'weight_kg'>;
    };
    Views: Record<string, never>;
    Functions: {
      halter_save_plan: {
        Args: {
          p_id: string | null;
          p_letter: string;
          p_title: string;
          p_weekday: number | null;
          p_position: number;
          p_exercises: Json;
        };
        Returns: string;
      };
      halter_finish_session: {
        Args: {
          p_plan_id: string | null;
          p_date: string;
          p_started_at: string;
          p_sets: Json;
          p_cardio?: Json | null;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
