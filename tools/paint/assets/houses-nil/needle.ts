// Kleiner Obelisk auf der Mauer: der Aufsatz, den der dritte Ausbauschritt der Burg in Ägypten links und rechts setzt.
import { stimme } from '../shared/build/materials';
import type { Bau } from '../shared/build/sheet';
import { AUFSATZ, schattenwurf } from '../stronghold/upgrade';
import { schrift } from './columns';
import { boeschung, hohlkehle } from './parts';
import { STUFEN_NIL } from './stuffs';

/** Nadel mit Schriftband und vergoldeter Spitze auf einem Sockel; heller Sandstein, der zu Lehm, Ziegel und Kalkstein steht. */
export function nadel(b: Bau, q: 1 | -1): void {
  const s = STUFEN_NIL[5], x = q * AUFSATZ, fuss = -158, y = -262, w = 7.5, u = 11;
  schattenwurf(b, x - 3, fuss + 16, 28, 30);
  boeschung(b, { x0: x - 19, x1: x + 19, oben: fuss - 14, unten: fuss + 12, stoff: s, seed: 340 + q, anlauf: 4 });
  hohlkehle(b, { x0: x - 19, x1: x + 19, y: fuss - 14, h: 8, stoff: s });
  b.form([[x - u, fuss - 22], [x - w, y], [x + w, y], [x + u, fuss - 22]], { f: stimme(s.mauer, 0.1), rund: 3, ao: 0.5, aoR: 5 }).neige(-0.1, 0);
  b.form([[x + u, fuss - 22], [x + w, y], [x + w + 4, y - 1], [x + u + 4, fuss - 22]], { f: stimme(s.mauer, -0.75), rund: 1.5, ao: 0.2, aoR: 2 }).neige(0.7, 0);
  schrift(b, x, y + 13, 5, 3.8, 5 + q);
  b.form([[x + w, y], [x, y - 17], [x + w + 4, y - 1]], { f: stimme(s.zier, -0.5), rund: 1, glanz: s.zierGlanz }).neige(0.6, -0.2);
  b.form([[x - w - 1, y], [x, y - 17], [x + w, y]], { f: stimme(s.zier, 0.45), rund: 1.6, glanz: s.zierGlanz, ao: 0.3, aoR: 2 }).neige(-0.2, -0.4);
}
