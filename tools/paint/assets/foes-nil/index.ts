// Gegner vom Nil: acht Gestalten, die in der Welt nil die bekannten Gegner ersetzen.
import type { Stueck } from '../../core';
import { krokodilschuetze } from './crocodile';
import { schakalkrieger } from './jackal';
import { koenigsskorpion } from './kingScorpion';
import { grabraeuber } from './robber';
import { skarabaeen } from './scarabs';
import { seelenvogel } from './soulBird';
import { steinwaechter } from './stoneGuard';
import { grabwaechter } from './warden';

export const stuecke: Stueck[] = [grabraeuber, schakalkrieger, krokodilschuetze, koenigsskorpion, grabwaechter, seelenvogel, steinwaechter, skarabaeen];
