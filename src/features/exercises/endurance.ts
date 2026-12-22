import { exercise } from './factory';

const enduranceExercise = (
  id: string, name: string, equipment: string, goal: string,
  instructions: string, high = false
) => exercise(id, name, 'Endurance', equipment, 'Full Body', instructions, {
  trainingGoal: goal, measurementTypes: ['duration', 'distance'],
  trainingLoad: high ? 'High' : 'Moderate',
  difficulty: high ? 'Advanced' : 'Beginner'
});

export const endurance = [
  enduranceExercise('en-01', 'Easy Aerobic Run', 'Running Shoes', 'Aerobic base', 'Maintain conversational effort.'),
  enduranceExercise('en-02', 'Continuous Run', 'Running Shoes', 'Aerobic capacity', 'Maintain the prescribed sustainable intensity.'),
  enduranceExercise('en-03', 'Progressive Run', 'Running Shoes', 'Pace control', 'Increase pace gradually within the planned intensity.'),
  enduranceExercise('en-04', 'Tempo Run', 'Running Shoes, Timer', 'Aerobic endurance', 'Maintain a consistent prescribed pace.'),
  enduranceExercise('en-05', 'Fartlek Running', 'Running Shoes', 'Variable pace endurance', 'Alternate planned faster and easier segments.'),
  enduranceExercise('en-06', '15/15 Intervals', 'Cones, Timer', 'Intermittent endurance', 'Alternate 15-second running and recovery periods.', true),
  enduranceExercise('en-07', '30/30 Intervals', 'Cones, Timer', 'Aerobic power', 'Alternate 30-second running and recovery periods.', true),
  enduranceExercise('en-08', '60/60 Intervals', 'Cones, Timer', 'Aerobic capacity', 'Follow the prescribed pace and recovery.', true),
  enduranceExercise('en-09', 'Long Aerobic Intervals', 'Timer', 'Aerobic power', 'Use individually prescribed intensity and recovery.', true),
  enduranceExercise('en-10', 'Shuttle Intervals', 'Cones, Timer', 'Football endurance', 'Alternate running and controlled turns.', true),
  enduranceExercise('en-11', 'Repeated Sprint Training', 'Cones, Timer', 'Repeated sprint ability', 'Follow prescribed sprint distances and recovery periods.', true),
  enduranceExercise('en-12', 'Ball Carry Intervals', 'Football, Cones', 'Football conditioning', 'Alternate ball-carrying efforts and recovery.'),
  enduranceExercise('en-13', 'Small-sided Games', 'Ball, Players', 'Match-specific endurance', 'Use coach-defined game format and workload.', true),
  enduranceExercise('en-14', 'Stationary Cycling', 'Exercise Bike', 'Low-impact conditioning', 'Maintain prescribed cycling intensity.'),
  enduranceExercise('en-15', 'Elliptical Training', 'Elliptical', 'Low-impact endurance', 'Maintain a comfortable controlled rhythm.'),
  enduranceExercise('en-16', 'Rowing Ergometer', 'Rowing Machine', 'Full body endurance', 'Maintain coordinated rowing technique.'),
  enduranceExercise('en-17', 'Jump Rope Steady', 'Jump Rope', 'Coordination and endurance', 'Maintain small controlled jumps.'),
  enduranceExercise('en-18', 'Jump Rope Intervals', 'Jump Rope, Timer', 'Intermittent conditioning', 'Alternate planned work and recovery periods.'),
  enduranceExercise('en-19', 'Brisk Walking', 'Shoes', 'Light aerobic activity', 'Maintain a comfortable walking pace.'),
  enduranceExercise('en-20', 'Football Circuit', 'Ball, Cones', 'Football conditioning', 'Rotate through prescribed technical and running stations.', true)
];