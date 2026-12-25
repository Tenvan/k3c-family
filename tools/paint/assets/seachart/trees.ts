// Bewuchs der Inseln: Tannen, Laubbäume, Kirschblüten, Palmen, Kiefern, Schilf und Felsblöcke; `streue` verteilt sie auf dem Gelände.
import { fbm, hex, mix3, zufall, type RGB } from '../../core';
import type { Stoff, Szene } from './mesh';
import type { Hoehe } from './terrain';

/** Laub in drei Tönen, dunkel nach hell; je Baum leicht verstimmt. */
export function laubstoff(f: [RGB, RGB, RGB], fleck = 2.6): Stoff {
  return ([x, y, z], n, keim) => {
    const t = fbm(x / fleck + keim, (y + z) / fleck, 2, 3) * 0.9 + n[1] * 0.35 - 0.15 + ((keim * 7.13) % 1) * 0.35;
    return { f: t < 0.5 ? mix3(f[0], f[1], Math.max(0, t) * 2) : mix3(f[1], f[2], Math.min(1, t * 2 - 1)) };
  };
}
const toene = (a: string, b: string, c: string): [RGB, RGB, RGB] => [hex(a), hex(b), hex(c)];

export const TANNE = laubstoff(toene('#1f3a2c', '#33573a', '#5d7a44'));
export const LAUB = laubstoff(toene('#34501f', '#55732c', '#86933a'));
export const HERBST = laubstoff(toene('#7a3f1c', '#b8652a', '#e0a040'));
export const KIRSCHE = laubstoff(toene('#a8506e', '#e08aa6', '#ffd0dc'));
export const PALME = laubstoff(toene('#2f4f24', '#587a30', '#93a548'), 5);
export const KIEFER = laubstoff(toene('#1c3b2e', '#335c40', '#587d4c'));
const RINDE: Stoff = (_p, n) => ({ f: mix3(hex('#4a3426'), hex('#7d5c40'), n[1] * 0.3 + 0.4) });
export const STEINBLOCK: Stoff = ([x, y, z], n, keim) => ({ f: mix3(hex('#57504f'), hex('#a39887'), fbm(x / 4 + keim, (y + z) / 4, 3, 6) * 1.1 - 0.15 + n[1] * 0.2) });

export type Pflanze = (s: Szene, x: number, y: number, z: number, g: number, keim: number) => void;

export const tanne: Pflanze = (s, x, y, z, g, keim) => {
  const h = 21 * g, r = 6.2 * g;
  s.stoff(TANNE, keim);
  for (let i = 0; i < 4; i++) {
    const u = i / 4, rr = r * (1 - u * 0.78), y0 = y + h * (0.1 + u * 0.72);
    s.rund(x, z, [[y0 - h * 0.05, rr], [y0 + h * 0.08, rr * 0.7], [y0 + h * 0.33, 0.2]], 9, 0.2, keim * 97 + i * 7 + 3);
  }
};

const ballenbaum = (st: Stoff, breit: number, hoch: number): Pflanze => (s, x, y, z, g, keim) => {
  const r = zufall(Math.round(keim * 1e6) + 5), R = 5.2 * g;
  s.stoff(RINDE, keim).stab([x, y - 1, z], [x + (r() - 0.5) * 2, y + 6 * g, z], 0.9 * g);
  s.stoff(st, keim);
  for (let i = 0; i < 6; i++) {
    const w = i * 1.05 + r() * 0.6, q = i ? 0.72 : 0;
    s.ballen(x + Math.cos(w) * R * q * breit, y + (7.4 + (i ? r() * 2.6 - 1 : 3) * hoch) * g, z + Math.sin(w) * R * q * breit, R * (0.72 + r() * 0.3), R * (0.62 + r() * 0.2), Math.round(r() * 1e6), 0.16, 8);
  }
};
export const laubbaum = ballenbaum(LAUB, 1, 1);
export const herbstbaum = ballenbaum(HERBST, 1, 1);
export const kirschbaum = ballenbaum(KIRSCHE, 1.3, 0.8);

/** Schirmkiefer: schiefer Stamm, flache Polster. */
export const kiefer: Pflanze = (s, x, y, z, g, keim) => {
  const r = zufall(Math.round(keim * 1e6) + 9), q = (r() - 0.5) * 8 * g;
  s.stoff(RINDE, keim).stab([x, y - 1, z], [x + q * 0.6, y + 9 * g, z], 1 * g, 0.7 * g).stab([x + q * 0.6, y + 9 * g, z], [x + q, y + 17 * g, z], 0.7 * g, 0.4 * g);
  s.stoff(KIEFER, keim);
  for (const [dx, h, br] of [[q * 0.6 + 4 * g, 10, 4.6], [q * 0.6 - 4 * g, 12.5, 4.4], [q, 17, 5.6]]) s.ballen(x + dx, y + h * g, z + (r() - 0.5) * 3 * g, br * g, 2.1 * g, Math.round(r() * 1e6), 0.2, 9);
};

export const palme: Pflanze = (s, x, y, z, g, keim) => {
  const r = zufall(Math.round(keim * 1e6) + 2), q = (r() - 0.5) * 9 * g, h = (17 + r() * 6) * g, tx = x + q, ty = y + h;
  s.stoff(RINDE, keim).stab([x, y - 1, z], [x + q * 0.35, y + h * 0.5, z], 1 * g, 0.8 * g).stab([x + q * 0.35, y + h * 0.5, z], [tx, ty, z], 0.8 * g, 0.6 * g);
  s.stoff(PALME, keim);
  for (let i = 0; i < 10; i++) {
    const w = (i / 10) * 6.283 + r() * 0.4, l = (8 + r() * 2.4) * g, c = Math.cos(w), d = Math.sin(w), b = 1.5 * g;
    s.flaeche(5, 2, (u, v) => {
      const k = (v - 0.5) * 2 * b * Math.sin(Math.PI * (0.12 + u * 0.88)), a = l * u;
      return [tx + c * a - d * k, ty + 3.4 * g * Math.sin(u * 2.5) - 6 * g * u * u - Math.abs(v - 0.5) * 1.6 * g, z + d * a + c * k];
    });
  }
};

export const block: Pflanze = (s, x, y, z, g, keim) => { s.stoff(STEINBLOCK, keim).ballen(x, y + 1 * g, z, 4.4 * g, 3.4 * g, Math.round(keim * 1e6), 0.3, 7); };
export const busch: Pflanze = (s, x, y, z, g, keim) => { s.stoff(LAUB, keim).ballen(x, y + 1.4 * g, z, 3 * g, 2.3 * g, Math.round(keim * 1e6), 0.25, 7); };

/** Streut Pflanzen; `wo` gibt die Dichte 0..1 an einer Stelle, `n` ist die Zahl der Versuche. */
export function streue(s: Szene, h: Hoehe, [rx, rz]: [number, number], n: number, keim: number, wo: (x: number, z: number, y: number, steil: number) => number, was: (r: number) => Pflanze, gross: [number, number] = [0.8, 1.25]): void {
  const r = zufall(keim), gesetzt: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const x = (r() * 2 - 1) * rx, z = (r() * 2 - 1) * rz, a = r(), b = r(), g = gross[0] + r() * (gross[1] - gross[0]), y = h(x, z);
    if (y < 3) continue;
    const steil = Math.hypot(h(x + 2, z) - h(x - 2, z), h(x, z + 2) - h(x, z - 2)) / 4;
    if (a > wo(x, z, y, steil) || gesetzt.some(([u, v, q]) => Math.hypot(u - x, v - z) < 4.2 * (g + q) * 0.62)) continue;
    gesetzt.push([x, z, g]);
    was(b)(s, x, y - 0.6, z, g, r());
  }
}
