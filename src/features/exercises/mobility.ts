import { exercise } from './factory';

const mobilityExercise = (id: string, name: string, muscles: string, instructions: string) =>
  exercise(id, name, 'Mobility', 'Mat', muscles, instructions, {
    trainingGoal: 'Functional range of motion', trainingLoad: 'Low',
    measurementTypes: ['duration', 'reps']
  });

export const mobility = [
  mobilityExercise('mo-01', '90/90 Hip Switch', 'Hips', 'Rotate between comfortable seated hip positions.'),
  mobilityExercise('mo-02', '90/90 Forward Lean', 'Hips, Glutes', 'Lean gently over the front leg.'),
  mobilityExercise('mo-03', 'Hip CARs', 'Hips', 'Perform slow controlled hip rotations.'),
  mobilityExercise('mo-04', 'Hip Flexor Stretch', 'Hip Flexors', 'Move gently into a comfortable stretch.'),
  mobilityExercise('mo-05', 'Couch Stretch', 'Quads, Hip Flexors', 'Use a comfortable supported position.'),
  mobilityExercise('mo-06', 'Adductor Rock Back', 'Adductors', 'Shift the hips back with controlled movement.'),
  mobilityExercise('mo-07', 'Butterfly Stretch', 'Adductors', 'Allow the knees to lower naturally.'),
  mobilityExercise('mo-08', 'Frog Stretch', 'Adductors', 'Use a comfortable range without forcing.'),
  mobilityExercise('mo-09', 'Hamstring Stretch', 'Hamstrings', 'Maintain a gentle stretch behind the thigh.'),
  mobilityExercise('mo-10', 'Active Straight Leg Raise', 'Hamstrings', 'Raise one leg within a controlled range.'),
  mobilityExercise('mo-11', 'Supine Hamstring Floss', 'Hamstrings', 'Alternate comfortable knee flexion and extension.'),
  mobilityExercise('mo-12', 'Dynamic Leg Swings', 'Hips', 'Swing within a controlled range.'),
  mobilityExercise('mo-13', 'Lateral Leg Swings', 'Hips, Adductors', 'Use support while moving the leg sideways.'),
  mobilityExercise('mo-14', 'Figure Four Stretch', 'Glutes', 'Maintain a comfortable hip stretch.'),
  mobilityExercise('mo-15', 'Pigeon Stretch', 'Glutes, Hips', 'Avoid forcing the hip or knee position.'),
  mobilityExercise('mo-16', 'Deep Squat Hold', 'Hips, Ankles', 'Use support and a comfortable squat depth.'),
  mobilityExercise('mo-17', 'Cossack Squat', 'Adductors, Hips', 'Shift from side to side within a controlled range.'),
  mobilityExercise('mo-18', 'World’s Greatest Stretch', 'Hips, Thoracic Spine', 'Combine a supported lunge with gentle rotation.'),
  mobilityExercise('mo-19', 'Knee to Wall', 'Ankles', 'Move the knee forwards with the heel grounded.'),
  mobilityExercise('mo-20', 'Ankle Circles', 'Ankles', 'Rotate the ankle slowly in both directions.'),
  mobilityExercise('mo-21', 'Straight-knee Calf Stretch', 'Calves', 'Keep the rear heel grounded.'),
  mobilityExercise('mo-22', 'Bent-knee Calf Stretch', 'Soleus', 'Bend the knee gently while keeping the heel grounded.'),
  mobilityExercise('mo-23', 'Thoracic Rotation', 'Thoracic Spine', 'Rotate gently through the upper back.'),
  mobilityExercise('mo-24', 'Open Book', 'Thoracic Spine', 'Rotate the upper arm from a side-lying position.'),
  mobilityExercise('mo-25', 'Cat Cow', 'Spine', 'Alternate gentle spinal flexion and extension.'),
  mobilityExercise('mo-26', 'Child’s Pose', 'Back, Hips', 'Rest in a comfortable supported position.'),
  mobilityExercise('mo-27', 'Wall Slides', 'Shoulders', 'Move the arms upwards within a comfortable range.'),
  mobilityExercise('mo-28', 'Shoulder CARs', 'Shoulders', 'Perform slow controlled shoulder rotations.'),
  mobilityExercise('mo-29', 'Quadriceps Stretch', 'Quads', 'Use support and maintain comfortable knee flexion.'),
  mobilityExercise('mo-30', 'Wrist Mobility', 'Wrists', 'Move gently through comfortable wrist ranges.')
];