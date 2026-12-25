// Fluss der Kristallhöhle (L503): glasklares Wasser. Darunter liegt der Grund aus Felsplatten mit leuchtenden Kristallnestern, über den zwei
// Lichtnetze gegeneinander ziehen. Ufer und Drusen sind die der Halle; Farben und Durchsicht: `river` in `data/painted/crystal.json`.
import { MASSSTAB, type Stueck } from '../../core';
import { HALB } from '../crystal/common';
import { stuecke as fluss } from '../river/common';
import { bett, KLEIN } from './bed';
import { NETZE, netz } from './caustics';

const { ruhend } = fluss('kristall'), halb = { ring: true, masstab: HALB };

export const stuecke: Stueck[] = [ruhend('grund', bett, { ring: true, masstab: MASSSTAB * KLEIN }), ...NETZE.map((q, i) => ruhend(`lichtnetz-${i + 1}`, () => netz(q), halb))];
