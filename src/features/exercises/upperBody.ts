import { exercise } from './factory';

const upper = (
  id: string, name: string, equipment: string, muscles: string,
  goal: string, instructions: string
) => exercise(id, name, 'Strength', equipment, muscles, instructions, {
  subcategory: 'Upper Body', location: 'Gym', trainingGoal: goal,
  measurementTypes: ['weight', 'reps']
});

export const upperBody = [
  upper('ub-01', 'Dumbbell Bench Press', 'Dumbbells', 'Chest, Triceps', 'Horizontal pushing strength', 'Keep feet planted and lower with control.'),
  upper('ub-02', 'Barbell Bench Press', 'Barbell', 'Chest, Triceps', 'Upper body strength', 'Use safety supports or a spotter.'),
  upper('ub-03', 'Incline Dumbbell Press', 'Dumbbells', 'Upper Chest, Shoulders', 'Upper body strength', 'Maintain stable shoulders and a controlled descent.'),
  upper('ub-04', 'Dumbbell Floor Press', 'Dumbbells', 'Chest, Triceps', 'Pushing strength', 'Lower until upper arms gently contact the floor.'),
  upper('ub-05', 'Push-ups', 'Bodyweight', 'Chest, Triceps, Core', 'Relative strength', 'Maintain a straight body position.'),
  upper('ub-06', 'Incline Push-ups', 'Bench', 'Chest, Triceps', 'Strength foundation', 'Keep hips and shoulders aligned.'),
  upper('ub-07', 'Close Grip Push-ups', 'Bodyweight', 'Triceps, Chest', 'Pushing strength', 'Keep elbows comfortably close to the body.'),
  upper('ub-08', 'Seated Cable Row', 'Cable Machine', 'Back, Biceps', 'Pulling strength', 'Pull towards the torso without swinging.'),
  upper('ub-09', 'Single-arm Dumbbell Row', 'Dumbbell', 'Back, Core', 'Unilateral strength', 'Keep the torso stable while rowing.'),
  upper('ub-10', 'Bent-over Barbell Row', 'Barbell', 'Back, Biceps', 'Pulling strength', 'Maintain a neutral spine.'),
  upper('ub-11', 'Chest-supported Row', 'Dumbbells, Bench', 'Back', 'Upper body strength', 'Keep the chest supported throughout.'),
  upper('ub-12', 'Lat Pulldown', 'Cable Machine', 'Lats, Biceps', 'Vertical pulling strength', 'Avoid excessive backward leaning.'),
  upper('ub-13', 'Assisted Pull-ups', 'Assisted Machine', 'Back, Biceps', 'Relative strength', 'Use controlled movement throughout.'),
  upper('ub-14', 'Pull-ups', 'Pull-up Bar', 'Back, Biceps', 'Relative strength', 'Avoid swinging and uncontrolled descent.'),
  upper('ub-15', 'Dumbbell Shoulder Press', 'Dumbbells', 'Shoulders, Triceps', 'Overhead strength', 'Avoid excessive lower back arching.'),
  upper('ub-16', 'Landmine Press', 'Landmine', 'Shoulders, Core', 'Functional pushing strength', 'Maintain trunk stability.'),
  upper('ub-17', 'Lateral Raise', 'Dumbbells', 'Shoulders', 'Shoulder strength', 'Raise with control without swinging.'),
  upper('ub-18', 'Reverse Fly', 'Dumbbells', 'Rear Deltoids, Back', 'Shoulder stability', 'Maintain a stable torso.'),
  upper('ub-19', 'Face Pull', 'Cable Machine', 'Rear Deltoids, Upper Back', 'Shoulder control', 'Pull towards the face with controlled movement.'),
  upper('ub-20', 'Biceps Curl', 'Dumbbells', 'Biceps', 'Arm strength', 'Keep elbows stable.'),
  upper('ub-21', 'Hammer Curl', 'Dumbbells', 'Biceps, Forearms', 'Arm and grip strength', 'Maintain a neutral grip.'),
  upper('ub-22', 'Triceps Pushdown', 'Cable Machine', 'Triceps', 'Arm strength', 'Keep upper arms stationary.'),
  upper('ub-23', 'Overhead Triceps Extension', 'Dumbbell', 'Triceps', 'Arm strength', 'Maintain a comfortable shoulder position.'),
  upper('ub-24', 'Farmer Carry', 'Dumbbells', 'Grip, Traps, Core', 'Functional strength', 'Walk upright with controlled steps.'),
  upper('ub-25', 'Suitcase Carry', 'Dumbbell', 'Grip, Core', 'Unilateral stability', 'Avoid leaning towards the loaded side.')
];