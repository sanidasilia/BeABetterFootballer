import type {
  WorkoutExercise, WorkoutTemplate, WorkoutIntensity
} from '../types/workout';

type Drill = Omit<WorkoutExercise, 'id' | 'order'>;
type Group = 'gym' | 'pitch' | 'home' | 'recovery';

type Preset = {
  duration: number;
  intensity: WorkoutIntensity;
  group: Group;
  exercises: Drill[];
};

// Exercise builders
const r = (exerciseId: string, sets: number, reps: number,
  rest = 60, perSide = false, notes = ''): Drill => ({
  exerciseId, sets, reps, rest, perSide, block: 'Main',
  notes: [perSide ? 'Perform on each side.' : '', notes].filter(Boolean).join(' ')
});

const t = (exerciseId: string, sets: number, duration: number,
  rest = 30, notes = ''): Drill => ({
  exerciseId, sets, duration, rest, block: 'Main', notes
});

const d = (exerciseId: string, sets: number, distance: number,
  rest = 120, notes = ''): Drill => ({
  exerciseId, sets, distance, rest, block: 'Main', notes
});

const w = (exerciseId: string, sets: number, reps: number,
  rest = 120, perSide = false): Drill => ({
  ...r(exerciseId, sets, reps, rest, perSide),
  rir: 3,
  notes: `${perSide ? 'Each side. ' : ''}Choose a controlled load; keep 3 reps in reserve.`
});

const p = (duration: number, intensity: WorkoutIntensity,
  group: Group, ...exercises: Drill[]): Preset => ({
  duration, intensity, group, exercises
});

// Shared warm-ups
const warmups: Record<Group, Drill[]> = {
  gym: [
    t('re-01', 1, 180, 0),
    r('lb-05', 1, 8, 15),
    r('mo-27', 1, 8, 15),
    r('mo-18', 1, 5, 15, true)
  ],
  pitch: [
    t('en-01', 1, 300, 30, 'Easy pace'),
    r('mo-12', 1, 8, 15, true),
    r('mo-13', 1, 8, 15, true),
    d('sp-04', 2, 15, 30),
    d('sp-17', 3, 10, 60, 'Gradually build speed; not maximal.')
  ],
  home: [
    t('re-04', 1, 120, 0),
    r('mo-25', 1, 8, 15)
  ],
  recovery: []
};

const cooldowns: Record<Group, Drill[]> = {
  gym: [t('re-01', 1, 120, 0), t('re-10', 1, 120, 0)],
  pitch: [t('re-01', 1, 180, 0), t('re-10', 1, 120, 0)],
  home: [t('re-09', 1, 120, 0)],
  recovery: []
};

export const workoutPresets: Record<string, Preset> = {

  // STRENGTH
  'st-01': p(45, 'Moderate', 'gym',
    w('lb-01', 3, 6, 150),
    w('lb-14', 3, 6, 150),
    w('lb-06', 2, 8, 90, true),
    w('lb-26', 2, 12, 60),
    t('co-01', 2, 30)),

  'st-02': p(45, 'Moderate', 'gym',
    w('ub-01', 3, 8),
    w('ub-08', 3, 8),
    w('ub-12', 2, 8),
    w('ub-15', 2, 8),
    w('ub-19', 2, 12, 60),
    d('ub-24', 2, 20, 90)),

  'st-03': p(50, 'Moderate', 'gym',
    w('lb-01', 3, 6, 150),
    w('ub-01', 3, 8),
    w('lb-15', 2, 8),
    w('ub-09', 2, 8, 90, true),
    w('lb-09', 2, 8, 90, true),
    t('co-03', 2, 20, 30, 'Each side')),

  'st-04': p(45, 'Moderate', 'gym',
    w('lb-06', 3, 6, 120, true),
    w('lb-16', 2, 8, 90, true),
    w('lb-12', 2, 8, 90, true),
    w('ub-09', 2, 8, 90, true),
    d('ub-25', 2, 20, 60, 'Each side')),

  'st-05': p(45, 'Moderate', 'gym',
    w('lb-14', 3, 6, 150),
    w('lb-18', 3, 8),
    w('lb-24', 2, 10, 90),
    w('lb-26', 2, 12, 60),
    r('co-06', 2, 8, 30, true)),

  'st-06': p(45, 'Moderate', 'gym',
    w('lb-17', 3, 5, 180),
    w('lb-09', 2, 8, 90, true),
    w('ub-16', 2, 8, 90, true),
    w('ub-09', 2, 8, 90, true),
    d('ub-24', 2, 20, 60),
    r('co-13', 2, 10, 45, true)),

  // HYPERTROPHY
  'hy-01': p(45, 'Moderate', 'gym',
    w('ub-03', 3, 10, 90),
    w('ub-11', 3, 10, 90),
    w('ub-12', 2, 10, 90),
    w('ub-17', 2, 12, 60),
    w('ub-20', 2, 12, 60),
    w('ub-22', 2, 12, 60)),

  'hy-02': p(45, 'Moderate', 'gym',
    w('lb-22', 3, 10),
    w('lb-18', 3, 10),
    w('lb-24', 2, 12, 90),
    w('lb-23', 2, 12, 90),
    w('lb-27', 2, 12, 60)),

  'hy-03': p(50, 'Moderate', 'gym',
    w('lb-01', 3, 10),
    w('ub-01', 3, 10),
    w('ub-08', 3, 10),
    w('lb-15', 2, 10),
    w('ub-15', 2, 10, 90)),

  // POWER & PLYOMETRICS
  'pw-01': p(30, 'Moderate', 'pitch',
    r('pl-01', 2, 5, 60),
    r('pl-02', 2, 4, 90),
    r('pl-03', 2, 8, 90),
    r('pl-27', 2, 4, 90)),

  'pw-02': p(35, 'Moderate', 'gym',
    r('pl-01', 2, 5, 60),
    r('pl-07', 3, 4, 120),
    r('pl-08', 2, 4, 120),
    r('pl-09', 2, 3, 120, false, 'Use a suitably low box. Step down.')),

  'pw-03': p(35, 'Moderate', 'pitch',
    r('pl-05', 2, 6, 90),
    r('pl-11', 3, 3, 120),
    r('pl-27', 2, 4, 90)),

  'pw-04': p(30, 'Moderate', 'pitch',
    r('pl-03', 2, 8, 90),
    r('pl-06', 2, 8, 90),
    r('pl-20', 2, 4, 120),
    r('pl-25', 2, 6, 90)),

  'pw-05': p(35, 'Moderate', 'pitch',
    r('ip-06', 2, 1, 30, true, 'Hold for 20 seconds.'),
    r('pl-13', 2, 4, 120, true),
    r('pl-14', 2, 3, 120, true),
    r('pl-15', 2, 3, 120, true)),

  'pw-06': p(40, 'High', 'pitch',
    r('pl-08', 2, 4, 120),
    r('pl-11', 2, 3, 120),
    d('sp-17', 3, 10, 150),
    d('sp-18', 2, 20, 180)),

  // SPEED
  'sp-01': p(35, 'High', 'pitch',
    r('sp-01', 2, 6, 45, true),
    d('sp-11', 3, 10, 120),
    d('sp-17', 4, 10, 150),
    d('sp-18', 2, 20, 180)),

  'sp-02': p(40, 'High', 'pitch',
    d('sp-05', 2, 15, 60),
    d('sp-19', 3, 30, 180, 'Progressive build-up'),
    d('sp-20', 3, 10, 240,
      '20m gradual build-up before timed zone. Advanced session.')),

  'sp-03': p(30, 'Moderate', 'pitch',
    d('sp-04', 2, 15, 45),
    d('sp-05', 2, 15, 45),
    d('sp-08', 2, 15, 45),
    d('sp-09', 2, 15, 60),
    d('sp-06', 2, 15, 60)),

  'sp-04': p(35, 'High', 'pitch',
    r('sp-02', 2, 5, 45, true),
    d('sp-12', 3, 5, 120),
    d('sp-14', 3, 10, 150),
    d('sp-16', 3, 5, 120)),

  'sp-05': p(40, 'High', 'pitch',
    d('sp-15', 3, 10, 150),
    d('sp-24', 3, 20, 180),
    d('ag-20', 3, 15, 150),
    d('sp-18', 2, 20, 180)),

  // AGILITY & DECELERATION
  'ag-01': p(35, 'Moderate', 'pitch',
    r('ag-09', 3, 2, 90, true),
    r('ag-10', 2, 2, 90, true),
    r('ag-11', 2, 2, 90, true),
    r('ag-15', 3, 1, 90)),

  'ag-02': p(30, 'Moderate', 'pitch',
    r('pl-01', 2, 5, 60),
    r('ag-19', 4, 1, 90, false, 'Start at controlled speed.'),
    r('ag-09', 2, 2, 90, true),
    r('ag-10', 2, 2, 90, true)),

  'ag-03': p(35, 'Moderate', 'pitch',
    t('ag-17', 4, 15, 60),
    t('ag-18', 4, 10, 75),
    d('sp-15', 3, 10, 120)),

  'ag-04': p(30, 'Moderate', 'pitch',
    t('ag-01', 3, 15, 30),
    t('ag-03', 3, 15, 30),
    d('ag-06', 3, 10, 45),
    d('ag-08', 3, 15, 90),
    r('ag-12', 2, 1, 90)),

  // ENDURANCE
  'en-01': p(35, 'Low', 'pitch',
    t('en-01', 1, 1200, 0, 'Conversational pace. Do not chase speed.')),

  'en-02': p(35, 'Moderate', 'pitch',
    t('en-07', 8, 30, 30, 'Controlled intervals, not all-out.')),

  'en-03': p(35, 'Moderate', 'pitch',
    t('en-12', 4, 90, 60),
    t('en-10', 4, 30, 60, 'Controlled turns.'),
    t('te-12', 3, 45, 45)),

  'en-04': p(30, 'High', 'pitch',
    d('en-11', 5, 20, 30,
      'Advanced repeated-sprint session. Stop if sprint quality deteriorates.')),

  // TECHNICAL FOOTBALL
  'te-01': p(30, 'Low', 'pitch',
    r('te-03', 3, 20, 30),
    r('te-08', 3, 12, 45, true),
    r('te-09', 3, 10, 45, true),
    t('te-25', 3, 60, 30)),

  'te-02': p(30, 'Low', 'pitch',
    r('te-04', 4, 20, 30),
    t('te-14', 3, 45, 30, 'Prioritize left foot.'),
    r('te-22', 3, 6, 60),
    t('te-25', 3, 45, 30, 'Left foot emphasis.')),

  'te-03': p(35, 'Low', 'pitch',
    r('te-01', 3, 20, 30),
    r('te-02', 3, 15, 30),
    r('te-05', 3, 10, 45),
    r('te-06', 3, 8, 60),
    r('te-07', 3, 8, 60)),

  'te-04': p(30, 'Moderate', 'pitch',
    t('te-14', 3, 30, 30),
    t('te-15', 3, 30, 30),
    t('te-16', 3, 30, 30),
    t('te-13', 4, 30, 45),
    r('te-18', 2, 10, 30, true),
    r('te-20', 3, 3, 60)),

  'te-05': p(35, 'Moderate', 'pitch',
    r('te-21', 3, 8, 60),
    r('te-22', 3, 6, 60),
    r('te-23', 3, 6, 60)),

  'te-06': p(40, 'Moderate', 'pitch',
    r('te-11', 3, 10, 45),
    r('te-10', 3, 10, 45, true),
    r('te-09', 3, 10, 45, true),
    r('te-07', 3, 8, 60),
    r('te-23', 3, 6, 60),
    t('te-24', 3, 20, 45)),

  'te-07': p(30, 'Low', 'pitch',
    r('te-11', 4, 10, 45),
    r('te-10', 3, 10, 45, true),
    t('ag-17', 3, 15, 45),
    r('te-05', 3, 10, 45)),

  // CORE
  'co-01': p(20, 'Low', 'home',
    t('co-01', 3, 25, 30),
    t('co-03', 2, 20, 30, 'Each side'),
    r('co-05', 2, 8, 30, true),
    r('co-06', 2, 8, 30, true)),

  'co-02': p(25, 'Moderate', 'gym',
    r('co-13', 3, 10, 45, true),
    r('co-15', 2, 10, 60, true),
    r('co-16', 2, 10, 60, true),
    t('co-14', 2, 20, 30, 'Each side')),

  'co-03': p(20, 'Moderate', 'home',
    r('co-12', 2, 10, 45, true),
    t('co-18', 3, 20, 30),
    r('co-04', 2, 8, 30, true),
    t('co-07', 2, 20, 30)),

  // MOBILITY & FLEXIBILITY
  'mo-01': p(20, 'Low', 'home',
    r('mo-01', 2, 8, 15),
    r('mo-06', 2, 8, 15, true),
    r('mo-19', 2, 10, 15, true),
    r('mo-24', 2, 8, 15, true),
    r('mo-27', 2, 8, 15)),

  'mo-02': p(20, 'Low', 'home',
    r('mo-01', 2, 10, 15),
    r('mo-03', 2, 5, 15, true),
    t('mo-04', 2, 30, 15, 'Each side'),
    t('mo-05', 2, 30, 15, 'Each side'),
    r('mo-06', 2, 8, 15, true)),

  'mo-03': p(15, 'Low', 'home',
    r('mo-19', 3, 10, 15, true),
    r('mo-20', 2, 10, 15, true),
    t('mo-21', 2, 30, 15, 'Each side'),
    t('mo-22', 2, 30, 15, 'Each side')),

  'mo-04': p(20, 'Low', 'home',
    t('mo-09', 2, 30, 15, 'Each side'),
    t('mo-04', 2, 30, 15, 'Each side'),
    t('mo-29', 2, 30, 15, 'Each side'),
    t('mo-07', 2, 30, 15),
    t('mo-14', 2, 30, 15, 'Each side'),
    t('mo-21', 2, 30, 15, 'Each side')),

  'mo-05': p(15, 'Low', 'home',
    r('mo-23', 2, 8, 15, true),
    r('mo-24', 2, 8, 15, true),
    r('mo-27', 2, 10, 15),
    r('mo-28', 2, 5, 15, true),
    r('mo-30', 2, 8, 15)),

  // INJURY PREVENTION
  'ip-01': p(20, 'Low', 'home',
    r('lb-05', 2, 10, 45),
    t('ip-06', 2, 30, 30, 'Each side'),
    r('ip-07', 2, 8, 30, true),
    r('lb-21', 2, 8, 45, true)),

  'ip-02': p(30, 'Moderate', 'gym',
    w('lb-15', 2, 8),
    w('lb-24', 2, 10, 90),
    r('ip-02', 2, 4, 120, false, 'Assisted eccentric; use suitable support.'),
    r('lb-20', 2, 10, 45)),

  'ip-03': p(20, 'Low', 'home',
    t('ip-06', 3, 25, 30, 'Each side'),
    r('lb-28', 2, 10, 45, true),
    r('lb-29', 2, 12, 45),
    r('mo-19', 2, 10, 15, true)),

  'ip-04': p(20, 'Low', 'home',
    r('mo-06', 2, 8, 30, true),
    t('ip-04', 2, 15, 45, 'Each side; requires a stable bench.'),
    r('mo-17', 2, 6, 45, true),
    r('lb-20', 2, 10, 30)),

  // RECOVERY
  're-01': p(25, 'Low', 'recovery',
    t('re-01', 1, 900, 0),
    t('re-04', 1, 300, 0),
    t('re-03', 1, 180, 0)),

  're-02': p(20, 'Low', 'recovery',
    t('re-01', 1, 600, 0),
    t('re-04', 1, 300, 0),
    t('re-09', 1, 180, 0)),

  're-03': p(20, 'Low', 'recovery',
    t('en-01', 1, 300, 0, 'Easy jog'),
    r('mo-12', 1, 8, 15, true),
    r('mo-13', 1, 8, 15, true),
    d('sp-04', 2, 10, 30),
    d('sp-17', 2, 10, 60, 'Progressive acceleration, not maximal.'))
};

// Convert a preset into a complete workout template
export function applyWorkoutPreset(item: WorkoutTemplate): WorkoutTemplate {
  const preset = workoutPresets[item.id.replace(/^tpl-/, '')];

  if (!preset || item.exercises.length || item.custom || item.presetVersion)
    return item;

  const exercises: WorkoutExercise[] = [
    ...warmups[preset.group].map(x => ({
      ...x, block: 'Warm-up' as const
    })),
    ...preset.exercises,
    ...cooldowns[preset.group].map(x => ({
      ...x, block: 'Cool-down' as const
    }))
  ].map((x, order) => ({
    ...x, id: `${item.id}-${order + 1}`, order
  }));

  return {
    ...item, exercises,
    duration: preset.duration,
    intensity: preset.intensity,
    presetVersion: 1
  };
}