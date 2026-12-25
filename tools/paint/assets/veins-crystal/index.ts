// Kristall-Ader der Kristallhöhle. Fels, Gerüst und die dunklen Kristalle gibt es einmal, die Farbe bringt eine Lage Licht je Variante
// (`blau`, `violett`, `gruen` heißen sie im Level; gemalt sind Bernstein, Rubin und Smaragd). Dazu Schein und Funkeln.
import type { Stueck } from '../../core';
import { stueck } from '../things/common';
import { ruhig } from '../veins/kit';
import { kristallader, kristalllicht, markiert } from './crystal';
import { FARBEN } from './gem';
import { funkelstueck, jeFarbe, scheinstueck } from './shine';

const JE_VARIANTE = { blau: FARBEN.bernstein, violett: FARBEN.rubin, gruen: FARBEN.smaragd };

export const stuecke: Stueck[] = [
  stueck('objekte/ader-kristall', { idle: ruhig(kristallader), 'idle+markiert': ruhig(markiert) }),
  jeFarbe('ader-kristall-licht', JE_VARIANTE, kristalllicht), scheinstueck(JE_VARIANTE), funkelstueck,
];
