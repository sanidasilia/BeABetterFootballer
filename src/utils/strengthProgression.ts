import type { Workout, WorkoutSet } from '../types/workout';

export type Readiness = 'unknown' | 'ready' | 'tired' | 'pain';

export type ProgressionStatus =
  'increase' | 'maintain' | 'review' | 'insufficient';

export type ProgressionResult = {
  status: ProgressionStatus;
  currentWeight?: number;
  suggestedWeight?: number;
  change?: number;
  reasons: string[];
};

export type ProgressionContext = {
  readiness: Readiness;
  matchClose: boolean | null;
  techniqueGood: boolean | null;
  increment: number;
};

export function evaluateProgression(
  exerciseId: string,
  workouts: Workout[],
  sets: WorkoutSet[],
  context: ProgressionContext
): ProgressionResult {

  const result = (
    status: ProgressionStatus,
    reasons: string[],
    currentWeight?: number,
    suggestedWeight?: number
  ): ProgressionResult => ({
    status, reasons, currentWeight, suggestedWeight,
    change: currentWeight && suggestedWeight !== undefined
      ? Math.round((suggestedWeight - currentWeight) / currentWeight * 1000) / 10
      : undefined
  });

  // Recovery and safety checks
  if (context.readiness === 'pain')
    return result('review', ['Pain reported. Stop the painful movement and review with a qualified professional.']);

  if (context.readiness === 'tired' || context.matchClose === true)
    return result('review', ['High fatigue or upcoming match. Review training load before progressing.']);

  if (context.techniqueGood === false)
    return result('review', ['Improve movement quality before adding weight.']);

  const sessions = workouts
    .filter(w => w.status === 'completed' &&
      w.exercises.some(e => e.exerciseId === exerciseId && e.block === 'Main'))
    .sort((a, b) => (b.completedAt ?? b.date).localeCompare(a.completedAt ?? a.date));

  if (sessions.length < 2)
    return result('insufficient', ['At least two comparable sessions are required.']);

  const [latest, previous] = sessions;

  const latestItems = latest.exercises.filter(x =>
    x.exerciseId === exerciseId && x.block === 'Main');

  const previousItems = previous.exercises.filter(x =>
    x.exerciseId === exerciseId && x.block === 'Main');

  if (latestItems.length !== 1 || previousItems.length !== 1)
    return result('insufficient', ['Multiple exercise variations require manual review.']);

  const a = latestItems[0], b = previousItems[0];

  if (!latest.templateId || latest.templateId !== previous.templateId ||
      latest.date === previous.date || a.id !== b.id ||
      a.reps !== b.reps || a.sets !== b.sets ||
      a.perSide !== b.perSide || a.rest !== b.rest || a.tempo !== b.tempo)
    return result('insufficient', ['The last two training sessions are not comparable.']);

  if (!a.reps || !a.sets)
    return result('insufficient', ['No repetition or set target available.']);

  const sessionSets = (workout: Workout, itemId: string) =>
    sets.filter(x => x.workoutId === workout.id &&
      x.workoutExerciseId === itemId && x.completed);

  const first = sessionSets(latest, a.id);
  const second = sessionSets(previous, b.id);

  if (first.length !== a.sets || second.length !== b.sets)
    return result('maintain', ['Not all planned working sets were completed.']);

  const records = [...first, ...second];

  if (records.some(x => x.weight === undefined ||
      !Number.isFinite(x.weight) || x.weight <= 0))
    return result('insufficient', ['Enter actual training weights for every working set.']);

  const currentWeight = first[0].weight!;

  if (records.some(x => x.weight !== currentWeight))
    return result('maintain', ['Maintain a consistent load before reassessment.'], currentWeight);

  if (records.some(x => x.reps === undefined || !Number.isFinite(x.reps)))
    return result('insufficient', ['Missing repetitions.'], currentWeight);

  if (records.some(x => x.reps! < a.reps!))
    return result('maintain', ['Target repetitions were not consistently achieved.'], currentWeight);

  if (records.some(x => x.rir === undefined ||
      !Number.isFinite(x.rir) || x.rir < 0 || x.rir > 10))
    return result('insufficient', ['Record RIR after each working set.'], currentWeight);

  if (records.some(x => x.rir! < 2))
    return result('review', ['Some sets were performed close to failure. Review the current load.'], currentWeight);

  if (records.some(x => x.rir! < 3))
    return result('maintain', ['Keep the current weight until performance is more consistent.'], currentWeight);

  if (latest.sessionRpe === undefined || latest.sessionRpe > 7 ||
      previous.sessionRpe === undefined || previous.sessionRpe > 7)
    return result('maintain', ['Session effort is high or insufficiently recorded.'], currentWeight);

  if (context.readiness !== 'ready' ||
      context.matchClose !== false || context.techniqueGood !== true)
    return result('maintain', ['Confirm recovery, match schedule and technique.'], currentWeight);

  const increment = context.increment;

  if (!Number.isFinite(increment) || increment <= 0)
    return result('maintain', ['Enter the smallest available weight increment.'], currentWeight);

  const next = Math.round((currentWeight + increment) * 100) / 100;

  if ((next - currentWeight) / currentWeight > 0.05 || next <= currentWeight)
    return result('maintain', [
      'The available increment is too large for the conservative progression rule.'
    ], currentWeight);

  return result('increase', [
    'All working sets completed.',
    'Two comparable sessions at the same weight.',
    'Target repetitions achieved.',
    'Sufficient repetitions in reserve.',
    'Recovery and technique confirmed.'
  ], currentWeight, next);
}