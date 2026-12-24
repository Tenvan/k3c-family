// Haut des Höhlentrolls: rau wie Fels, graugrün, mit kurzen Falten, Warzen und eingewachsenen Steinplatten; dazu Stein und Moos von seinem Rücken.
import { fbm, glied, hex, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { zwischen, type P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';

export const HAUT = hex('#95a592');
export const HAUT_D = hex('#54665f');
export const HAUT_T = hex('#26312f');
export const HAUT_H = hex('#c6c7a4');
export const NASE = hex('#9a7a6c');
export const HORN = hex('#cfc8aa');
export const STEIN = hex('#a3aa9e');
export const STEIN_D = hex('#4c5855');
export const MOOS = hex('#5d7a3a');
export const MOOS_D = hex('#2c4428');
export const MOOS_H = hex('#93a552');

/** Zwei Töne in großen Flecken, darüber helle Schwielen (Anteil `schwiele`) und feines Korn. Das Muster hängt am Punkt o. */
export const rauh = ([ox, oy]: P2, a: RGB = HAUT, d: RGB = HAUT_D, s = 90, schwiele = 0.5): Farbe => (x, y) => {
  const X = x - ox + 900, Y = y - oy + 900, korn = 0.8 + 0.4 * fbm(X / 13, Y / 17, 3, 21), hell = klemme((fbm(X / 34, Y / 42, 3, 22) - 0.52) * 5) * schwiele;
  const f = mix3(mix3(a, d, klemme(fbm(X / s, Y / s, 3, 3) * 1.7 - 0.35)), HAUT_H, hell);
  return [f[0] * korn, f[1] * korn, f[2] * korn];
};

export const stein = ([ox, oy]: P2, s = 30, [hell, tief]: [RGB, RGB] = [STEIN, STEIN_D]): Farbe => (x, y) => mix3(hell, tief, klemme(fbm((x - ox) / s + 50, (y - oy) / (s * 1.5) + 50, 3, 6) * 1.8 - 0.42));

/** Falte: eingedrückte Linie mit einem Wulst zur Seite (dx, dy). */
export function falte(b: Fellblatt, p: Gl[], k = 1, [dx, dy]: P2 = [4, -13]): void {
  b.wulst(glied(p), -k, 7, -0.42 * k);
  b.wulst(glied(p.map(([x, y, w]) => [x + dx, y + dy, w * 1.3] as Gl)), 0.8 * k, 9, 0.15 * k);
}

export function warze(b: Fellblatt, [x, y]: P2, s: number, lk = 1): void {
  b.feinform(glied([[x - s * 0.3, y, s], [x + s * 0.3, y + 1, s * 0.9]], 4), { f: mix3(HAUT_H, HAUT, 0.35), rund: s, ao: 0.6, aoR: 6, lk });
}

/** Buckelt die zuletzt gemalte Form auf: Dellen und Krusten kippen die Normalen in alle Richtungen, der Glanz am Oberrand zerfällt. */
export function aufrauen(b: Fellblatt, [ox, oy]: P2, k = 1): void {
  const m = b.letzte, e = 4;
  if (!m) return;
  const h = (x: number, y: number) => (fbm((x - ox) / 44 + 30, (y - oy) / 40 + 30, 2, 41) - 0.5) * 40 + (fbm((x - ox) / 19 + 60, (y - oy) / 19 + 60, 2, 42) - 0.5) * 17;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const a = m.d[y * m.w + x], i = (y + m.y0) * b.w + x + m.x0;
    if (a < 0.2) continue;
    const X = (x + m.x0 + 0.5) / b.S + b.ox, Y = (y + m.y0 + 0.5) / b.S + b.oy, h0 = h(X, Y);
    b.nx[i] = klemme(b.nx[i] * 0.86 - ((h(X + e, Y) - h0) / e) * 0.4 * k * a, -1, 1);
    b.ny[i] = klemme(b.ny[i] * 0.86 - ((h(X, Y + e) - h0) / e) * 0.4 * k * a, -1, 1);
    b.fein[i] = Math.max(b.fein[i], 0.5 * a);
    for (let q = 0; q < 3; q++) b.alb[i * 3 + q] *= 1 + klemme(h0 / 34, -0.3, 0.16) * k * a;
  }
}

/** `n` Hautstellen auf einer Fläche; `ort` bildet (u, v) aus 0..1 auf die Fläche ab, `quer` = Richtung quer zum Glied (Bogenmaß), `glatt` = ohne Steinplatten. */
export interface Hautstellen { n: number; ort: (u: number, v: number) => P2; quer: number; lk: number; glatt?: boolean }
/** Kurze, unregelmäßige Falten quer zum Glied, dazwischen Warzen und flache Steinplatten. */
export function hautstellen(b: Fellblatt, r: () => number, o: Hautstellen): void {
  for (let i = 0; i < o.n; i++) {
    // Alle Zufallswerte ziehen, bevor sich die Art entscheidet: So bleibt das Muster in jedem Bild gleich
    const [x, y] = o.ort(r(), r()), [art, k, s, w] = [r(), r(), r(), o.quer + (r() - 0.5) * 1.1], c = Math.cos(w), q = Math.sin(w), eck = Array.from({ length: 6 }, () => 0.72 + r() * 0.5);
    if (art < 0.5) {
      const l = 14 + 20 * s, bieg = (k - 0.5) * 16, p: Gl[] = [[x - c * l, y - q * l, 2.5], [x - q * bieg, y + c * bieg, 5.5], [x + c * l, y + q * l, 2.5]];
      b.wulst(glied(p), -0.75, 6, -0.34).wulst(glied(p.map(([X, Y, d]) => [X + 2, Y - 9, d] as Gl)), 0.45, 7, 0.1);
    } else if (art < 0.76 || o.glatt) warze(b, [x, y], 5 + 6 * s, o.lk);
    else platte(b, [x, y], 17 + 17 * s, w, eck, mix3(STEIN, STEIN_D, 0.2 + 0.55 * k), o.lk);
  }
}
/** Flache Steinplatte, in die Haut gewachsen. */
function platte(b: Fellblatt, [x, y]: P2, s: number, w: number, eck: number[], f: RGB, lk: number): void {
  const p = eck.map((e, i): Pt => {
    const a = w + (i / 6) * Math.PI * 2, u = Math.cos(a) * s * e, v = Math.sin(a) * s * e * 0.72;
    return [x + u, y + v, 1];
  });
  b.feinform(kurve(p, true, 3), { f, rund: s * 0.34, lk, ao: 0.7, aoR: 7, flach: 0.75, win: w }, 0.7);
}

/** Zapfen aus Tropfstein von der breiten Wurzel zur Spitze, mit Wachstumsringen. */
export function zapfen(b: Fellblatt, wurzel: P2, spitze: P2, w: number, lk = 1, ton?: [RGB, RGB]): void {
  const m = zwischen(wurzel, spitze, 0.5), win = Math.atan2(spitze[1] - wurzel[1], spitze[0] - wurzel[0]);
  b.form(glied([[...wurzel, w], [m[0] + w * 0.12, m[1], w * 0.55], [...spitze, 1.5]]), { f: stein(wurzel, 24, ton), rund: w * 0.7, lk, ao: 0.5, aoR: 10, win });
  const c = Math.cos(win + Math.PI / 2), s = Math.sin(win + Math.PI / 2);
  for (const t of [0.28, 0.5, 0.7]) {
    const [x, y] = zwischen(wurzel, spitze, t), q = w * mix(0.95, 0.1, t);
    b.wulst(glied([[x - c * q, y - s * q, 3], [x + Math.cos(win) * -6, y + Math.sin(win) * -6, 4], [x + c * q, y + s * q, 3]]), -0.8, 5, -0.25);
  }
}

/** Zufälliger Ton eines Moospolsters. */
export const moos = (r: () => number, hell = 0.45): RGB => mix3(MOOS, r() < hell ? MOOS_H : MOOS_D, r());
