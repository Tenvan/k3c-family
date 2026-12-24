// Holz der Mine: schwere behauene Balken mit Fasern, Rissen und schiefen Kanten, dazu Eisenbänder, Seilbünde, Leitern, Ketten und Seile.
// Gemalt in Punkten auf einem `Bau`; Licht rechnet das Spiel über die Normalen.
import { fbm, glied, hash2, klemme, mix, mix3, rausch, reihe, zufall, type Gl, type RGB } from '../../core';
import type { Bau, Zug } from '../shared/build/sheet';
import { EISEN, HOLZ } from './common';

type Ort = readonly [number, number];
export interface Holz {
  seed: number;
  /** Lichtanteil (Hinteres dunkler), Helligkeit der Farbe, Farbreihe. */
  lk?: number; hell?: number; farben?: RGB[];
  /** Rundung als Anteil der halben Dicke: 0,3 behauen, 0,9 Rundholz. Schatten auf das dahinter. */
  rund?: number; ao?: number;
}

/** Faserhöhe 0..1 an der Stelle u (quer) und v (längs); tiefe Werte sind Risse. */
function faser(u: number, v: number, s: number): number {
  const drall = (fbm(v / 90, s, 2, s) - 0.5) * 7, q = u + drall, grob = fbm(q / 6.5 + s, v / 150, 3, s + 1), fein = fbm(q / 2 + s, v / 70, 2, s + 2);
  const riss = Math.abs(2 * rausch(q / 8 + s * 3, v / 210, s + 3) - 1), astig = Math.exp(-90 * ((v / 130 + s * 0.37 + 50) % 1 - 0.5) ** 2) * 0.12;
  return klemme(grob * 0.72 + fein * 0.5 - 0.1 + astig - 0.55 * klemme(1 - riss / 0.09) * klemme(rausch(v / 120, s, s + 4) * 2.4 - 0.7));
}

/** Umriss eines Balkens: gerade behauen, an den Kanten leicht ausgebrochen. */
function umriss([x0, y0]: Ort, [x1, y1]: Ort, d: number, s: number): Zug {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1, c = (x1 - x0) / l, q = (y1 - y0) / l, n = Math.max(2, Math.round(l / Math.max(9, d * 0.7))), p: Zug = [];
  const biege = (hash2(s, 3) - 0.5) * Math.min(d * 0.35, l * 0.02), seite = (e: number, i: number): [number, number] => {
    const t = i / n, v = t * l, w = e * d * (1 + (rausch(v / 26, s + e, s + 5) - 0.5) * 0.16 + (rausch(v / 7, s + e * 2, s + 6) - 0.5) * 0.035) + biege * Math.sin(Math.PI * t);
    return [x0 + c * v - q * w, y0 + q * v + c * w];
  };
  for (let i = 0; i <= n; i++) p.push(seite(-1, i));
  for (let i = n; i >= 0; i--) p.push(seite(1, i));
  return p;
}

/** Balken von A nach B, `d` halbe Dicke. */
export function balken(b: Bau, von: Ort, nach: Ort, d: number, o: Holz): void {
  const [x0, y0] = von, l = Math.hypot(nach[0] - x0, nach[1] - y0) || 1, c = (nach[0] - x0) / l, q = (nach[1] - y0) / l, s = o.seed, F = o.farben ?? HOLZ, eigen = (hash2(s, 8) - 0.5) * 0.14, k = o.hell ?? 1;
  const u = (x: number, y: number) => (y - y0) * c - (x - x0) * q, v = (x: number, y: number) => (x - x0) * c + (y - y0) * q, h = (x: number, y: number) => faser(u(x, y), v(x, y), s);
  b.form(umriss(von, nach, d, s), {
    f: (x, y) => {
      const f = reihe(F, 0.12 + eigen + 0.8 * h(x, y));
      return [f[0] * k, f[1] * k, f[2] * k];
    }, rund: d * (o.rund ?? 0.4), ao: o.ao ?? 0.5, aoR: Math.min(26, d * 1.1), win: Math.atan2(q, c), lk: o.lk ?? 1,
  });
  if (d < 3.5) return;
  // Fasern als Relief: quer zum Balken gemessen, damit Streiflicht die Rillen zeigt
  b.jeder((i, a, x, y) => {
    const g = (h(x + q * 0.9, y - c * 0.9) - h(x - q * 0.9, y + c * 0.9)) * 1.5 * a;
    b.nx[i] = klemme(b.nx[i] + q * g, -1, 1);
    b.ny[i] = klemme(b.ny[i] - c * g, -1, 1);
  });
}

/** Eiserner Reif um einen Balken: Mitte, halbe Dicke des Balkens, Winkel der Balkenachse. */
export function reif(b: Bau, [x, y]: Ort, d: number, seed: number, win = Math.PI / 2, hoch = 7): void {
  const c = Math.cos(win), s = Math.sin(win), P = (u: number, v: number): [number, number] => [x - s * u + c * v, y + c * u + s * v], w = d * 1.09;
  b.form([P(-w, -hoch), P(w, -hoch + 1), P(w, hoch), P(-w, hoch - 1)], { f: (X, Y) => reihe(EISEN, 0.22 + 0.5 * fbm(X / 6, Y / 6, 3, seed)), rund: hoch * 0.6, ao: 0.6, aoR: 6, glanz: 0.5, win: win + 1.57 });
  for (const u of [-0.7, 0, 0.7]) b.strich([[...P(u * w - 1, 0), 2.2], [...P(u * w + 1, 0), 2.2]], EISEN[3], { ao: 0.5, aoR: 3, glanz: 0.7 });
}

/** Dicker Seilbund: mehrere Windungen, die sich leicht überkreuzen. */
export function bund(b: Bau, [x, y]: Ort, d: number, zahl: number, seed: number): void {
  const r = zufall(seed), dick = 3.1, dunkel: RGB = [0.13, 0.095, 0.07], hell: RGB = [0.36, 0.26, 0.17];
  for (let i = 0; i < zahl; i++) {
    const Y = y + (i - (zahl - 1) / 2) * dick * 1.75, n = (r() - 0.5) * 5, w = d * 1.07, ton = mix3(dunkel, hell, r() * 0.7);
    b.strich([[x - w, Y + n, dick * 0.8], [x - w * 0.4, Y + 2.4, dick], [x + w * 0.4, Y + 2.4 - n * 0.3, dick], [x + w, Y - n, dick * 0.8]], ton, { ao: 0.55, aoR: 4, rund: dick });
    for (let k = 0; k < d * 0.5; k++) {
      const u = (r() * 2 - 1) * w * 0.94, m = Y + 2.4 * (1 - (u / w) ** 2) - (u / w) * n;
      b.strich([[u + x - 1.6, m - dick * 0.7, 0.5], [u + x + 1.6, m + dick * 0.7, 0.5]], mix3(ton, hell, 0.6));
    }
  }
}

/** Leiter von unten nach oben, `w` halbe Breite. */
export function leiter(b: Bau, von: Ort, nach: Ort, w: number, d: number, o: Holz & { sprosse?: number }): void {
  const [x0, y0] = von, [x1, y1] = nach, l = Math.hypot(x1 - x0, y1 - y0), c = (x1 - x0) / l, q = (y1 - y0) / l, takt = o.sprosse ?? w * 1.35, n = Math.floor(l / takt), r = zufall(o.seed);
  for (let i = 1; i <= n; i++) {
    const t = (i - 0.4) / (n + 0.2), x = mix(x0, x1, t), y = mix(y0, y1, t), s = (r() - 0.5) * w * 0.12;
    balken(b, [x - q * -w * 1.08, y + c * -w * 1.08 + s], [x - q * w * 1.08, y + c * w * 1.08 - s], d * 0.72, { ...o, seed: o.seed + i, ao: 0.3 });
  }
  for (const e of [-1, 1]) balken(b, [x0 - q * e * w, y0 + c * e * w], [x1 - q * e * w, y1 + c * e * w], d, { ...o, seed: o.seed + 60 + e, ao: 0.35 });
}

/** Kette senkrecht von oben nach unten: Glieder abwechselnd von vorn und von der Kante gesehen. */
export function kette(b: Bau, x: number, y0: number, y1: number, g: number, seed: number): void {
  const n = Math.max(1, Math.round((y1 - y0) / (g * 1.55))), takt = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const y = y0 + (i + 0.5) * takt, X = x + (hash2(seed, i) - 0.5) * g * 0.14, f = reihe(EISEN, 0.3 + 0.35 * hash2(seed, i, 2)), h = takt * 0.68;
    if (i % 2) b.strich([[X, y - h, g * 0.17], [X, y + h, g * 0.17]], f, { ao: 0.4, aoR: 2, glanz: 0.7 });
    else b.strich(Array.from({ length: 13 }, (_v, k): Gl => [X + Math.cos((k / 12) * 6.2832) * g * 0.42, y + Math.sin((k / 12) * 6.2832) * h, g * 0.155]), f, { ao: 0.3, aoR: 2, glanz: 0.7 });
  }
}

/** Durchhängendes Seil, `t` Durchhang in Punkten. */
export function seil(b: Bau, [x0, y0]: Ort, [x1, y1]: Ort, t: number, d: number, farbe: RGB = [0.42, 0.31, 0.2]): void {
  b.strich(Array.from({ length: 9 }, (_v, i): Gl => [mix(x0, x1, i / 8), mix(y0, y1, i / 8) + t * (1 - (i / 4 - 1) ** 2), d]), farbe);
}

/** Gesplitterte Enden: spitze Späne am Bruch eines Balkens in Richtung `win`. */
export function splitter(b: Bau, [x, y]: Ort, d: number, lang: number, win: number, o: Holz): void {
  const r = zufall(o.seed), c = Math.cos(win), s = Math.sin(win);
  for (let i = 0; i < 7; i++) {
    const u = ((i + r()) / 7 - 0.5) * 2 * d * 0.92, l = lang * (0.35 + 0.8 * r()), n = (r() - 0.5) * d * 0.5, f = reihe(HOLZ, 0.35 + 0.5 * r());
    b.form(glied([[x - s * u - c * 6, y + c * u - s * 6, d * 0.27], [x - s * (u + n * 0.5) + c * l * 0.55, y + c * (u + n * 0.5) + s * l * 0.55, d * 0.17], [x - s * (u + n) + c * l, y + c * (u + n) + s * l, 0.4]], 4), { f, rund: d * 0.15, ao: 0.4, aoR: 4, win, lk: o.lk ?? 1 });
  }
}
