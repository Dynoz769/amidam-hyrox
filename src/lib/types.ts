export type ISODate = string; // YYYY-MM-DD in the app time zone

export interface Member {
  id: string;
  name: string;
  avatar_emoji: string;
  avatar_color: string;
  goal: string;
  status: string | null;
  weekly_target: number;
  calorie_target: number;
  protein_target: number;
  carbs_target: number;
  fat_target: number;
  water_target_ml: number;
  goal_weight: number | null;
  created_at: string;
  deleted_at: string | null;
}

export interface RoutineExercise {
  name: string;
  sets: number;
  reps: string;
}

export interface Routine {
  id: string;
  member_id: string;
  name: string;
  weekday: number | null; // 0 = Sunday … 6 = Saturday, null = any day
  exercises: RoutineExercise[];
  created_at: string;
}

export interface WorkoutSet {
  reps: number;
  weight: number;
}

export interface WorkoutExercise {
  name: string;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  member_id: string;
  date: ISODate;
  title: string;
  duration_min: number;
  notes: string | null;
  exercises: WorkoutExercise[];
  volume: number;
  created_at: string;
}

export type Meal = "breakfast" | "lunch" | "dinner" | "snack";

export interface FoodLog {
  id: string;
  member_id: string;
  date: ISODate;
  meal: Meal;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  created_at: string;
}

export interface WaterLog {
  id: string;
  member_id: string;
  date: ISODate;
  ml: number;
  created_at: string;
}

export interface BodyMetric {
  id: string;
  member_id: string;
  date: ISODate;
  weight: number | null;
  body_fat: number | null;
  waist: number | null;
  chest: number | null;
  arms: number | null;
  hips: number | null;
  thighs: number | null;
  created_at: string;
}

export interface ProgressPhoto {
  id: string;
  member_id: string;
  date: ISODate;
  path: string;
  caption: string | null;
  created_at: string;
}

export type ChallengeMetric = "workouts" | "volume" | "water_days" | "protein_days" | "active_days";

export interface Challenge {
  id: string;
  title: string;
  description: string | null;
  metric: ChallengeMetric;
  target: number;
  start_date: ISODate;
  end_date: ISODate;
  created_at: string;
}

export interface ChallengeParticipant {
  id: string;
  challenge_id: string;
  member_id: string;
  created_at: string;
}

export interface Achievement {
  id: string;
  member_id: string;
  code: string;
  created_at: string;
}

export interface Tables {
  members: Member;
  routines: Routine;
  workouts: Workout;
  food_logs: FoodLog;
  water_logs: WaterLog;
  body_metrics: BodyMetric;
  progress_photos: ProgressPhoto;
  challenges: Challenge;
  challenge_participants: ChallengeParticipant;
  achievements: Achievement;
}

export type TableName = keyof Tables;
