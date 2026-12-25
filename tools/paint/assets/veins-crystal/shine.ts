// Leben der Kristall-Ader in kleinen Blättern, die das Spiel addiert: der Schein auf Boden und Luft je Farbe und ein Stern, der an den
// Merkpunkten `funkeln-1` … aufblitzt. Der Schein hat denselben Fußpunkt wie die Ader, der Stern seine Mitte.
import { Bild, fbm, glatt, klemme, MASSSTAB, type Ebenen, type RGB, type Stueck } from '../../core';
import { Glut, puls } from '../things/glow';
import type { Adernstein } from './gem';

const WEISS: RGB = [1, 0.97, 0.88];
const leer = (breit: number, hoch: number, tief: number, f = 1): Ebenen => ({ farbe: new Bild(Math.ceil(breit * f), Math.ceil((hoch + tief) * f)), fx: (breit / 2) * f, fy: hoch * f });

/** Licht auf Schwarz als Farbblatt zum Addieren: eine Lage statt leerer Farbe samt Glut. Was unter der Schwelle liegt, sieht niemand. */
export function alsLicht(e: Ebenen, licht: Bild): Ebenen {
  const farbe = new Bild(licht.w, licht.h);
  for (let i = 0; i < licht.d.length; i += 4) {
    const a = klemme(Math.max(licht.d[i], licht.d[i + 1], licht.d[i + 2]));
    if (a < 0.016) continue;
    for (let c = 0; c < 3; c++) farbe.d[i + c] = klemme(licht.d[i + c]);
    farbe.d[i + 3] = a;
  }
  return { farbe, fx: e.fx, fy: e.fy };
}

/** Ein Blitz auf einer Kante: wächst schnell, dreht sich ein wenig und verlischt; danach bleibt es dunkel. */
function stern(i: number, n: number): Ebenen {
  const e = leer(48, 24, 24), g = new Glut(e), t = i / n, k = puls(t, 0.32, 0.17);
  g.stern(0, 0, 5 + 11 * k, 1.05 * k, WEISS, (t - 0.32) * 0.5).schein(0, 0, 9, WEISS, 0.5 * k, 1.6);
  e.glut = g.bild;
  return e;
}

/** Lache aus Licht vor der Kluft und ein weicher Fächer nach oben, mit Wolken statt glattem Verlauf. */
function schein(q: Adernstein): Ebenen {
  const f = 0.25, e = leer(620, 330, 40, f), b = new Bild(e.farbe.w, e.farbe.h);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const X = (x + 0.5 - e.fx) / f, Y = (y + 0.5 - e.fy) / f, wolke = 0.62 + 0.76 * fbm(X / 60 + 9, Y / 34 + 5, 3, 7);
    const boden = 0.5 * klemme(1 - Math.hypot(X / 290, (Y - 10) / 30)) ** 1.25, w = Math.atan2(X, -(Y - 30)), strahl = 0.55 + 0.9 * fbm(w * 6 + 20, 3, 3, 12);
    const luft = 0.15 * klemme(1 - Math.hypot(X / 290, (Y + 90) / 235)) ** 1.6 * strahl * glatt(20, -20, Y), i = (y * b.w + x) * 4;
    for (let c = 0; c < 3; c++) b.d[i + c] = (boden + luft) * wolke * q.licht[c];
  }
  return alsLicht(e, b);
}

export const funkelstueck: Stueck = { id: 'objekte/ader-kristall-funkeln', bewegungen: { idle: { frames: 10, fps: 7, male: stern } } };
/** Je Farbe eine Bewegung, benannt wie die Variante der Ader. */
export const jeFarbe = (id: string, steine: Record<string, Adernstein>, male: (q: Adernstein) => Ebenen, masstab = MASSSTAB): Stueck =>
  ({ id: `objekte/${id}`, masstab, bewegungen: Object.fromEntries(Object.entries(steine).map(([name, q]) => [name, { frames: 1, fps: 1, male: () => male(q) }])) });
export const scheinstueck = (steine: Record<string, Adernstein>): Stueck => jeFarbe('ader-kristall-schein', steine, schein, MASSSTAB / 4);
