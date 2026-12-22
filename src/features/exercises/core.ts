import { exercise } from './factory';

const coreExercise = (id: string, name: string, equipment: string, instructions: string) =>
  exercise(id, name, 'Core', equipment, 'Core', instructions, {
    trainingGoal: 'Trunk strength and stability', measurementTypes: ['reps', 'duration']
  });

export const core = [
  coreExercise('co-01', 'Forearm Plank', 'Mat', 'Maintain neutral spinal alignment.'),
  coreExercise('co-02', 'High Plank', 'Mat', 'Keep shoulders and hips aligned.'),
  coreExercise('co-03', 'Side Plank', 'Mat', 'Maintain an elevated stable pelvis.'),
  coreExercise('co-04', 'Side Plank Reach Through', 'Mat', 'Rotate with controlled trunk movement.'),
  coreExercise('co-05', 'Dead Bug', 'Mat', 'Move opposite limbs while maintaining trunk control.'),
  coreExercise('co-06', 'Bird Dog', 'Mat', 'Avoid pelvic rotation.'),
  coreExercise('co-07', 'Hollow Body Hold', 'Mat', 'Maintain controlled abdominal tension.'),
  coreExercise('co-08', 'Reverse Crunch', 'Mat', 'Use controlled pelvic movement.'),
  coreExercise('co-09', 'Heel Taps', 'Mat', 'Maintain trunk position during alternating taps.'),
  coreExercise('co-10', 'Bicycle Crunch', 'Mat', 'Rotate with controlled movement.'),
  coreExercise('co-11', 'Mountain Climber', 'Mat', 'Keep shoulders stable while alternating knee drives.'),
  coreExercise('co-12', 'Plank Shoulder Taps', 'Mat', 'Minimize trunk rotation.'),
  coreExercise('co-13', 'Pallof Press', 'Cable, Resistance Band', 'Resist rotation while extending the arms.'),
  coreExercise('co-14', 'Pallof Hold', 'Cable, Resistance Band', 'Maintain a stable trunk against resistance.'),
  coreExercise('co-15', 'Cable Wood Chop', 'Cable Machine', 'Rotate with controlled coordination.'),
  coreExercise('co-16', 'Cable Lift', 'Cable Machine', 'Move diagonally while maintaining control.'),
  coreExercise('co-17', 'Bear Crawl', 'Bodyweight', 'Maintain coordinated opposite limb movement.'),
  coreExercise('co-18', 'Bear Plank', 'Mat', 'Keep knees just above the floor with stable alignment.'),
  coreExercise('co-19', 'Swiss Ball Rollout', 'Swiss Ball', 'Extend within a controllable range.'),
  coreExercise('co-20', 'Ab Wheel Rollout', 'Ab Wheel', 'Limit extension to a range you can control.')
];