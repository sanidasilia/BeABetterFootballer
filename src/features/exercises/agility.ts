import { exercise } from './factory';

const agilityExercise = (id: string, name: string, equipment: string, instructions: string) =>
  exercise(id, name, 'Agility', equipment, 'Lower Body', instructions, {
    trainingGoal: 'Agility and directional control', location: 'Pitch',
    movementPattern: 'Change of Direction', measurementTypes: ['duration', 'reps'],
    difficulty: 'Intermediate'
  });

export const agility = [
  agilityExercise('ag-01', 'Ladder Single Step', 'Agility Ladder', 'Place one foot in each square.'),
  agilityExercise('ag-02', 'Ladder Double Step', 'Agility Ladder', 'Place both feet inside each square.'),
  agilityExercise('ag-03', 'Lateral Ladder Steps', 'Agility Ladder', 'Move sideways through the ladder.'),
  agilityExercise('ag-04', 'Ickey Shuffle', 'Agility Ladder', 'Maintain coordinated in-and-out footwork.'),
  agilityExercise('ag-05', 'In-Out Ladder Drill', 'Agility Ladder', 'Alternate inside and outside foot placement.'),
  agilityExercise('ag-06', 'Lateral Shuffle', 'Cones', 'Maintain an athletic stance.'),
  agilityExercise('ag-07', 'Crossover Steps', 'Cones', 'Coordinate crossover foot placement.'),
  agilityExercise('ag-08', 'Backpedal to Sprint', 'Cones', 'Transition from backward movement into acceleration.'),
  agilityExercise('ag-09', '45 Degree Cut', 'Cones', 'Decelerate and change direction with control.'),
  agilityExercise('ag-10', '90 Degree Cut', 'Cones', 'Control the braking step before turning.'),
  agilityExercise('ag-11', '180 Degree Turn', 'Cones', 'Lower the centre of mass before reversing direction.'),
  agilityExercise('ag-12', 'T-Drill', 'Cones', 'Combine forward, lateral and backward movement.'),
  agilityExercise('ag-13', '5-10-5 Shuttle', 'Cones', 'Perform controlled changes of direction.'),
  agilityExercise('ag-14', '505 Direction Drill', 'Cones', 'Approach and execute a controlled half-turn.'),
  agilityExercise('ag-15', 'Zigzag Cone Run', 'Cones', 'Maintain controlled foot placement around cones.'),
  agilityExercise('ag-16', 'Figure Eight Run', 'Cones', 'Follow a figure-eight running path.'),
  agilityExercise('ag-17', 'Mirror Drill', 'Partner', 'React to a partner’s movements.'),
  agilityExercise('ag-18', 'Reactive Cone Drill', 'Cones, Partner', 'Change direction in response to a cue.'),
  agilityExercise('ag-19', 'Sprint to Stop', 'Cones', 'Decelerate into a balanced stationary stance.'),
  agilityExercise('ag-20', 'Lateral Shuffle to Sprint', 'Cones', 'Transition smoothly from lateral movement to forward acceleration.')
];