// Platz des Schmelz-Titanen: der Ofen als Untier, der gekippte Riesentiegel, Amboss, Schrottberg und Glutflug.
import { hex, type Stueck } from '../../core';
import { feuerfilm } from '../bossground/film';
import { schwarmfilm } from '../bossground/motes';
import { still, stueck } from '../things/common';
import { bestie, ofen } from './beast';
import { gussfilm, tiegelkran } from './ladle';
import { amboss, pfeiler, schrott, vorn } from './works';

export const stuecke: Stueck[] = [
  stueck('bossplatz/ironhold-ofen', { idle: still(ofen) }),
  ...bestie,
  stueck('bossplatz/ironhold-tiegel', { idle: still(tiegelkran) }),
  gussfilm,
  stueck('bossplatz/ironhold-pfeiler', { idle: still(pfeiler) }),
  feuerfilm('bossplatz/ironhold-schalenfeuer', { breit: 4, hoch: 4, flammen: [{ x: 0, h: 2.1, b: 0.75, zungen: 6, seed: 3 }, { x: -0.6, h: 1.2, b: 0.4, zungen: 4, seed: 4 }, { x: 0.6, h: 1.3, b: 0.4, zungen: 4, seed: 5 }], funken: { h: 2.4, b: 0.9, n: 9 } }),
  stueck('bossplatz/ironhold-amboss', { idle: still(amboss) }),
  stueck('bossplatz/ironhold-schrott', { idle: still(schrott) }),
  schwarmfilm('bossplatz/ironhold-funken', { breit: 11, hoch: 8, n: 42, seed: 27, kern: hex('#fff0b0'), hof: hex('#ff6a1c'), r: 0.036, steigen: 2.2, treiben: 0.9 }),
  stueck('bossplatz/ironhold-vorn', { idle: still(vorn) }),
];
