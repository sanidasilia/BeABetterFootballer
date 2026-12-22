import type {
  Exercise,
  ExerciseCategory
} from '../../types/exercise';

import { getExerciseVideo } from './videos';

export const exercise = (
  id: string,
  name: string,
  category: ExerciseCategory,
  equipment: string,
  muscles: string,
  instructions: string,
  options: Partial<Exercise> = {}
): Exercise => ({
  difficulty: 'Intermediate',
  location: 'Anywhere',
  trainingLoad: 'Moderate',
  measurementTypes: ['reps'],
  favorite: false,
  custom: false,

  ...options,

  id,
  name,
  category,
  equipment,
  muscles,
  instructions,

  videoUrl: options.videoUrl || getExerciseVideo(id)
});