import type { Row } from '../db';

export type ExerciseCategory =
  | 'Strength' | 'Power' | 'Speed' | 'Endurance'
  | 'Agility' | 'Mobility' | 'Core' | 'Technical'
  | 'Injury Prevention' | 'Recovery';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type MeasurementType =
  | 'reps' | 'weight' | 'duration' | 'distance'
  | 'speed' | 'accuracy' | 'height';

export type MovementPattern =
  | 'Squat' | 'Hinge' | 'Push' | 'Pull' | 'Lunge'
  | 'Carry' | 'Rotation' | 'Anti-Rotation' | 'Jump'
  | 'Sprint' | 'Deceleration' | 'Change of Direction'
  | 'Locomotion' | 'Stretch' | 'Ball Control' | 'Other';

export type Exercise = Row & {
  name: string;
  category: ExerciseCategory;
  subcategory?: string;
  equipment: string;
  muscles: string;
  difficulty: Difficulty;
  instructions: string;
  trainingGoal?: string;
  movementPattern?: MovementPattern;
  measurementTypes?: MeasurementType[];
  trainingLoad?: 'Low' | 'Moderate' | 'High';
  unilateral?: boolean;
  location?: 'Home' | 'Gym' | 'Pitch' | 'Anywhere';
  footballTransfer?: string;
  coachingCues?: string[];
  commonMistakes?: string[];
  prerequisites?: string[];
  progressions?: string[];
  regressions?: string[];
  scienceReferences?: string[];
  imageUrl?: string;
  videoUrl?: string;
  favorite?: boolean;
  custom?: boolean;
};