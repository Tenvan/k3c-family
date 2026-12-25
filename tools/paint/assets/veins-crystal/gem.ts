// Kristalle der Ader: tiefe Farbe, Glut im Fuß, helle Brüche im Innern und jede Fläche mit eigenem Licht. So bleiben die Kanten auch leuchtend lesbar.
import { fbm, hash2, hex, klemme, mix, mix3, type RGB } from '../../core';
import { kristall, kristallform, toene, type Edelstein, type Kristall } from '../depths/common';
import type { Bau } from '../shared/build/sheet';
import type { P2 } from '../things/common';

/** Edelstein einer Ader: `licht` in der Fläche, `kern` am Fuß und in den Brüchen. */
export interface Adernstein extends Edelstein { kern: RGB }

/** Bernstein, Rubin, Smaragd: Die Zierkristalle der Höhle sind eisblau, türkis und blass violett. */
export const FARBEN = {
  bernstein: { toene: toene('#c8610f', '#5a1a06', '#ffd98a'), licht: [1, 0.38, 0.05], kern: hex('#ffd27a') },
  rubin: { toene: toene('#a8142a', '#3a0416', '#ffb09c'), licht: [0.84, 0.035, 0.07], kern: hex('#ff8a68') },
  smaragd: { toene: toene('#2c8428', '#07331a', '#d6f58e'), licht: [0.13, 0.56, 0.07], kern: hex('#b8e862') },
} satisfies Record<string, Adernstein>;
/** Erloschener Stein des gemeinsamen Blatts: fast schwarz, damit die Farbe allein aus dem Licht kommt. */
export const RAUCH: Adernstein = { toene: toene('#1b1a22', '#0a090e', '#4c4a58'), licht: [0, 0, 0], kern: [0, 0, 0] };

/** Licht auf einer Fläche: am Fuß hell, in Schlieren nach oben, `a` = Anteil dieser Fläche. */
function flaeche(b: Bau, q: P2[], k: Kristall, e: Adernstein, a: number): void {
  const [x, y, l, br, w, seed] = k, c = Math.cos(w), s = Math.sin(w);
  b.form(q, { f: e.toene[2], a: 0.05, nur: true, rund: 0, ao: 0 }).leuchte((X, Y) => {
    const v = klemme(((X - x) * s - (Y - y) * c) / l), u = ((X - x) * c + (Y - y) * s) / br, zug = fbm(u * 5 + seed, v * 2.2, 3, seed + 11);
    const fuss = Math.exp(-((v / 0.3) ** 2)), t = a * (0.16 + 0.6 * Math.exp(-((v / 0.62) ** 2))) * (0.45 + 1.1 * zug), f = mix3(e.licht, e.kern, klemme(fuss * 0.55 + (zug - 0.6) * 0.8));
    return [f[0] * t, f[1] * t, f[2] * t];
  });
}

/** Feine Brüche im Innern: schräge Schleier, die zu einer Seite auslaufen. */
function brueche(b: Bau, k: Kristall, e: Adernstein, staerke: number): void {
  const { p, zu } = kristallform(k), l = k[2], seed = k[5], n = k[3] < 22 ? 1 : Math.round(klemme(l / 46, 2, 5));
  for (let i = 0; i < n; i++) {
    const v = 0.1 + (0.52 * (i + hash2(i, seed + 21))) / n, h = 0.05 + 0.09 * hash2(i, seed + 22), s = hash2(i, seed + 23) < 0.5 ? -1 : 1, u0 = -0.86 * zu * s, u1 = mix(-0.1, 0.5, hash2(i, seed + 24)) * s;
    b.form([p(u0, v), p(mix(u0, u1, 0.5), v + h * 0.35), p(u1, v + h), p(mix(u0, u1, 0.45), v + h * 0.75), p(u0, v + h * 0.5)], { f: e.toene[2], a: 0.14, nur: true, rund: 0, ao: 0 });
    b.jeder((j, a) => { for (let c = 0; c < 3; c++) b.em[j * 3 + c] += e.kern[c] * staerke * 0.16 * a; });
    b.strich([[...p(u0, v), 0.3], [...p(mix(u0, u1, 0.5), v + h * 0.35), 0.8], [...p(u1, v + h), 0.2]], e.toene[2], { a: 0.75, nur: true });
  }
}

/** Kristall mit Glut: `k` = Stärke. */
export function glutkristall(b: Bau, q: Kristall, e: Adernstein, k: number): void {
  kristall(b, q, e);
  const { p, e: grat, zu, s1, s2, sm, sp } = kristallform(q), spitze = p(sp * zu, 1);
  flaeche(b, [p(-1, 0), p(grat, 0), p(grat * zu, sm), p(-zu, s1)], q, e, k * 0.62);
  flaeche(b, [p(grat, 0), p(1, 0), p(zu, s2), p(grat * zu, sm)], q, e, k * 1.05);
  flaeche(b, [p(-zu, s1), p(grat * zu, sm), spitze], q, e, k * 0.9);
  flaeche(b, [p(grat * zu, sm), p(zu, s2), spitze], q, e, k * 0.35);
  brueche(b, q, e, k);
}

/** Abgebauter Stumpf: schräg gebrochen, die frische Bruchfläche leuchtet am hellsten. */
export function stumpf(b: Bau, [x, y, l, br, w, seed]: Kristall, e: Adernstein, k: number): void {
  const c = Math.cos(w), s = Math.sin(w), P = (u: number, v: number): P2 => [x + u * c * br * 0.5 + v * s * l, y + u * s * br * 0.5 - v * c * l], q: Kristall = [x, y, l, br, w, seed];
  const zacke: P2[] = [P(-0.94, 0.72), P(-0.5, 0.86), P(-0.1, 0.8), P(0.3, 1), P(0.62, 0.9), P(0.95, 0.98)], unten: P2[] = [P(0.5, 0.74), P(-0.1, 0.6)];
  b.form([P(-1, 0), ...zacke, P(1, 0)], { f: (X, Y) => mix3(e.toene[0], e.toene[1], fbm(X / 6, Y / 9, 3, seed)), rund: br * 0.22, ao: 0.6, aoR: br * 0.25, glanz: 0.7 });
  flaeche(b, [P(-1, 0), P(-0.94, 0.72), P(-0.1, 0.6), P(-0.05, 0)], q, e, k * 0.6);
  flaeche(b, [P(-0.05, 0), P(-0.1, 0.6), P(0.5, 0.74), P(0.95, 0.98), P(1, 0)], q, e, k);
  b.form([...zacke, ...unten], { f: e.toene[2], nur: true, rund: 1.6, ao: 0, glanz: 0.9 }).leuchte(e.kern, k * 0.5);
}
