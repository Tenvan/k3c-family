// Ninja der Welt Sengoku: gleiches Skelett und gleiche Größe wie der Krieger, Katana quer über dem Rücken.
import { mix3, type Ebenen } from '../../core';
import { Glut } from '../foes/glow';
import { HAUT, HAUT_D } from '../folk/cloth';
import type { Lagenblatt } from '../folk/figure';
import { hand } from '../folk/limbs';
import { G, griff, strecke, type Gerippe } from '../folk/pose';
import { stielkreuz } from '../folk/workTools';
import { jacke, kopf, wadenbein, wickelarm } from './ninjaBody';
import { griffstueck, katana, rueckenkreuz, scheide, tragriemen } from './ninjaGear';
import { KERN, MOND } from './ninjaTones';

export interface Art { /** Schwert in der Hand statt auf dem Rücken. */ blank?: boolean; /** Ferne Hand greift mit an den Griff. */ beide?: boolean; hand?: 'faust' | 'offen'; fern?: 'faust' | 'offen' | 'keine'; auge?: number; glimmen?: number }

export const zeichner = (o: Art) => (b: Lagenblatt, g: Gerippe): void => {
  const h = g.h, K = stielkreuz(g.nahArm.hand, h.wz), fern = o.beide ? griff(g.fernArm.schulter, K(0, 74)) : g.fernArm;
  wadenbein(b, g.fernBein, 0.55, 12, true);
  if (!o.beide) wickelarm(b, fern, 0.62, 3, o.fern ?? 'faust', true);
  scheide(b, g);
  wadenbein(b, g.nahBein, 1, 16, false);
  if (o.beide) wickelarm(b, fern, 0.62, 3, 'keine', true);
  jacke(b, g);
  tragriemen(b, g);
  kopf(b, g);
  if (o.blank) katana(b, g.nahArm.hand, h.wz);
  else griffstueck(b, g);
  if (o.beide) hand(b, fern.hand, strecke(fern.ellbogen, fern.hand), 0.85, 'faust', mix3(HAUT, HAUT_D, 0.5));
  wickelarm(b, g.nahArm, 1, 4, o.hand ?? 'faust', false);
};

/** Augen und Knauf im Glutbild: hell genug für die Nacht, klein genug fürs Versteck. */
export function glimmen(e: Ebenen, faktor: number, g: Gerippe, o: Art): Ebenen {
  if (o.auge === 0) return e; // Treffer und Sturz kommen ohne Glut aus
  const l = new Glut(e, faktor), k = o.auge ?? 1, K = g.kopf, A = rueckenkreuz(g);
  // Das Weiße leuchtet, die Pupille bleibt dunkel
  for (const [x, y, w, q] of [[486, 141, 6, 1], [515, 141, 3, 0.8]]) l.zug(G([[x - w, y + 1, 2.5], [x, y - 1, 4.5], [x + w, y - 1, 2.5]], K), () => [KERN, 0.8 * k * q]);
  l.schein(K(502, 141), 70, MOND, 0.34 * k, 2.4);
  if (!o.blank && (o.glimmen ?? 1) > 0) { const q = o.glimmen ?? 1, p = A(14, -148); l.schein(p, 44, MOND, 0.3 * q, 2.8).schein(p, 10, KERN, 0.75 * q, 1.2); }
  return e;
}
