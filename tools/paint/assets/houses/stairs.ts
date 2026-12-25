// Treppen zwischen den Tiefen: für beide Richtungen dasselbe bemooste Steintor; innen sinken Stufen in einen Schacht im Boden, oder sie steigen hinauf. Dahinter ist nur Dunkel, das Ziel bleibt verborgen; Stein und Schmuck gehören zu der Ebene, in der das Tor steht.
import { fbm, glied, hex, klemme, kurve, mix3, zufall, type RGB } from '../../core';
import { efeu, fussgras } from '../shared/build/greenery';
import { HOLZ, stimme, STUFEN, type Stoff } from '../shared/build/materials';
import { laterne, kragarm } from './openings';
import { Haus, type Zug } from './sheet';
import { balken } from './timber';
import { fleckig, moosig } from './tones';
import { bogensteine, kante, mauer, mauerfeld } from './walls';

export type Ebene = 'wald' | 'cave' | 'mine' | 'ironhold' | 'crystal';

/** Schein der Fackeln und der Laterne auf Stufen und Gewölbe. */
const SCHEIN: RGB = [0.5, 0.36, 0.2];

/** Öffnung des Tors: halbe Breite und Höhe des Bogenansatzes. */
const R = 43;
const Y = -60;

const mal = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
const bogen = (r: number, y: number): Zug => kurve([[-r, 3, 1], [-r, y], [0, y - r], [r, y], [r, 3, 1]], true, 10);
/** Schatten am Ende der Treppe. */
function dunkel(h: Haus, oben: number, unten: number, halb: number): void {
  const b = halb * 1.12;
  h.form(kurve([[-b, unten + 2, 1], [-b, oben + halb], [0, oben - 4], [b, oben + halb], [b, unten + 2, 1]], true, 8), { f: [0.025, 0.028, 0.034], rund: 2, ao: 0 });
}

const fels = (g: string, d: string, h: string): Stoff => ({ ...STUFEN[2], moosig: 0, mauer: { g: hex(g), d: hex(d), h: hex(h) } });

/** Ein Tor gehört zu der Ebene, in der es steht: Stein, Bewuchs und Schmuck. */
interface Ort { st: Stoff; efeu: boolean; gras: boolean; schmuck?: (h: Haus) => void }
const ORTE: Record<Ebene, Ort> = {
  wald: { st: { ...STUFEN[2], moosig: 0.6 }, efeu: true, gras: true },
  cave: { st: { ...fels('#66787a', '#37474c', '#93a5a2'), moosig: 0.8 }, efeu: true, gras: true, schmuck: pilze },
  mine: { st: fels('#86694a', '#4a3524', '#b08d64'), efeu: false, gras: false, schmuck: stuetzen },
  ironhold: { st: { ...STUFEN[4], moosig: 0 }, efeu: false, gras: false, schmuck: baender },
  crystal: { st: fels('#4c6288', '#25324f', '#86a4c8'), efeu: false, gras: false, schmuck: kristalle },
};

/** Findling oder Mauerrest am Fuß. */
function brocken(h: Haus, ST: Stoff, [x, y, b, hoch, s]: [number, number, number, number, number]): void {
  const r = zufall(s), k = () => (r() - 0.5) * b * 0.12;
  h.form(kurve([[x - b / 2 + k(), y + 2], [x - b * 0.44 + k(), y - hoch * 0.6], [x - b * 0.12 + k(), y - hoch], [x + b * 0.26 + k(), y - hoch * 0.92], [x + b / 2 + k(), y - hoch * 0.4], [x + b * 0.46, y + 2]], true, 6), { f: moosig(fleckig(ST.mauer, s, 11, 1), s, 40, ST.moosig), rund: Math.min(b, hoch) * 0.4, ao: 0.55, aoR: 4, win: 0.3 });
  h.wulst(glied([[x - b * 0.1, y - hoch * 0.9, 0.5], [x + b * 0.06, y - hoch * 0.4, 0.8], [x - b * 0.02, y, 0.3]]), -0.8, 1, -0.4);
}

/** Trittstufe: vorn die Kante bei `y`, hinten bei `y1`; `f` färbt je Punkt. */
interface Stufe { w: number; w1: number; y: number; y1: number; lk: number; rund: number }
function stufe(h: Haus, s: Stufe, f: (x: number, y: number) => RGB): Haus {
  return h.form(kurve([[-s.w, s.y, 1], [-s.w1, s.y1, 1], [s.w1, s.y1, 1], [s.w, s.y, 1]], true, 3), { f, rund: s.rund, ao: 0.6, aoR: 3, lk: s.lk, win: 0 });
}

/** Fackel an der Gewölbewand; `k` verkleinert sie mit der Entfernung. */
function fackel(h: Haus, x: number, y: number, k: number): void {
  const g = 3.6 * k;
  h.form(kurve([[x - g * 0.6, y + g, 1], [x - g * 0.8, y - g * 0.4], [x, y - g * 2.1], [x + g * 0.8, y - g * 0.4], [x + g * 0.6, y + g, 1]], true, 6), { f: [0.9, 0.55, 0.2], rund: 1, ao: 0 });
  h.leuchte((_x, v) => mix3([1, 0.42, 0.1], [1, 0.86, 0.5], klemme((v - y + g) / (g * 1.6))), 1);
  h.licht(x, y, 30 * k, 0.5 * k);
}

/** Sicht von leicht oben: Augenlinie `h`, `z` nach hinten, `t` Tiefe unter dem Boden. */
interface Sicht { h: number; vorn: number }
const sy = (s: Sicht, z: number, t: number): number => s.h + ((s.vorn - s.h) * (1 + t)) / (1 + z);

/** Stufen, die nach hinten in den Boden sinken: heller Rand hinten, dahinter der Schatten der nächsten. */
function sinken(h: Haus, ST: Stoff, s: Sicht, o: { n: number; dz: number; dt: number; w: number; dunkel: number }): void {
  for (let i = o.n - 1; i >= 0; i--) {
    const z = i * o.dz, z1 = z + o.dz, y = sy(s, z, i * o.dt), y1 = sy(s, z1, i * o.dt), w = o.w / (1 + z), w1 = o.w / (1 + z1), k = 1.05 * (1 - i / o.n) ** o.dunkel;
    const yv = sy(s, z1, (i + 1) * o.dt), band = Math.max(1.6, (yv - y1) * 0.6);
    if (i < o.n - 1) stufe(h, { w: w1, w1: w1 * 0.97, y: y1 + 0.5, y1: y1 - band, lk: 0.1, rund: 1 }, () => [0.02, 0.022, 0.028]);
    stufe(h, { w, w1, y, y1, lk: 0.5 + 0.5 * k, rund: 1.2 }, (a, b) => mal(moosig(fleckig(ST.mauer, 5 + i, 9, 0.9), i, 20, ST.moosig * 0.6)(a, b), k * 0.72)).neige(0, -0.3);
    stufe(h, { w: w1 + 0.7, w1: w1 + 0.4, y: y1 + 2.1 / (1 + z), y1: y1 - 0.5, lk: 0.8, rund: 0.8 }, (a, b) => mix3(mal(stimme(ST.mauer, 0.5 + fbm(a / 11, b / 9, 2, 9 + i) * 0.5), k * 1.15), SCHEIN, 0.12)).neige(0, -0.45);
  }
}

/** Hinab: Schacht im Boden, so breit wie das Tor; Stufen sinken zwischen gemauerten Wangen ins Dunkle. */
function abstieg(h: Haus, ST: Stoff): void {
  const s: Sicht = { h: -140, vorn: 2.5 }, n = 8, dz = 0.1, dt = 0.045, w = R - 8, zm = n * dz, we = w / (1 + zm), rand = sy(s, zm, 0), grund = sy(s, zm, zm / dz * dt);
  h.form(bogen(R - 1, Y), { f: (x, y) => mix3(mal(fleckig(ST.mauer, 41, 8, 1)(x, y), 0.3 * klemme((-y - 40) / 46) + 0.05), SCHEIN, 0.05), rund: 6, lk: 0.4, ao: 0.8, aoR: 8 });
  h.form([[-w, 3], [-we, rand], [we, rand], [w, 3]], { f: [0.022, 0.025, 0.03], rund: 1, ao: 0 });
  for (const q of [-1, 1]) h.form([[q * w, 3], [q * we, rand], [q * we, grund], [q * w * 0.97, 3]], { f: (x, y) => { const u = klemme((w - Math.abs(x)) / (w - we)); return mal(fleckig(ST.mauer, 51 + q, 7, 1.2)(x, y), 0.8 * (1 - u) ** 1.2 + 0.05); }, rund: 1, lk: 0.7, ao: 0.4, aoR: 3 });
  sinken(h, ST, s, { n, dz, dt, w: w - 0.5, dunkel: 0.75 });
  for (const q of [-1, 1]) h.form([[q * (w - 0.5), 3], [q * (we - 0.5), rand - 1], [q * (we + 4), rand - 1], [q * (w + 9), 3]], { f: (x, y) => mal(moosig(fleckig(ST.mauer, 50 + q, 6, 1), 50, 30, ST.moosig * 0.7)(x, y), (0.9 + y * 0.005) * ((-y + 60) % 10.5 < 1.6 ? 0.45 : 1)), rund: 2.4, lk: 1, ao: 0.7, aoR: 3 });
  h.form([[-we - 3, rand - 5], [we + 3, rand - 5], [we + 3, rand + 1], [-we - 3, rand + 1]], { f: (x, y) => mal(fleckig(ST.mauer, 55, 6, 1)(x, y), (x + 60) % 12 < 1.6 ? 0.25 : 0.5), rund: 1.6, lk: 0.9, ao: 0.6, aoR: 3 });
  for (const [z, k] of [[0.16, 1], [0.42, 0.75], [0.68, 0.55]]) for (const q of [-1, 1]) fackel(h, (q * w * 0.93) / (1 + z), sy(s, z, 0) + 6 * k, k * 0.95);
}

/** Hinauf: Stufe über Stufe ins Dunkle oben im Bogen. */
function aufstieg(h: Haus, ST: Stoff): void {
  const n = 9, oben = Y - 4, hoch = (u: number) => 3 + (oben - 3) * u ** 0.9, breit = (u: number) => R * (1 - 0.43 * u), b = R * 0.56;
  h.form(kurve([[-b, oben + 4, 1], [-b, Y - 8], [0, Y - R * 0.82], [b, Y - 8], [b, oben + 4, 1]], true, 8), { f: [0.16, 0.17, 0.15], rund: 2, ao: 0.5, aoR: 4 });
  dunkel(h, Y - R * 0.8, oben + 3, b * 0.94);
  for (let i = n - 1; i >= 0; i--) {
    const u = i / n, w = breit(u), w1 = breit((i + 1) / n), y1 = hoch((i + 1) / n), k = 0.72 + 0.5 * u;
    stufe(h, { w, w1: w, y: hoch(u), y1: y1 + 1.6, lk: 0.6, rund: 1.6 }, (x, y) => mal(moosig(fleckig(ST.mauer, 5 + i, 9, 0.9), i, 20, ST.moosig * 0.6)(x, y), k * 0.55));
    stufe(h, { w: w + 0.6, w1, y: y1 + 2.6, y1: y1 - 1.2, lk: 1, rund: 1.4 }, (x, y) => mix3(mal(stimme(ST.mauer, 0.35 + fbm(x / 11, y / 9, 2, 9 + i) * 0.5), k), SCHEIN, 0.05 + 0.25 * u)).neige(0, -0.45);
    h.leuchte((x) => mal(SCHEIN, (0.01 + 0.2 * u ** 2) * klemme(1.15 - Math.abs(x) / w)), 0.8);
  }
  for (const q of [-1, 1]) h.strich([[q * (R - 3), -30, 1.8], [q * R * 0.72, -58, 1.5], [q * b, -78, 1]], [0.62, 0.53, 0.4], { ao: 0.5, aoR: 2 });
}

/** Höhle: Leuchtpilze am Fuß. */
function pilze(h: Haus): void {
  for (const [x, y, g] of [[-60, 2, 1], [-52, 3, 0.7], [60, 2, 0.85]]) {
    h.strich([[x, y, 1.2 * g], [x + 0.6, y - 9 * g, 1 * g]], [0.5, 0.62, 0.58]);
    h.form(kurve([[x - 6 * g, y - 8 * g], [x, y - 14 * g], [x + 6 * g, y - 8 * g], [x, y - 6.5 * g]], true, 6), { f: [0.2, 0.6, 0.56], rund: 2 }).leuchte([0.16, 0.62, 0.56], 0.85);
    h.licht(x, y - 9 * g, 26 * g, 0.35, undefined, [0.3, 1, 0.9]);
  }
}

/** Mine: Türstock aus Balken vor dem Bogen. */
function stuetzen(h: Haus): void {
  for (const q of [-1, 1]) balken(h, [q * 57, 3, q * 54, -98], 5.5, 60 + q, HOLZ);
  balken(h, [-72, -101, 72, -99], 6.5, 64, HOLZ);
  for (const q of [-1, 1]) balken(h, [q * 54, -76, q * 36, -97], 3.4, 66 + q, HOLZ);
}

/** Eisenstollen: genietete Bänder um den Bogen. */
function baender(h: Haus): void {
  for (const y of [-14, -44]) for (const q of [-1, 1]) {
    kante(h, [q * (R + 1), y, q * (R + 15), y], 3, STUFEN[4]);
    for (const d of [4, 12]) h.form(kurve([[q * (R + d) - 1.2, y], [q * (R + d), y - 1.2], [q * (R + d) + 1.2, y], [q * (R + d), y + 1.2]], true, 5), { f: [0.72, 0.76, 0.8], rund: 1, glanz: 0.6 });
  }
}

/** Kristallhöhle: Kristalle wachsen aus dem Fuß. */
function kristalle(h: Haus): void {
  for (const [x, l, w, n] of [[-78, 44, 7, -9], [-66, 30, 5, 5], [74, 50, 7.5, 9], [62, 26, 4.5, -4]]) {
    h.form([[x - w, 3], [x - w + n, 3 - l * 0.8], [x + n * 1.2, 3 - l], [x + w + n, 3 - l * 0.76], [x + w, 3]], { f: [0.34, 0.62, 0.86], rund: 3, glanz: 0.6, ao: 0.5, aoR: 3 });
    h.leuchte((a, b) => mix3([0.04, 0.16, 0.34], [0.36, 0.72, 0.95], klemme((a - x + w) / (w * 2)) * klemme(-b / l + 0.25)), 0.8);
    h.licht(x + n, -l * 0.6, l, 0.3, undefined, [0.4, 0.8, 1]);
  }
}

/** Das gemeinsame Tor: Bogen in einem Hügel aus Mauerresten, `innen` malt die Treppe. */
function tor(ort: Ebene, innen: typeof aufstieg, grund: RGB): Haus {
  const h = new Haus(200, 154), { st, efeu: ranken, gras, schmuck } = ORTE[ort];
  mauer(h, [[-84, 3, 1], [-80, -44], [-70, -86], [-46, -118], [-20, -131], [16, -133], [45, -121], [70, -90], [79, -52], [86, 3, 1]], { x0: -86, x1: 88, y0: -134, y1: 3 }, st, 3);
  h.form(bogen(R, Y), { f: grund, rund: 6, lk: 0.4, ao: 0.8, aoR: 9 });
  innen(h, st);
  bogensteine(h, [0, Y, R, 14], st, 6);
  for (const q of [-1, 1]) mauerfeld(h, { x0: q * (R + 7) - 7.5, x1: q * (R + 7) + 7.5, y0: Y, y1: 3 }, st, 8 + q);
  h.form(kurve([[-8.5, Y - R - 17, 1], [8.5, Y - R - 17, 1], [6, Y - R + 2, 1], [-6, Y - R + 2, 1]], true, 3), { f: stimme(st.mauer, 0.5), rund: 3, ao: 0.6, aoR: 3 });
  for (const b of [[-79, 3, 28, 28, 11], [78, 3, 26, 23, 13], [86, 3, 14, 11, 14]] as const) brocken(h, st, [...b]);
  if (ranken) {
    efeu(h, { x: 66, y: 2, hoch: 112, breit: 34, zug: -34, seed: 17 });
    efeu(h, { x: -58, y: -96, hoch: 34, breit: 40, zug: 26, seed: 18, n: 90 });
  }
  schmuck?.(h);
  kragarm(h, [-52, Y + 8, -66, Y - 6], STUFEN[1], 20);
  laterne(h, -64, Y - 5, STUFEN[1], 'licht', { r: 74, k: 0.9 });
  if (gras) for (const x of [-84, 42]) fussgras(h, x, x + 42, 24, 21 + (x > 0 ? 1 : 0), 10);
  return h;
}

/** Treppe hinab: `ort` ist die Ebene, in der das Tor steht. */
export function treppeRunter(ort: Ebene): Haus {
  return tor(ort, abstieg, [0.04, 0.05, 0.065]).licht(0, -26, 60, 0.24, 'tiefe', SCHEIN);
}

/** Treppe hinauf: `ort` ist die Ebene, in der das Tor steht. */
export function treppeHoch(ort: Ebene): Haus {
  return tor(ort, aufstieg, [0.3, 0.29, 0.25]).licht(0, -70, 84, 0.18, 'ziel', SCHEIN);
}
