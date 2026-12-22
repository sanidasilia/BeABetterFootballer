import { exercise } from './factory';

const lower = (
  id: string, name: string, equipment: string,
  muscles: string, instructions: string
) => exercise(id, name, 'Strength', equipment, muscles, instructions, {
  subcategory: 'Lower Body', trainingGoal: 'Lower body strength',
  measurementTypes: ['weight', 'reps'], location: 'Gym'
});

export const lowerBody = [
  lower('lb-01', 'Goblet Squat', 'Dumbbell', 'Quads, Glutes', 'Keep feet grounded and lower with control.'),
  lower('lb-02', 'Barbell Back Squat', 'Barbell', 'Quads, Glutes', 'Maintain stable feet and use suitable safety supports.'),
  lower('lb-03', 'Front Squat', 'Barbell', 'Quads, Core', 'Maintain an upright torso.'),
  lower('lb-04', 'Box Squat', 'Box, Barbell', 'Quads, Glutes', 'Lower towards the box without collapsing.'),
  lower('lb-05', 'Bodyweight Squat', 'Bodyweight', 'Quads, Glutes', 'Maintain controlled knee alignment.'),
  lower('lb-06', 'Bulgarian Split Squat', 'Dumbbells, Bench', 'Quads, Glutes', 'Maintain balance throughout the movement.'),
  lower('lb-07', 'Split Squat', 'Dumbbells', 'Quads, Glutes', 'Lower vertically with control.'),
  lower('lb-08', 'Forward Lunge', 'Dumbbells', 'Quads, Glutes', 'Step forward and maintain balance.'),
  lower('lb-09', 'Reverse Lunge', 'Dumbbells', 'Quads, Glutes', 'Step backwards with control.'),
  lower('lb-10', 'Walking Lunge', 'Dumbbells', 'Quads, Glutes', 'Maintain stable foot placement.'),
  lower('lb-11', 'Lateral Lunge', 'Dumbbells', 'Adductors, Glutes', 'Shift your hips towards the working leg.'),
  lower('lb-12', 'Step-ups', 'Box, Dumbbells', 'Quads, Glutes', 'Drive through the working foot.'),
  lower('lb-13', 'Lateral Step-ups', 'Box', 'Glutes, Quads', 'Maintain pelvic stability.'),
  lower('lb-14', 'Romanian Deadlift', 'Barbell', 'Hamstrings, Glutes', 'Hinge at the hips with a neutral spine.'),
  lower('lb-15', 'Dumbbell Romanian Deadlift', 'Dumbbells', 'Hamstrings, Glutes', 'Keep the weights close to the body.'),
  lower('lb-16', 'Single-leg Romanian Deadlift', 'Dumbbell', 'Hamstrings, Glutes', 'Maintain balance and hip alignment.'),
  lower('lb-17', 'Trap Bar Deadlift', 'Trap Bar', 'Quads, Glutes, Back', 'Maintain controlled posture and lifting technique.'),
  lower('lb-18', 'Hip Thrust', 'Barbell, Bench', 'Glutes', 'Extend through the hips without overextending the back.'),
  lower('lb-19', 'Single-leg Hip Thrust', 'Bench', 'Glutes', 'Keep the pelvis level.'),
  lower('lb-20', 'Glute Bridge', 'Mat', 'Glutes', 'Lift the hips while maintaining trunk control.'),
  lower('lb-21', 'Single-leg Glute Bridge', 'Mat', 'Glutes, Hamstrings', 'Avoid pelvic rotation.'),
  lower('lb-22', 'Leg Press', 'Machine', 'Quads, Glutes', 'Maintain comfortable knee and hip alignment.'),
  lower('lb-23', 'Leg Extension', 'Machine', 'Quads', 'Extend the knees without jerking.'),
  lower('lb-24', 'Seated Leg Curl', 'Machine', 'Hamstrings', 'Control both phases of the movement.'),
  lower('lb-25', 'Lying Leg Curl', 'Machine', 'Hamstrings', 'Avoid lifting the hips.'),
  lower('lb-26', 'Standing Calf Raise', 'Machine', 'Calves', 'Use controlled ankle movement.'),
  lower('lb-27', 'Seated Calf Raise', 'Machine', 'Soleus', 'Lower and raise the heels smoothly.'),
  lower('lb-28', 'Single-leg Calf Raise', 'Bodyweight', 'Calves', 'Maintain balance with light support.'),
  lower('lb-29', 'Tibialis Raise', 'Wall', 'Tibialis Anterior', 'Lift the toes with heels grounded.'),
  lower('lb-30', 'Hip Abduction', 'Machine', 'Gluteus Medius', 'Avoid swinging or leaning.')
];