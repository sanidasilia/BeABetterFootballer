import type { WorkoutSet } from '../types/workout';

export const totalVolume = (sets: WorkoutSet[]) =>
  sets.filter(x => x.completed)
    .reduce((sum, x) => sum + (x.weight ?? 0) * (x.reps ?? 0), 0);

export const totalReps = (sets: WorkoutSet[]) =>
  sets.filter(x => x.completed)
    .reduce((sum, x) => sum + (x.reps ?? 0), 0);

export const maxWeight = (sets: WorkoutSet[]) =>
  Math.max(0, ...sets.filter(x => x.completed).map(x => x.weight ?? 0));

export const estimated1RM = (weight: number, reps: number) =>
  weight > 0 && reps >= 1 && reps <= 10
    ? Math.round((reps === 1 ? weight : weight * (1 + reps / 30)) * 10) / 10
    : 0;

export const bestEstimated1RM = (sets: WorkoutSet[]) =>
  Math.max(0, ...sets.filter(x => x.completed)
    .map(x => estimated1RM(x.weight ?? 0, x.reps ?? 0)));

export const sessionLoad = (minutes: number, rpe: number) =>
  minutes > 0 && rpe >= 0 && rpe <= 10 ? minutes * rpe : 0;

export const completionRate = (completed: number, planned: number) =>
  planned > 0 ? Math.min(100, Math.round(completed / planned * 100)) : 0;

export const percentageChange = (previous: number, current: number) =>
  previous > 0 ? Math.round((current - previous) / previous * 1000) / 10 : null;
