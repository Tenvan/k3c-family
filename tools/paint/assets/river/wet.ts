// Dinge, die im Wasser stehen. Der Shader spiegelt nur, was über dem Ufer steht; ihr Spiegelbild tragen diese Stücke darum selbst.
import { Bild, fbm, glatt, klemme, strich, zufall, type Ebenen, type RGB } from '../../core';

export interface Nass {
  /** Wasserlinie in Punkten unter dem Fußpunkt des Stücks. */
  linie: number;
  /** Höhe über der Linie, bis zu der sich das Stück spiegelt. */
  hoch: number;
  /** Färbung des Spiegelbilds und Deckkraft an der Linie. */
  ton: RGB; k: number;
  /** Farbe der feinen Wellen an der Linie und ihre Zahl. */
  welle: RGB; wellen: number;
  seed: number;
}

/** Schneidet das Stück an der Wasserlinie ab und malt darunter sein Spiegelbild in waagerechten Strichen, dazu feine Wellen. */
export function imWasser(e: Ebenen, o: Nass): Ebenen {
  const { w } = e.farbe, yw = Math.round(e.fy + o.linie), h = Math.ceil(yw + o.hoch), kante = (x: number) => yw + (fbm(x / 7, 4, 2, o.seed) - 0.5) * 2.4;
  const bau = (q: Bild, ton: RGB, flach: boolean): Bild => {
    const z = new Bild(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const d = y - kante(x), a = d < 0 && y < q.h ? 1 : 0;
      if (a) for (let c = 0; c < 4; c++) z.d[i + c] = q.d[i + c];
      if (d < 0) continue;
      const zeile = Math.floor(y / 2), wirr = (fbm(x / 26 + zeile * 3.7, zeile, 2, o.seed + 1) - 0.5) * (4 + d * 0.5), p = q.lies(x + 0.5 + wirr, yw - d * 1.08 - 0.5);
      const weg = o.k * (1 - d / o.hoch) ** 0.7 * (0.8 + 0.4 * fbm(x / 40, y / 2.4, 2, o.seed + 2));
      for (let c = 0; c < 3; c++) z.d[i + c] = p[c] * ton[c] * weg;
      z.d[i + 3] = flach ? p[3] * weg : 0;
    }
    return z;
  };
  const z: Ebenen = { farbe: bau(e.farbe, o.ton, true), normal: e.normal && bau(e.normal, [1, 1, 1], true), glut: e.glut && bau(e.glut, [0.5, 0.45, 0.35], false), fx: e.fx, fy: e.fy };
  wellen(z, yw, o);
  return z;
}

/** Verschiebt den Fußpunkt um `hoch` Punkte nach oben: So stehen verschiedene Dinge einer Familie auf derselben Bildzeile richtig. */
export const gesetzt = (e: Ebenen, hoch: number): Ebenen => ({ ...e, fy: e.fy - hoch });

/** Feine helle Striche, wo das Wasser das Stück berührt. */
function wellen(z: Ebenen, yw: number, o: Nass): void {
  const r = zufall(o.seed + 5), { farbe: F } = z, belegt: number[] = [];
  for (let x = 0; x < F.w; x++) if (F.d[((yw - 3) * F.w + x) * 4 + 3] > 0.3) belegt.push(x);
  for (let i = 0; i < o.wellen && belegt.length; i++) {
    const x = belegt[Math.floor(r() * belegt.length)] + (r() - 0.5) * 16, y = yw + 1 + r() ** 1.6 * 8, l = 5 + r() * 13, b = 0.6 + r() * 0.5, a = 0.22 + 0.2 * r();
    strich(F, x, y, 0, l, b, o.welle, a, i, { form: 1 });
    if (z.normal) strich(z.normal, x, y, 0, l, b, [0.5, 0.2, 0.5], a, i, { form: 1, var: 0 });
  }
}

/** Lässt ein Stück im Wasser versinken: unter `linie(x)` verblasst und färbt es sich, bis es nach `tief` Punkten verschwunden ist. */
export function versinkt(e: Ebenen, linie: (x: number) => number, o: { tief: number; k: number; ton: RGB }): Ebenen {
  for (const q of [e.farbe, e.normal]) {
    if (!q) continue;
    for (let y = 0, i = 0; y < q.h; y++) for (let x = 0; x < q.w; x++, i += 4) {
      const d = y - e.fy - linie(x - e.fx), nass = klemme(d + 0.5), a = 1 - nass * (1 - o.k * (1 - glatt(0, o.tief, d)));
      for (let c = 0; c < 3; c++) q.d[i + c] *= a * (q === e.farbe ? 1 - nass * (1 - o.ton[c]) : 1);
      q.d[i + 3] *= a;
    }
  }
  return e;
}
