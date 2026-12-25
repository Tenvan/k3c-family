// Fernes Land: Höhenlinien, Berge mit Licht- und Schattenseite, Hügel und Wasserflächen im Dunst.
import { Bild, fbm, glatt, klemme, mix, mix3, reihe, strich, uebermale, zufall, type RGB } from '../../core';
import { dunstfarbe, H, seite, W, type P2, type Stimmung } from './stage';

/** Höhenlinie durch Stützpunkte [x, y] mit grobem und feinem Zittern. */
export function kamm(p: P2[], amp: number, seed: number): Float32Array {
  const linie = new Float32Array(W);
  let k = 0;
  for (let x = 0; x < W; x++) {
    while (k < p.length - 2 && x > p[k + 1][0]) k++;
    const [a, b] = [p[k], p[k + 1]], t = klemme((x - a[0]) / (b[0] - a[0])), g = mix(t, glatt(0, 1, t), 0.45);
    linie[x] = mix(a[1], b[1], g) + (fbm(x / 70, seed, 3, seed) - 0.5) * amp + (fbm(x / 13, seed, 3, seed + 9) - 0.5) * amp * 0.35;
  }
  return linie;
}

/** Wert einer Linie an der Stelle x, am Rand gehalten. */
export const an = (linie: Float32Array, x: number) => linie[klemme(Math.round(x), 0, linie.length - 1)];

/** Örtliche Gipfel einer Linie: Von dort laufen die Grate hinab. */
function gipfel(linie: Float32Array): P2[] {
  const o: P2[] = [];
  for (let x = 6; x < W - 6; x++) {
    let hoch = true;
    for (let k = -26; k <= 26 && hoch; k++) hoch = an(linie, x + k) >= linie[x];
    if (hoch) o.push([x, linie[x]]);
  }
  return o;
}

/** Berg: Farben dunkel nach hell, `tiefe` = Strecke, auf der er im Dunst versinkt, `dunst` Grundanteil. */
export interface Berg { farben: RGB[]; seed: number; tiefe: number; dunst: number; l: number; b: number; bis: number; schnee?: number }

/** Abstand zum nächsten Grat, mit Vorzeichen für die Seite. */
function gratseite(gip: P2[], x: number, y: number, seed: number): number {
  let best = 1e9, s = 0;
  for (const [gx, gy] of gip) {
    const dx = x - gx - (fbm(y / 26, gx, 3, seed) - 0.5) * (y - gy) * 1.1, q = Math.abs(dx) + Math.max(0, gy - y) * 9;
    if (q < best) [best, s] = [q, dx];
  }
  return s;
}

/** Bergkette unter der Linie, Licht- und Schattenseite je Grat, Rippen am Hang. */
export function berge(s: Stimmung, linie: Float32Array, q: Berg): Bild {
  const z = new Bild(W, H), gip = gipfel(linie), wf = new Float32Array(W * (q.bis + 1));
  z.fuelle((x, y) => {
    const d = y + 0.5 - linie[x];
    if (d < 0 || y > q.bis) return null;
    const gs = gratseite(gip, x, y, q.seed), lauf = (x - Math.sign(gs) * d * 0.75) / 23, rippe = fbm(lauf, y / 95, 3, q.seed + 2) - 0.5, kante = fbm(lauf + 0.12, y / 95, 3, q.seed + 2) - 0.5 - rippe;
    wf[y * W + x] = klemme(gs / 12, -1, 1) * (0.62 + 0.4 * rippe) + klemme(kante * 5, -0.35, 0.35);
    const zu = seite(s, x, 90), nah = Math.exp(-((Math.abs(x - s.sonne.x) / 430) ** 1.5));
    let t = 0.4 + klemme((gs * zu) / 16, -1, 1) * 0.24 + rippe * 0.55 + klemme(kante * zu * 5, -0.3, 0.3) * 0.7 + Math.exp(-d / 5) * 0.16 + nah * 0.2;
    if (q.schnee) t += glatt(q.schnee, q.schnee * 0.3, d + rippe * 90) * 0.4;
    const c = mix3(reihe(q.farben, t), dunstfarbe(s, x, y), klemme(q.dunst + (1 - q.dunst) * glatt(0, q.tiefe, d) * 0.92 + nah * 0.12, 0, 0.97));
    return [c[0], c[1], c[2], klemme(d)];
  });
  const winkel = (x: number, y: number) => wf[(y | 0) * W + (x | 0)], gleich = { winkel, sperre: true, kr: 0.25, y1: q.bis };
  const grob = uebermale(z, { ...gleich, abstand: 6, l: q.l, b: q.b, dreh: 0.16, seed: q.seed, deck: 0.6, ton: 0.028, var: 0.06 });
  return uebermale(grob, { ...gleich, abstand: 8, l: q.l * 0.6, b: q.b * 0.5, dreh: 0.2, seed: q.seed + 1, deck: 0.45, ton: 0.05, var: 0.08 });
}

/** Wiesenhang unter der Linie: Licht nach der Neigung zur Sonne und Wolkenschatten, feine Halme als Striche. */
export function hang(s: Stimmung, linie: Float32Array, farben: RGB[], o: { bis: number; dunst: number; tiefe: number; seed: number; hell?: (x: number, y: number) => number; halme?: number }): Bild {
  const z = new Bild(W, H), r = zufall(o.seed);
  const ton = (x: number, y: number) => {
    const neigung = klemme((an(linie, x - 12) - an(linie, x + 12)) / 26, -1, 1) * -seite(s, x);
    return 0.34 + neigung * 0.3 + (fbm(x / 90, y / 26, 4, o.seed) - 0.5) * 0.6 + Math.exp(-(y - linie[klemme(x | 0, 0, W - 1)]) / 7) * 0.16 + (o.hell?.(x, y) ?? 0);
  };
  const farbe = (x: number, y: number, k: number): RGB => mix3(reihe(farben, ton(x, y) + k), dunstfarbe(s, x, y), klemme(o.dunst * (1 - glatt(0, o.tiefe, y - an(linie, x)) * 0.8)));
  z.fuelle((x, y) => {
    const d = y - linie[x];
    return d < 0 || y > o.bis ? null : [...farbe(x, y, 0), klemme(d)] as [number, number, number, number];
  });
  for (let i = 0; i < (o.halme ?? 14000); i++) {
    const x = r() * W, d = r() ** 1.3 * (o.bis - an(linie, x)), y = an(linie, x) + d, g = 0.5 + d / 160;
    if (y > o.bis - 2) continue;
    const quer = Math.atan2(an(linie, x + 8) - an(linie, x - 8), 16);
    if (r() < 0.45) strich(z, x, y, quer + (r() - 0.5) * 0.2, (6 + r() * 14) * g, 1.5 * g, farbe(x, y, (r() - 0.5) * 0.16), 0.55, i, { sperre: d > 6 });
    else strich(z, x, y - 2 * g, -1.5 + (r() - 0.5) * 0.9, (2.4 + r() * 3.6) * g, 0.8 * g, farbe(x, y, (r() - 0.35) * 0.22), 0.7, i, { form: 1 });
  }
  return z;
}
