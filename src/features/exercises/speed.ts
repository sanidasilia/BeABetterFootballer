import { exercise } from './factory';

const sprint = (
  id: string, name: string, equipment: string,
  goal: string, instructions: string, advanced = false
) => exercise(id, name, 'Speed', equipment, 'Lower Body', instructions, {
  trainingGoal: goal, location: 'Pitch',
  movementPattern: 'Sprint',
  measurementTypes: ['duration', 'distance', 'speed'],
  difficulty: advanced ? 'Advanced' : 'Intermediate',
  trainingLoad: advanced ? 'High' : 'Moderate',
  prerequisites: ['Appropriate warm-up', 'Pain-free running']
});

export const speed = [
  sprint('sp-01', 'Wall March', 'Wall', 'Acceleration mechanics', 'Maintain body alignment while alternating knee drives.'),
  sprint('sp-02', 'Wall Single Switch', 'Wall', 'Leg switching mechanics', 'Switch legs while maintaining posture.'),
  sprint('sp-03', 'Wall Triple Switch', 'Wall', 'Rapid leg switching', 'Perform controlled consecutive leg switches.'),
  sprint('sp-04', 'A-March', 'Cones', 'Running coordination', 'March with coordinated opposite arm and knee drive.'),
  sprint('sp-05', 'A-Skip', 'Cones', 'Running rhythm', 'Maintain rhythmic skipping and active foot placement.'),
  sprint('sp-06', 'A-Run', 'Cones', 'Sprint coordination', 'Use coordinated arms and controlled knee drive.'),
  sprint('sp-07', 'B-Skip', 'Cones', 'Running mechanics', 'Coordinate leg extension and controlled foot return.'),
  sprint('sp-08', 'Ankling Drill', 'Cones', 'Ankle mechanics', 'Use short rhythmic steps.'),
  sprint('sp-09', 'Dribble Run', 'Cones', 'Foot recovery mechanics', 'Cycle the feet underneath the body.'),
  sprint('sp-10', 'Fast Arm Action', 'None', 'Arm coordination', 'Move the arms rhythmically with relaxed shoulders.'),
  sprint('sp-11', 'Falling Start', 'Cones', 'Initial acceleration', 'Lean forwards and transition into controlled acceleration.'),
  sprint('sp-12', 'Two-point Start', 'Cones', 'Starting speed', 'Accelerate from a stable staggered stance.'),
  sprint('sp-13', 'Three-point Start', 'Cones', 'Starting power', 'Transition smoothly from the starting stance.'),
  sprint('sp-14', 'Lateral Sprint Start', 'Cones', 'Football acceleration', 'Turn from a lateral stance and accelerate.'),
  sprint('sp-15', 'Reaction Sprint', 'Cones, Partner', 'Reaction speed', 'Accelerate in response to an external cue.'),
  sprint('sp-16', '5m Acceleration', 'Cones', 'First-step speed', 'Focus on the initial acceleration steps.'),
  sprint('sp-17', '10m Acceleration', 'Cones', 'Short acceleration', 'Maintain controlled forward projection.'),
  sprint('sp-18', '20m Sprint', 'Cones', 'Acceleration', 'Build speed progressively.'),
  sprint('sp-19', '30m Sprint', 'Cones', 'Sprint performance', 'Maintain relaxed running mechanics.', true),
  sprint('sp-20', 'Flying 10m Sprint', 'Cones', 'Maximum velocity', 'Build speed before entering the timed section.', true),
  sprint('sp-21', 'Flying 20m Sprint', 'Cones', 'Maximum velocity', 'Use a controlled acceleration zone.', true),
  sprint('sp-22', 'Resisted Sled Sprint', 'Sled', 'Horizontal force', 'Use resistance that preserves running technique.', true),
  sprint('sp-23', 'Hill Sprint', 'Suitable Hill', 'Acceleration strength', 'Accelerate on a safe surface with suitable gradient.', true),
  sprint('sp-24', 'Curved Sprint', 'Cones', 'Football-specific speed', 'Run along a controlled curved path.', true),
  sprint('sp-25', 'Sprint Ins and Outs', 'Cones', 'Speed control', 'Alternate faster running and relaxed transitions.', true)
];