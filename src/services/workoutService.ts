import { get, getAll, save, remove, newId } from '../db';
import type { Workout, WorkoutTemplate, WorkoutSet } from '../types/workout';

export const workoutService = {
  templates: () => getAll<WorkoutTemplate>('workoutTemplates'),
  template: (id: string) => get<WorkoutTemplate>('workoutTemplates', id),
  saveTemplate: (item: WorkoutTemplate) => save('workoutTemplates', item),
  deleteTemplate: (id: string) => remove('workoutTemplates', id),

  workouts: () => getAll<Workout>('workouts'),
  workout: (id: string) => get<Workout>('workouts', id),
  saveWorkout: (item: Workout) => save('workouts', item),

  sets: () => getAll<WorkoutSet>('workoutSets'),
  saveSet: (item: WorkoutSet) => save('workoutSets', item),
  deleteSet: (id: string) => remove('workoutSets', id),

  async createWorkout(template: WorkoutTemplate, date: string, calendarId?: string) {
    return save<Workout>('workouts', {
      id: newId(),
      templateId: template.id,
      calendarId,
      name: template.name,
      date,
      status: 'planned',
      exercises: structuredClone(template.exercises)
    });
  },

  async startWorkout(workout: Workout) {
    return save<Workout>('workouts', {
      ...workout,
      status: 'in-progress',
      startedAt: workout.startedAt ?? new Date().toISOString()
    });
  },

  async completeWorkout(workout: Workout, sessionRpe: number, notes = '') {
    const completedAt = new Date().toISOString();
    const duration = workout.startedAt
      ? Math.max(0, Math.round((Date.parse(completedAt) - Date.parse(workout.startedAt)) / 60000))
      : undefined;

    return save<Workout>('workouts', {
      ...workout, status: 'completed', completedAt, duration, sessionRpe, notes
    });
  },

  async workoutSets(workoutId: string) {
    return (await getAll<WorkoutSet>('workoutSets'))
      .filter(x => x.workoutId === workoutId);
  },

  async exerciseHistory(exerciseId: string) {
    return (await getAll<WorkoutSet>('workoutSets'))
      .filter(x => x.exerciseId === exerciseId && x.completed)
      .sort((a, b) => b.date.localeCompare(a.date));
  },

  async duplicateTemplate(template: WorkoutTemplate) {
    return save<WorkoutTemplate>('workoutTemplates', {
      ...structuredClone(template),
      id: newId(),
      name: `${template.name} (Copy)`,
      exercises: template.exercises.map(x => ({ ...x, id: newId() })),
      favorite: false,
      custom: true
    });
  }
};