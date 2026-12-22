import { exercise } from './factory';

const recoveryExercise = (id: string, name: string, equipment: string, instructions: string) =>
  exercise(id, name, 'Recovery', equipment, 'Full Body', instructions, {
    trainingGoal: 'Recovery and relaxation',
    trainingLoad: 'Low', measurementTypes: ['duration']
  });

export const recovery = [
  recoveryExercise('re-01', 'Recovery Walk', 'Shoes', 'Walk at an easy comfortable pace.'),
  recoveryExercise('re-02', 'Easy Recovery Cycling', 'Exercise Bike', 'Cycle with light resistance.'),
  recoveryExercise('re-03', 'Diaphragmatic Breathing', 'Mat', 'Breathe slowly in a relaxed position.'),
  recoveryExercise('re-04', 'Gentle Full Body Mobility', 'Mat', 'Move through comfortable joint ranges.'),
  recoveryExercise('re-05', 'Quadriceps Foam Rolling', 'Foam Roller', 'Use gentle pressure along the thigh.'),
  recoveryExercise('re-06', 'Calf Foam Rolling', 'Foam Roller', 'Roll the calf without excessive pressure.'),
  recoveryExercise('re-07', 'Glute Foam Rolling', 'Foam Roller', 'Use comfortable controlled pressure.'),
  recoveryExercise('re-08', 'Thoracic Foam Rolling', 'Foam Roller', 'Support the upper back and move gently.'),
  recoveryExercise('re-09', 'Relaxed Supine Breathing', 'Mat', 'Rest comfortably while breathing naturally.'),
  recoveryExercise('re-10', 'Gentle Recovery Stretching', 'Mat', 'Use comfortable stretches without forcing any position.')
];