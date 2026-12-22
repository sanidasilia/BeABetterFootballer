import { upperBody } from './upperBody';
import { lowerBody } from './lowerBody';
import { plyometrics } from './plyometrics';
import { speed } from './speed';
import { endurance } from './endurance';
import { agility } from './agility';
import { core } from './core';
import { mobility } from './mobility';
import { technical } from './technical';
import { injuryPrevention } from './injuryPrevention';
import { recovery } from './recovery';

export const exerciseData = [
  ...upperBody, ...lowerBody, ...plyometrics, ...speed,
  ...endurance, ...agility, ...core, ...mobility,
  ...technical, ...injuryPrevention, ...recovery
];