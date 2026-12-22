import type { Row } from '../db';

export type WorkoutCategory =
  | 'Strength' | 'Hypertrophy' | 'Power' | 'Speed'
  | 'Endurance' | 'Agility' | 'Technical' | 'Mobility'
  | 'Core' | 'Recovery' | 'Prevention' | 'Mixed';

export type WorkoutLocation = 'Home' | 'Gym' | 'Pitch' | 'Anywhere';
export type WorkoutIntensity = 'Low' | 'Moderate' | 'High';
export type WorkoutStatus = 'planned' | 'in-progress' | 'completed' | 'cancelled';
export type ExerciseBlock = 'Warm-up' | 'Main' | 'Finisher' | 'Cool-down';

export type WorkoutExercise = {
  id: string;
  exerciseId: string;
  block: ExerciseBlock;
  order: number;
  sets: number;
  reps?: number;
  weight?: number;
  duration?: number;
  distance?: number;
  rest: number;
  tempo?: string;
  rpe?: number;
  rir?: number;
  perSide?: boolean;
  notes?: string;
};

export type WorkoutTemplate = Row & {
  name: string;
  description: string;
  category: WorkoutCategory;
  location: WorkoutLocation;
  intensity: WorkoutIntensity;
  duration: number;
  exercises: WorkoutExercise[];
  goals: string[];
  programId?: string;
  favorite?: boolean;
  custom?: boolean;
};

export type Workout = Row & {
  templateId?: string;
  calendarId?: string;
  name: string;
  date: string;
  status: WorkoutStatus;
  exercises: WorkoutExercise[];
  startedAt?: string;
  completedAt?: string;
  duration?: number;
  sessionRpe?: number;
  notes?: string;
};

export type WorkoutSet = Row & {
  workoutId: string;
  exerciseId: string;
  workoutExerciseId: string;
  date: string;
  setNumber: number;
  reps?: number;
  weight?: number;
  duration?: number;
  distance?: number;
  rpe?: number;
  rir?: number;
  completed: boolean;
  notes?: string;
};