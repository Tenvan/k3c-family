// Backt ein Formenblatt zu Spielbildern: Farbe und Normalen mit denselben Pinselstrichen, Licht rechnet das Spiel im Shader.
import type { Blatt } from './body';
import { uebermale, type Uebermal } from './brush';
import { mix } from './color';
import { Bild, skaliere } from './image';

/**
 * Ein Einzelbild fürs Spiel. `normal`: Rot und Grün = Normale x und y (0,5 = flach), Blau = Lichtanteil × (1 + Glanz) / 2,
 * gleiche Deckkraft wie `farbe`. `glut`: leuchtet von selbst und wird addiert (Augen, Fenster, Runen). (fx, fy) = Fußpunkt.
 */
export interface Ebenen { farbe: Bild; normal?: Bild; glut?: Bild; fx: number; fy: number }

/** Zwei Lagen Striche wie im Vorbild, danach ein Teil zurück zur Vorlage, damit die Form nicht verschmiert. */
function bemale(z: Bild, st: number, winkel: Uebermal['winkel'], mitTon: boolean): Bild {
  const gleich = { winkel, sperre: true, var: mitTon ? 0.12 : 0, kr: 0.4 };
  let m = uebermale(z, { ...gleich, abstand: st * 1.5, l: st * 2.9, b: st * 0.85, dreh: 0.4, seed: 3, deck: 0.68, ton: mitTon ? 0.12 : 0 });
  m = uebermale(m, { ...gleich, abstand: st * 1.4, l: st * 1.7, b: st * 0.42, dreh: 0.5, seed: 4, deck: 0.55, ton: mitTon ? 0.16 : 0 });
  for (let i = 0; i < m.d.length; i++) m.d[i] = mix(z.d[i], m.d[i], 0.82);
  return m;
}

/** Backt das Blatt; `faktor` = Bildpunkte je Einheit im Ziel, `fuss` = Fußpunkt in Einheiten. */
export function backe(b: Blatt, faktor: number, fuss: [number, number]): Ebenen {
  const { w, h } = b, st = b.S / faktor, farbe = new Bild(w, h), normal = new Bild(w, h);
  for (let i = 0; i < w * h; i++) {
    const a = b.a[i], k = i * 4;
    if (a <= 0) continue;
    for (let c = 0; c < 3; c++) farbe.d[k + c] = b.alb[i * 3 + c];
    normal.d[k] = (0.5 + b.nx[i] / 2) * a;
    normal.d[k + 1] = (0.5 + b.ny[i] / 2) * a;
    normal.d[k + 2] = Math.min(1, (b.lk[i] * (1 + b.gl[i])) / 2) * a;
    farbe.d[k + 3] = normal.d[k + 3] = a;
  }
  const winkel = (x: number, y: number) => b.dir[(y | 0) * w + (x | 0)], klein = (q: Bild) => skaliere(q, w / st, h / st);
  return {
    farbe: klein(bemale(farbe, st, winkel, true)), normal: klein(bemale(normal, st, winkel, false)),
    fx: (fuss[0] - b.ox) * faktor, fy: (fuss[1] - b.oy) * faktor,
  };
}

/** Leeres Glutbild in der Größe von `e`, zum Hineinmalen mit `strich(..., { plus: true })`. */
export function glutbild(e: Ebenen): Bild {
  return (e.glut ??= new Bild(e.farbe.w, e.farbe.h));
}
