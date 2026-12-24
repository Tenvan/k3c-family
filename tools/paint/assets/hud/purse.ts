// Münzbeutel der Anzeige in fünf Füllungen, von schlaff und leer bis prall mit überquellendem Gold, dazu die fliegende Münze.
import { Blatt, fbm, glied, hash2, hex, klemme, kurve, mix, mix3, type Bewegung, type Ebenen, type Gl, type Pt, type RGB, type Stueck } from '../../core';
import { fertig, GOLD, GOLD_D, GOLD_H, goldlauf, lage, muenze, oval, still, stueck } from './common';

const DICHTE = 3, LEDER = hex('#b0632c'), LEDER_D = hex('#5a2c18'), LEDER_H = hex('#d98a48'), INNEN = hex('#24130f');
const leder = (x: number, y: number): RGB => { const n = fbm(x / 9, y / 13, 3, 6) - 0.5; return mix3(LEDER, n > 0 ? LEDER_H : LEDER_D, klemme(Math.abs(n) * 1.7)); };

/** Füllung 0..1: wie hoch und breit der Beutel steht, wie viele Reihen Münzen herausschauen und was daneben liegt. */
interface Fuelle { t: number; reihen: number; neben: [number, number, number, number, number][] }
const STUFEN: Record<string, Fuelle> = {
  leer: { t: 0, reihen: 0, neben: [] },
  wenig: { t: 0.3, reihen: 1, neben: [] },
  halb: { t: 0.58, reihen: 2, neben: [] },
  viel: { t: 0.82, reihen: 3, neben: [[25, -0.6, 0.06, 0.36, 0.7]] },
  prall: { t: 1, reihen: 5, neben: [[-29, -1.2, 0.05, 0.36, 0.5], [30, -1, -0.08, 0.38, 0.85], [24, 1.2, 0.1, 0.34, 0.35], [-18.6, -46.6, 0.5, 0.6, 0.9]] },
};
/** Höhe des Halses über dem Boden. */
const hals = (t: number) => -(31 + 11.5 * t);

/** Der Leib: leer hängt er schlaff und schmal, voll wölbt er sich. */
function leib(b: Blatt, t: number): void {
  const h = hals(t), w = mix(17.5, 27, t), hoch = mix(0.3, 0.52, t);
  const p: Pt[] = [[-12.4, h], [-w * 0.74, h * 0.84], [-w, h * hoch], [-w * 0.99, h * 0.16], [-w * 0.62, 0.5], [0, 1.5], [w * 0.62, 0.5], [w * 0.99, h * 0.16], [w, h * hoch], [w * 0.74, h * 0.84], [12.4, h]];
  b.form(kurve(p), { f: leder, rund: 12, ao: 0.6, aoR: 4, win: (x) => 1.57 - x / 45, glanz: 0.28 });
  // Schlaff wirft er tiefe Falten, prall nur kurze unter der Kordel
  const tief = mix(1.5, 0.8, t), lang = mix(0.92, 0.45, t);
  for (const [x, k] of [[-9.4, -1], [-4.4, 1], [0.6, -1], [5.4, 1], [9.8, -1]]) {
    const f: Gl[] = [[x, h + 1, 0.7], [x * 1.45, h * (1 - 0.36 * lang), 1.7], [x * 1.7, h * (1 - 0.86 * lang), 0.5]];
    b.wulst(glied(f), k * tief, 1.8, k > 0 ? 0.16 : -0.32);
  }
  if (t < 0.2) for (const s of [-1, 1]) b.wulst(glied([[s * 15, h * 0.42, 0.5], [s * 7, h * 0.3, 1.6], [s * 1, h * 0.36, 0.5]]), -1.2, 1.7, -0.3);
}

/** Geprägte Krone vorn auf dem Leder. */
function wappen(b: Blatt, t: number): void {
  const l = lage(0, hals(t) * 0.42, 0, mix(1.35, 1.9, t)), krone: Pt[] = [[-5.6, 4.2, 1], [-6.8, -3.6, 1], [-2.9, 0, 1], [0, -6, 1], [2.9, 0, 1], [6.8, -3.6, 1], [5.6, 4.2, 1]];
  b.form(kurve(l.pt(krone), true, 3), { f: goldlauf(l.p(0, -6)[1], l.p(0, 5)[1]), rund: 2.2, ao: 0.7, aoR: 1.8, glanz: 1 });
  b.strich(l.gl([[-4.9, 2.6, 0.42], [4.9, 2.6, 0.42]]), GOLD_D);
  for (const [u, v] of [[-6.8, -4.2], [0, -6.7], [6.8, -4.2]]) b.form(oval(...l.p(u, v), 1.9, 1.9), { f: GOLD_H, rund: 1.4, ao: 0.4, aoR: 0.8, glanz: 1 });
}

/** Münzen im offenen Rand: Reihen von hinten oben nach vorn unten, jede breiter als die davor. */
function haufen(b: Blatt, y: number, reihen: number): void {
  for (let r = 0, nr = 1; r < reihen; r++) {
    const vorn = reihen - 1 - r, n = Math.max(1, 5 - vorn), breit = 13 * ((n - 1) / 4);
    for (let i = 0; i < n; i++, nr++) {
      // Von außen nach innen, damit die mittleren vorn liegen
      const k = i % 2 ? n - 1 - (i >> 1) : i >> 1, x = (k / Math.max(1, n - 1)) * 2 * breit - breit + (hash2(nr, 3) - 0.5) * 3;
      muenze(b, x, y - vorn * 3.7 + Math.abs(x) * 0.16 - 1.6 * hash2(nr, 9), 6, 0.52 + 0.36 * hash2(nr, 5), (hash2(nr, 4) - 0.5) * 1.1, 0.55 + 0.45 * hash2(nr, 6), 0.34);
    }
  }
}

function beutel({ t, reihen, neben }: Fuelle): Ebenen {
  const b = new Blatt(88, 92, 9, -44, -80), h = hals(t), o = h - 9.4;
  b.form(kurve([[-18.6, o + 0.6, 1], [-11, o - 4.8], [0, o - 6.8], [11, o - 5], [18.6, o + 0.6, 1], [13, h - 2], [-13, h - 2]]), { f: (x, y) => mix3(leder(x, y), INNEN, 0.55), rund: 3, lk: 0.7 });
  b.form(oval(0, o + 1.6, 16.2, 6.2), { f: INNEN, rund: 3, flach: -1, ao: 0, lk: 0.5 });
  haufen(b, o + 2.6, reihen);
  leib(b, t);
  // Kragen über der Kordel, nach außen geschlagen
  b.form(kurve([[-13, h, 1], [-17, h - 4.2], [-21, h - 9, 1], [-14.4, h - 6.4], [-8, h - 4.2], [0, h - 5.4], [8, h - 4], [14.4, h - 6.6], [21, h - 9.2, 1], [17, h - 4.2], [13, h, 1], [0, h + 2.2]]), { f: (x, y) => mix3(leder(x, y), LEDER_H, 0.4), rund: 3, ao: 0.6, aoR: 2.4, glanz: 0.3 });
  for (const x of [-9, -3.4, 3, 8.6]) b.wulst(glied([[x * 1.25, h - 6, 0.6], [x, h, 1.1]]), x < 0 ? -1 : 1, 1.1, x < 0 ? -0.3 : 0.2);
  for (const [d, f] of [[0, GOLD], [2.6, mix3(GOLD, GOLD_D, 0.25)]] as const) b.strich([[-14, h + 0.4 + d, 1.4], [-6, h + 2.4 + d, 1.6], [6, h + 2.4 + d, 1.6], [14, h + 0.2 + d, 1.4]], f, { glanz: 1, ao: 0.5, aoR: 1.4 });
  wappen(b, t);
  for (const [x, y, w, p, k] of neben) muenze(b, x, y, 6, p, w, k);
  return fertig(b, DICHTE, [0, 0], 3.4);
}

/** Drehende Münze: zwölf Bilder um die Hochachse, das Licht läuft über den Rand. */
function drehbild(i: number, n: number): Ebenen {
  const b = new Blatt(40, 40, 10, -20, -20), w = (i / n) * Math.PI, c = Math.abs(Math.cos(w)), breit = Math.max(0.12, c), R = 14, s = Math.sin(w) * 2.4 * Math.sign(Math.cos(w) || 1);
  b.form(oval(-s, 0, R * breit, R), { f: hex('#8a541a'), rund: 2, ao: 0, glanz: 0.6 });
  b.form(oval(s * 0.4, 0, R * breit, R), { f: goldlauf(-R, R), rund: 3, ao: 0, glanz: 1 });
  if (c > 0.3) {
    b.form(oval(s * 0.4, 0, R * 0.72 * breit, R * 0.72), { f: hex('#c07a22'), rund: 2, flach: -1, ao: 0.2, aoR: 1, glanz: 0.5 });
    const krone: Pt[] = [[-5.6, 4.2, 1], [-6.6, -4, 1], [-2.9, -0.2, 1], [0, -6.2, 1], [2.9, -0.2, 1], [6.6, -4, 1], [5.6, 4.2, 1]];
    b.form(kurve(krone.map(([u, v, e]): Pt => [s * 0.4 + u * breit, v + 0.8, e]), true, 3), { f: GOLD_H, rund: 1.6, ao: 0.6, aoR: 1.2, glanz: 1 });
  }
  return fertig(b, DICHTE, [0, 0], 2, 0.5);
}

const stufe = (f: Fuelle): Bewegung => still(() => beutel(f), { mund: [0, hals(f.t) - 7 - f.reihen * 3] });
export const beutelstuecke: Stueck[] = [
  stueck('beutel', DICHTE, Object.fromEntries(Object.entries(STUFEN).map(([n, f]) => [n, stufe(f)]))),
  stueck('muenze', DICHTE, { dreht: { frames: 12, fps: 18, male: drehbild } }),
];
