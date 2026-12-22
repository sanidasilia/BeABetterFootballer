import { exercise } from './factory';

const prevention = (
  id: string, name: string, equipment: string, muscles: string, instructions: string
) => exercise(id, name, 'Injury Prevention', equipment, muscles, instructions, {
  trainingGoal: 'Neuromuscular control and tissue capacity',
  measurementTypes: ['reps', 'duration'],
  difficulty: 'Intermediate'
});

export const injuryPrevention = [
  prevention('ip-01', 'Nordic Hamstring Curl', 'Partner, Mat', 'Hamstrings', 'Use assistance and control the lowering phase.'),
  prevention('ip-02', 'Assisted Nordic Curl', 'Resistance Band, Mat', 'Hamstrings', 'Use assistance to maintain a controllable range.'),
  prevention('ip-03', 'Hamstring Slider Curl', 'Sliders, Mat', 'Hamstrings', 'Extend and bend the knees with hip control.'),
  prevention('ip-04', 'Short-lever Copenhagen Plank', 'Bench', 'Adductors', 'Support the upper knee and maintain pelvic alignment.'),
  prevention('ip-05', 'Long-lever Copenhagen Plank', 'Bench', 'Adductors', 'Support the upper ankle while maintaining control.'),
  prevention('ip-06', 'Single-leg Balance', 'Bodyweight', 'Ankle, Hip', 'Maintain stable single-leg support.'),
  prevention('ip-07', 'Single-leg Reach', 'Bodyweight', 'Hip, Ankle', 'Reach within a controlled range.'),
  prevention('ip-08', 'Banded Lateral Walk', 'Resistance Band', 'Glutes', 'Maintain stable knee and hip alignment.'),
  prevention('ip-09', 'Monster Walk', 'Resistance Band', 'Glutes', 'Maintain steady controlled steps.'),
  prevention('ip-10', 'Clamshell', 'Mat, Resistance Band', 'Gluteus Medius', 'Open the upper knee without pelvic rotation.'),
  prevention('ip-11', 'Ankle Eversion', 'Resistance Band', 'Ankle Stabilizers', 'Move the foot against light controlled resistance.'),
  prevention('ip-12', 'Ankle Inversion', 'Resistance Band', 'Ankle Stabilizers', 'Use controlled inward ankle movement.'),
  prevention('ip-13', 'Eccentric Calf Raise', 'Step', 'Calves', 'Lower the heel slowly within a comfortable range.'),
  prevention('ip-14', 'Single-leg Squat to Box', 'Box', 'Quads, Glutes', 'Control knee alignment during descent.'),
  prevention('ip-15', 'Shoulder External Rotation', 'Resistance Band', 'Rotator Cuff', 'Keep the upper arm stable while rotating.')
];