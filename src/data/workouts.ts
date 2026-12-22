import { getAll, save } from '../db';
import type {
  WorkoutTemplate, WorkoutCategory, WorkoutLocation
} from '../types/workout';
import { applyWorkoutPreset } from './workoutPresets';


type Definition = [
  string, string, WorkoutCategory, WorkoutLocation, string
];

const definitions: Definition[] = [
  // Strength
  ['st-01', 'Lower Body Strength', 'Strength', 'Gym', 'Lower body force production'],
  ['st-02', 'Upper Body Strength', 'Strength', 'Gym', 'Upper body strength and physical duels'],
  ['st-03', 'Full Body Strength', 'Strength', 'Gym', 'Total body strength'],
  ['st-04', 'Unilateral Strength', 'Strength', 'Gym', 'Single-leg strength and stability'],
  ['st-05', 'Posterior Chain', 'Strength', 'Gym', 'Glutes and hamstrings'],
  ['st-06', 'Functional Football Strength', 'Strength', 'Gym', 'Football-specific strength'],

  // Hypertrophy
  ['hy-01', 'Upper Body Hypertrophy', 'Hypertrophy', 'Gym', 'Upper body muscle development'],
  ['hy-02', 'Lower Body Hypertrophy', 'Hypertrophy', 'Gym', 'Lower body muscle development'],
  ['hy-03', 'Full Body Hypertrophy', 'Hypertrophy', 'Gym', 'Overall muscle development'],

  // Power & Plyometrics
  ['pw-01', 'Plyometric Foundations', 'Power', 'Pitch', 'Landing mechanics and jumping'],
  ['pw-02', 'Vertical Power', 'Power', 'Gym', 'Vertical explosiveness'],
  ['pw-03', 'Horizontal Power', 'Power', 'Pitch', 'Horizontal force production'],
  ['pw-04', 'Reactive Strength', 'Power', 'Pitch', 'Reactive jumping ability'],
  ['pw-05', 'Single-Leg Power', 'Power', 'Pitch', 'Unilateral explosiveness'],
  ['pw-06', 'Football Explosiveness', 'Power', 'Pitch', 'Explosive football movements'],

  // Speed
  ['sp-01', 'Acceleration Development', 'Speed', 'Pitch', 'First steps and acceleration'],
  ['sp-02', 'Maximum Velocity', 'Speed', 'Pitch', 'Sprint mechanics'],
  ['sp-03', 'Sprint Technique', 'Speed', 'Pitch', 'Running efficiency'],
  ['sp-04', 'First Step Quickness', 'Speed', 'Pitch', 'Initial acceleration'],
  ['sp-05', 'Football Speed', 'Speed', 'Pitch', 'Football-specific speed'],

  // Agility
  ['ag-01', 'Change of Direction', 'Agility', 'Pitch', 'Directional movement'],
  ['ag-02', 'Deceleration Mechanics', 'Agility', 'Pitch', 'Braking and control'],
  ['ag-03', 'Reactive Agility', 'Agility', 'Pitch', 'Reaction and movement'],
  ['ag-04', 'Multidirectional Movement', 'Agility', 'Pitch', 'Multidirectional control'],

  // Endurance
  ['en-01', 'Aerobic Base', 'Endurance', 'Pitch', 'Aerobic development'],
  ['en-02', 'Aerobic Intervals', 'Endurance', 'Pitch', 'Aerobic capacity'],
  ['en-03', 'Football Conditioning', 'Endurance', 'Pitch', 'Football fitness'],
  ['en-04', 'Repeated Sprint Ability', 'Endurance', 'Pitch', 'Repeated sprint performance'],

  // Technical
  ['te-01', 'First Touch', 'Technical', 'Pitch', 'Receiving and controlling the ball'],
  ['te-02', 'Weak Foot Development', 'Technical', 'Pitch', 'Weak foot proficiency'],
  ['te-03', 'Passing Accuracy', 'Technical', 'Pitch', 'Passing quality'],
  ['te-04', 'Dribbling & Ball Mastery', 'Technical', 'Pitch', 'Ball control'],
  ['te-05', 'Finishing', 'Technical', 'Pitch', 'Shooting and finishing'],
  ['te-06', 'CAM Development', 'Technical', 'Pitch', 'Attacking midfielder development'],
  ['te-07', 'Scanning & Decision Making', 'Technical', 'Pitch', 'Awareness and decisions'],

  // Core
  ['co-01', 'Core Stability', 'Core', 'Home', 'Trunk stability'],
  ['co-02', 'Rotational Strength', 'Core', 'Gym', 'Rotational control'],
  ['co-03', 'Football Core', 'Core', 'Home', 'Football-specific trunk strength'],

  // Mobility
  ['mo-01', 'Full Body Mobility', 'Mobility', 'Home', 'Overall mobility'],
  ['mo-02', 'Hip Mobility', 'Mobility', 'Home', 'Hip range of motion'],
  ['mo-03', 'Ankle Mobility', 'Mobility', 'Home', 'Ankle range of motion'],
  ['mo-04', 'Lower Body Flexibility', 'Mobility', 'Home', 'Lower body flexibility'],
  ['mo-05', 'Upper Body Mobility', 'Mobility', 'Home', 'Upper body mobility'],

  // Injury Prevention
  ['ip-01', 'Knee Stability', 'Prevention', 'Home', 'Knee control'],
  ['ip-02', 'Hamstring Strength', 'Prevention', 'Gym', 'Hamstring capacity'],
  ['ip-03', 'Ankle Stability', 'Prevention', 'Home', 'Ankle control'],
  ['ip-04', 'Adductor Strength', 'Prevention', 'Home', 'Adductor capacity'],

  // Recovery & Match Preparation
  ['re-01', 'Active Recovery', 'Recovery', 'Anywhere', 'Active recovery'],
  ['re-02', 'Post-Match Recovery', 'Recovery', 'Home', 'Recovery after matches'],
  ['re-03', 'Pre-Match Activation', 'Mixed', 'Pitch', 'Match preparation']
];

// Default workout templates
export const workoutCatalog: WorkoutTemplate[] = definitions.map(
  ([id, name, category, location, goal]) => ({
    id: `tpl-${id}`, name, category, location,
    description: goal, goals: [goal],
    intensity: 'Low', duration: 0,
    exercises: [], favorite: false, custom: false
  })
);

// Seed missing templates without overwriting existing data
let pending: Promise<void> | undefined;


export function seedWorkoutTemplates(): Promise<void> {
  if (!pending) {
    pending = (async () => {
      const existing = await getAll<WorkoutTemplate>('workoutTemplates');
      const items = new Map(existing.map(x => [x.id, x]));

      for (const item of workoutCatalog) {
        const previous = items.get(item.id);

        if (!previous) {
          await save('workoutTemplates', applyWorkoutPreset(item));
        } else if (
          !previous.custom &&
          !previous.presetVersion &&
          previous.exercises.length === 0 &&
          previous.duration === 0 &&
          previous.intensity === item.intensity &&
          previous.name === item.name &&
          previous.description === item.description &&
          previous.category === item.category &&
          previous.location === item.location &&
          JSON.stringify(previous.goals) === JSON.stringify(item.goals)
        ) {
          await save('workoutTemplates', applyWorkoutPreset(previous));
        }
      }
    })().finally(() => { pending = undefined; });
  }

  return pending;
}