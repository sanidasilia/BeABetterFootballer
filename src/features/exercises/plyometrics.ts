import { exercise } from './factory';

const power = (
  id: string, name: string, equipment: string, goal: string,
  instructions: string, advanced = false
) => exercise(id, name, 'Power', equipment, 'Lower Body', instructions, {
  subcategory: 'Plyometrics', trainingGoal: goal,
  movementPattern: 'Jump', measurementTypes: ['reps', 'height', 'distance'],
  difficulty: advanced ? 'Advanced' : 'Intermediate',
  trainingLoad: advanced ? 'High' : 'Moderate',
  prerequisites: ['Pain-free movement', 'Controlled landing technique']
});

export const plyometrics = [
  power('pl-01', 'Snap Down', 'Bodyweight', 'Landing mechanics', 'Lower rapidly into a controlled athletic stance.'),
  power('pl-02', 'Drop Landing', 'Low Box', 'Landing control', 'Step down and stabilize the landing.'),
  power('pl-03', 'Pogo Jumps', 'Bodyweight', 'Ankle reactivity', 'Use small controlled rebounds.'),
  power('pl-04', 'Single-leg Pogo Jumps', 'Bodyweight', 'Unilateral reactivity', 'Maintain balance and controlled contacts.', true),
  power('pl-05', 'Forward Pogo Jumps', 'Bodyweight', 'Horizontal reactivity', 'Travel forwards with small rebounds.'),
  power('pl-06', 'Lateral Pogo Jumps', 'Bodyweight', 'Lateral reactivity', 'Maintain controlled side-to-side contacts.'),
  power('pl-07', 'Squat Jump', 'Bodyweight', 'Vertical power', 'Jump vertically and stabilize the landing.'),
  power('pl-08', 'Countermovement Jump', 'Bodyweight', 'Vertical explosiveness', 'Use a quick countermovement before jumping.'),
  power('pl-09', 'Box Jump', 'Box', 'Vertical power', 'Use a suitable box height and step down safely.'),
  power('pl-10', 'Seated Box Jump', 'Box, Bench', 'Starting power', 'Jump from a stable seated position.', true),
  power('pl-11', 'Standing Broad Jump', 'Bodyweight', 'Horizontal power', 'Jump forwards and stabilize on landing.'),
  power('pl-12', 'Repeated Broad Jumps', 'Bodyweight', 'Repeated power', 'Maintain landing control between jumps.', true),
  power('pl-13', 'Skater Bounds', 'Bodyweight', 'Lateral power', 'Bound sideways into a balanced landing.'),
  power('pl-14', 'Single-leg Forward Hop', 'Bodyweight', 'Unilateral power', 'Hop forwards and stabilize.'),
  power('pl-15', 'Single-leg Lateral Hop', 'Bodyweight', 'Lateral stability', 'Control the landing before repeating.'),
  power('pl-16', 'Single-leg Triple Hop', 'Bodyweight', 'Repeated unilateral power', 'Maintain alignment across consecutive hops.', true),
  power('pl-17', 'Alternating Bounds', 'Bodyweight', 'Horizontal power', 'Alternate controlled ground contacts.', true),
  power('pl-18', 'Split Squat Jump', 'Bodyweight', 'Unilateral explosiveness', 'Maintain controlled split-stance landings.', true),
  power('pl-19', 'Alternating Lunge Jump', 'Bodyweight', 'Reactive power', 'Switch legs while maintaining landing control.', true),
  power('pl-20', 'Low Hurdle Jump', 'Low Hurdle', 'Vertical power', 'Clear the hurdle and stabilize.'),
  power('pl-21', 'Repeated Hurdle Hops', 'Low Hurdles', 'Reactive strength', 'Maintain consistent controlled contacts.', true),
  power('pl-22', 'Lateral Hurdle Hops', 'Low Hurdle', 'Lateral reactivity', 'Clear the hurdle sideways with control.', true),
  power('pl-23', 'Drop Jump', 'Low Box', 'Reactive strength', 'Step off and rebound only with sound landing mechanics.', true),
  power('pl-24', 'Tuck Jump', 'Bodyweight', 'Vertical power', 'Land under control after each jump.', true),
  power('pl-25', 'Line Hops Forward', 'Floor Line', 'Ankle coordination', 'Hop across a line with controlled contacts.'),
  power('pl-26', 'Line Hops Lateral', 'Floor Line', 'Lateral coordination', 'Use short controlled lateral hops.'),
  power('pl-27', 'Jump and Stick', 'Bodyweight', 'Power and stability', 'Hold a stable landing after jumping.'),
  power('pl-28', 'Quarter-turn Jump', 'Bodyweight', 'Rotational control', 'Rotate in the air and stabilize.'),
  power('pl-29', 'Single-leg Drop Landing', 'Low Box', 'Unilateral landing control', 'Stabilize on one leg after stepping down.', true),
  power('pl-30', 'Broad Jump to Acceleration', 'Cones', 'Football-specific power', 'Transition from a controlled landing into acceleration.', true)
];