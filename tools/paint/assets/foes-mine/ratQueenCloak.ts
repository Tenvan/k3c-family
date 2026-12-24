// Umhang der Ratten-Königin: schwerer, zerschlissener Samt über dem Buckel. Fünf Falten laufen von der Schulter zum Saum, der Saum ist umgeschlagen und schwingt nach.
import { fbm, glied, hex, klemme, kurve, mix, mix3, weichmaske, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { P2 } from '../foes/rig';
import { FELL_D } from './ratQueenFur';
import type { Koerper } from './ratQueenPose';

const SAMT = hex('#8a2c48');
const SAMT_D = hex('#260b1d');
const SAMT_H = hex('#cf6f84');
const FUTTER = hex('#6b4a34');
const FUTTER_H = hex('#a97f52');

/** Falten: Lage am Saum (0 = Nacken, 1 = Kreuz), Tiefe, wie weit oben sie beginnt. */
const FALTEN: [number, number, number][] = [[0.09, 0.8, 0.3], [0.28, 1, 0.12], [0.48, 0.85, 0.06], [0.68, 1, 0.08], [0.87, 0.85, 0.14]];
/** Saum: Lage und Länge; auf den Bahnen zwischen den Falten hängt er tief, in den Falten ist er hochgezogen, dazu zwei Risse. */
const SAUM: [number, number, number?][] = [[0, 0.8], [0.05, 0.97], [0.1, 0.93], [0.19, 1.1], [0.27, 1.02], [0.31, 0.84, 1], [0.36, 1.03], [0.43, 1.07], [0.5, 0.94], [0.58, 1.09], [0.64, 1.05], [0.69, 0.82, 1], [0.74, 1.01], [0.81, 1.08], [0.9, 0.95], [1, 1.02]];

type Tuch = (q: number, t: number) => P2;
/** Punkt auf dem Tuch: q 0 = Nacken bis 1 = Kreuz, t 0 = Rückenlinie bis 1 = Saum an der Flanke. */
function tuch(k: Koerper): Tuch {
  const { haut: H, h } = k, s = Math.sin((h.schw * Math.PI) / 180);
  return (q, t) => {
    const [x, y] = H(mix(0.93, 0.32 - 0.2 * t, q), mix(-1.06, 0.36 + 0.1 * Math.sin(Math.PI * q) - 0.2 * q, t)), los = t * t, weht = h.weh * los * (0.6 + 0.55 * q + 0.22 * Math.sin(q * 8));
    return [x - s * 150 * los * (0.4 + q) + weht, y - Math.abs(weht) * 0.34 - Math.abs(s) * 40 * los];
  };
}

/** Schlagschatten des Tuchs auf dem Fell darunter. */
function schlagschatten(b: Fellblatt, rand: P2[], [dx, dy]: P2, r: number, k: number): void {
  const m = b.maske(rand.map(([x, y]) => [x + dx, y + dy]), r * b.S * 3), B = weichmaske(m, r * b.S);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const i = (y + m.y0) * b.w + x + m.x0, f = 1 - k * klemme(B[y * m.w + x] * 1.25);
    for (let c = 0; c < 3; c++) b.alb[i * 3 + c] *= f;
    b.lk[i] *= f;
  }
}

/** Eine Falte: dunkle Kehle, daneben zur Lichtseite der helle Rücken. Unten breit, nach oben läuft sie zur Schulter hin aus. */
function falte(b: Fellblatt, U: Tuch, [q, tief, von]: [number, number, number]): void {
  const lauf = (dq: number, w: number, bis: number): Gl[] => Array.from({ length: 9 }, (_v, i) => {
    const t = mix(von, bis, i / 8), quer = mix(q * (0.5 + 0.42 * q), q, ((t - von) / (1 - von)) ** 0.8);
    return [...U(quer + dq * (0.3 + 0.7 * t), t), w * (0.16 + 0.84 * (i / 8) ** 0.8)];
  });
  b.wulst(glied(lauf(0, 26, 0.98), 2), -0.9 * tief, 18, 0).wulst(glied(lauf(-0.075, 34, 1.02), 2), 0.7 * tief, 26, 0);
  b.haar(lauf(0.012, 27, 0.97), SAMT_D, SAMT_D, { deck: 0.45 * tief, nk: 0, lk: 0.8, fein: 0.5 });
  b.haar(lauf(0, 15, 0.97), SAMT_D, SAMT_D, { deck: 0.8 * tief, nk: 0, lk: 0.6, fein: 0.6 });
  b.haar(lauf(-0.07, 17, 1), SAMT, SAMT_H, { deck: 0.6 * tief, nk: 0, fein: 0.45 });
  b.haar(lauf(-0.076, 6, 1), SAMT_H, SAMT_H, { deck: 0.6 * tief, nk: 0.2, fein: 0.5 });
}

export function umhang(b: Fellblatt, k: Koerper): void {
  const U = tuch(k), o = U(0.5, 0.4), unten = (dt: number, dq = 0): Pt[] => SAUM.map(([q, t, e]) => [...U(klemme(q + dq), t + dt), e] as Pt);
  const oben = Array.from({ length: 13 }, (_v, i) => U(1 - i / 12, 0)), hinten = Array.from({ length: 5 }, (_v, i) => U(1 + (i % 2 ? 0.05 : 0), 0.86 * (1 - (i + 0.5) / 5)));
  const rand = (dt: number): P2[] => [...oben, ...kurve(unten(dt), false, 5), ...hinten];
  schlagschatten(b, rand(0), [10, 46], 24, 0.72);
  // Futter: schaut unter der Kante hervor und gibt dem Tuch Dicke
  b.form(rand(0.045), { f: mix3(FUTTER, SAMT_D, 0.55), rund: 12, ao: 0, lk: 0.7 });
  b.form(rand(0), {
    f: (x, y) => {
      const n = fbm((x - o[0]) / 120 + 30, (y - o[1]) / 90 + 30, 2, 6), hoch = klemme(0.62 - (y - o[1]) / 620);
      return mix3(SAMT_D, SAMT, klemme(0.42 + 0.5 * hoch + 0.3 * (n - 0.5)));
    }, rund: 60, ao: 0, win: k.win(0.65) + Math.PI / 2,
  });
  for (const f of FALTEN) falte(b, U, f);
  // Umgeschlagene Kante: heller Wulst mit abgewetzter Borte
  const kante = kurve(unten(-0.035), false, 5), breit = (i: number) => 13 + 5 * Math.sin(i * 0.7);
  b.haar(kante.map(([x, y], i): Gl => [x, y - 9, breit(i) + 6]), SAMT_D, SAMT_D, { deck: 0.7, nk: 0.2, lk: 0.7, fein: 0.5 });
  b.haar(kante.map(([x, y], i): Gl => [x, y + 3, breit(i)]), FUTTER, FUTTER, { nk: 1, fein: 0.7 });
  b.haar(kante.map(([x, y], i): Gl => [x, y - 1, breit(i) * 0.42]), FUTTER_H, FUTTER_H, { deck: 0.9, nk: 0.6, fein: 0.8, glanz: 0.3 });
  // Mottenloch, durch das Fell schaut
  const [x, y] = U(0.62, 0.55);
  b.form(kurve([[x - 17, y], [x, y - 24], [x + 18, y - 3], [x + 4, y + 21]]), { f: FELL_D, rund: 5, ao: 0, lk: 0.6 });
  b.haar([[x - 17, y + 3, 3], [x + 4, y + 23, 5], [x + 18, y - 2, 3]], SAMT_H, undefined, { nk: 0.7 });
}
