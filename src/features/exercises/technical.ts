import { exercise } from './factory';

const technicalExercise = (
  id: string, name: string, equipment: string, goal: string, instructions: string
) => exercise(id, name, 'Technical', equipment, 'Football Skills', instructions, {
  trainingGoal: goal, location: 'Pitch',
  movementPattern: 'Ball Control', measurementTypes: ['reps', 'accuracy', 'duration']
});

export const technical = [
  technicalExercise('te-01', 'Wall Passing', 'Ball, Wall', 'Passing', 'Pass and control the returning ball.'),
  technicalExercise('te-02', 'One-touch Wall Passing', 'Ball, Wall', 'Quick passing', 'Return the ball with one controlled touch.'),
  technicalExercise('te-03', 'Two-touch Passing', 'Ball, Wall', 'First touch', 'Control with the first touch and pass with the second.'),
  technicalExercise('te-04', 'Weak Foot Passing', 'Ball, Wall', 'Weak foot', 'Practice controlled weaker-foot passes.'),
  technicalExercise('te-05', 'Target Passing', 'Ball, Cones', 'Passing accuracy', 'Aim passes through marked targets.'),
  technicalExercise('te-06', 'Long Passing', 'Ball, Field', 'Passing range', 'Practice accurate longer passes.'),
  technicalExercise('te-07', 'Through Ball Practice', 'Ball, Cones', 'Creative passing', 'Pass through narrow target channels.'),
  technicalExercise('te-08', 'First Touch Across Body', 'Ball, Wall', 'Receiving orientation', 'Direct the first touch across the body.'),
  technicalExercise('te-09', 'Receive and Turn', 'Ball, Wall', 'Midfield receiving', 'Receive and turn towards a marked space.'),
  technicalExercise('te-10', 'Half-turn Receiving', 'Ball, Partner', 'Between-lines receiving', 'Adopt a half-open body position before receiving.'),
  technicalExercise('te-11', 'Scanning Before Receiving', 'Ball, Partner', 'Awareness', 'Check the surroundings before receiving.'),
  technicalExercise('te-12', 'Cone Dribbling', 'Ball, Cones', 'Ball control', 'Maintain controlled touches between cones.'),
  technicalExercise('te-13', 'Slalom Dribbling', 'Ball, Cones', 'Close control', 'Alternate direction through the cones.'),
  technicalExercise('te-14', 'Inside Outside Touches', 'Ball', 'Ball mastery', 'Alternate inside and outside foot touches.'),
  technicalExercise('te-15', 'Sole Rolls', 'Ball', 'Ball mastery', 'Roll the ball across the body with the sole.'),
  technicalExercise('te-16', 'V-Pulls', 'Ball', 'Changing direction', 'Pull and redirect the ball in a V pattern.'),
  technicalExercise('te-17', 'Cruyff Turn', 'Ball, Cone', 'Turning', 'Practice the turn around a marker.'),
  technicalExercise('te-18', 'La Croqueta', 'Ball, Cones', 'Tight-space dribbling', 'Transfer the ball between the inside surfaces of the feet.'),
  technicalExercise('te-19', 'Stepovers', 'Ball, Cones', 'Deception', 'Combine a controlled feint with a change of direction.'),
  technicalExercise('te-20', 'Dribble and Accelerate', 'Ball, Cones', 'Explosive ball carrying', 'Accelerate after a controlled directional touch.'),
  technicalExercise('te-21', 'Target Shooting', 'Ball, Goal', 'Shooting accuracy', 'Aim towards selected areas of the goal.'),
  technicalExercise('te-22', 'Weak Foot Shooting', 'Ball, Goal', 'Weak foot finishing', 'Practice controlled weaker-foot strikes.'),
  technicalExercise('te-23', 'Receive and Shoot', 'Ball, Goal, Partner', 'Quick finishing', 'Use the first touch to prepare the shot.'),
  technicalExercise('te-24', 'Ball Shielding', 'Ball, Partner', 'Physical duels', 'Use legal body positioning to protect the ball.'),
  technicalExercise('te-25', 'Juggling', 'Football', 'Ball coordination', 'Maintain controlled consecutive touches.')
];