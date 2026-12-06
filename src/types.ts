export type Goal = 'muscle' | 'fitter' | 'fat' | 'ski';
export type DayKind = 'strength' | 'bodyweight' | 'walk';

export interface ReminderSetting { enabled: boolean; time: string } // "HH:MM"

export interface Reminders {
  sleep: ReminderSetting;
  workout: ReminderSetting;
  walk: ReminderSetting;
  protein: ReminderSetting;
  recap: ReminderSetting; // Sundays
}

export interface Profile {
  name: string;
  weightKg: number;
  heightCm: number | null;
  age: number | null;
  goal: Goal;
  proteinPerKg: number; // g per kg
  sleepTargetH: number;
  reminders: Reminders;
  theme: string;
  equipment?: 'gym' | 'dumbbells' | 'park' | 'none';
  experience?: 'new' | 'some' | 'experienced';
  /** date the goal is aimed at, e.g. the ski trip (YYYY-MM-DD) */
  goalDate?: string;
  createdAt: string;
}

export interface PlanExercise {
  id: string;
  name: string;
  sets: number;
  reps: number | null;       // null when timed
  seconds: number | null;    // timed holds (plank)
  weightKg: number | null;   // null = bodyweight
  restSec: number;
  incrementKg: number;
}

export interface PlanDay {
  id: string;
  name: string;
  kind: DayKind;
  exercises: PlanExercise[];
  walkMinutes: number | null;
}

export interface Plan {
  days: PlanDay[];
  /** index 0 = Monday ... 6 = Sunday, value = day ids planned that weekday */
  schedule: string[][];
  autoProgress: boolean;
  startedAt: string;
}

export interface SetLog {
  exerciseId: string;
  name: string;
  setIndex: number;
  reps: number | null;
  seconds: number | null;
  weightKg: number | null;
}

export interface Session {
  id: string;
  date: string;           // local YYYY-MM-DD
  dayId: string | null;
  dayName: string;
  kind: DayKind;
  startedAt: string;      // ISO
  finishedAt: string | null;
  completed: boolean;
  sets: SetLog[];
  walkMinutes: number | null;
  plannedSets: number;
}

export interface Daily {
  date: string;
  proteinG: number;
  sleepH: number | null;
}

export interface WeightEntry { date: string; kg: number }
