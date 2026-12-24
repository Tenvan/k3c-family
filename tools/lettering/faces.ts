// Die Schriften des Spiels.

import type { FaceSpec } from './font';
import { TITLE } from './glyphs/title';

/** Text, Menüs und HUD. */
export const TEXT_FACE: FaceSpec = {
  family: 'K3C Feder',
  nib: { width: 100, thick: 27, angle: 30 },
  weight: 400,
  space: { low: 160, tall: 186 },
};

/** Titel und große Überschriften: kräftigere Feder, Versalien mit Zierschwüngen. */
export const TITLE_FACE: FaceSpec = {
  family: 'K3C Feder Titel',
  nib: { width: 114, thick: 27, angle: 30 },
  weight: 600,
  space: { low: 152, tall: 190 },
  extra: TITLE,
};
