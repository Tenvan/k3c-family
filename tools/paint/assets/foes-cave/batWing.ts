// Flügel der Fledermaus: Flughaut zwischen Fingern, am Leib dunkel, zum Saum dünn und vom Licht durchschienen, mit Adern und Rissen.
import { fbm, glied, hex, klemme, kurve, mix3, zufall, type Gl, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { strecke, zwischen, type P2 } from '../foes/rig';
import type { Farbe } from '../foes/tones';
import type { Fluegel } from './batPose';

const HAUT = hex('#84535f');
const HAUT_D = hex('#3a2531');
const UNTEN = hex('#a3646a');
const DUENN = hex('#9cc4c8');
const FINGER = hex('#e3cdbd');
const FINGER_D = hex('#7b6068');
const KLAUE = hex('#cfc3a2');

/** Saum von der Flügelspitze bis zum Fuß: zwischen den Fingern eingezogen, zwei Risse. Liegen die Finger eng beisammen, reicht die Haut fast bis an die Spitzen, sonst blieben nur blanke Stacheln. */
function saum(f: Fluegel): Pt[] {
  const ecken = [...f.spitzen, f.fuss], o: Pt[] = [];
  for (let i = 0; i < ecken.length - 1; i++) {
    const a = ecken[i], b = ecken[i + 1], zug = i === ecken.length - 2 ? f.ellbogen : f.gelenk, offen = klemme((1.8 * Math.hypot(a[0] - b[0], a[1] - b[1])) / Math.max(1, Math.hypot(a[0] - zug[0], a[1] - zug[1])), 0.15, 1), tief = [0.2, 0.24, 0.24, 0.2][i] * offen;
    const punkt = (t: number, k: number): P2 => zwischen(zwischen(a, b, t), zug, k * 4 * t * (1 - t));
    o.push([...a, 1], [...punkt(0.25, tief)]);
    if (i === 1 || i === 3) o.push([...punkt(0.44, tief), 1], [...punkt(0.5, tief + 0.17 * offen), 1], [...punkt(0.57, tief * 0.92), 1]);
    else o.push([...punkt(0.5, tief)]);
    o.push([...punkt(0.76, tief)]);
  }
  return o;
}

/** Farbe der Flughaut nach Abstand vom Saum. */
function flughaut(f: Fluegel, rand: P2[]): Farbe {
  const w = strecke(f.schulter, f.spitzen[1]), c = Math.cos(w), s = Math.sin(w), [ox, oy] = f.schulter, grund = f.oben ? HAUT : UNTEN;
  return (x, y) => {
    let d = 1e9;
    for (const [a, b] of rand) d = Math.min(d, Math.hypot(x - a, y - b));
    const u = (x - ox) * c + (y - oy) * s, v = -(x - ox) * s + (y - oy) * c, n = fbm(u / 34 + 40, v / 46 + 40, 3, 7), ader = klemme((Math.abs(fbm(u / 70 + 44, v / 26 + 44, 2, 9) - 0.5) - 0.015) * 18);
    const licht = klemme(1 - d / 135) ** 1.5 * (0.6 + 0.8 * n) * (0.45 + 0.55 * ader);
    return mix3(mix3(mix3(grund, HAUT_D, klemme(n * 1.7 - 0.35)), HAUT_D, 0.35 * (1 - ader)), DUENN, klemme(licht));
  };
}

/** Finger: schmaler Knochen, unter dem sich die Haut spannt. */
function finger(b: Fellblatt, von: P2, bis: P2, bogen: P2, lk: number, w: number): void {
  const m = zwischen(zwischen(von, bis, 0.52), bogen, -0.1), l: Gl[] = [[...von, w], [...m, w * 0.72], [...bis, 1.6]];
  b.wulst(glied(l.map(([x, y, q]) => [x, y, q * 1.6] as Gl)), 1, 14, 0.1);
  b.bogenhaar(l, FINGER, FINGER_D, { lk: Math.min(1, lk * 1.15), nk: 0.7, fein: 0.9, glanz: 0.2 });
}

/** Haut der Hand, Feld für Feld zwischen den Fingern: Kreuzt sich der Umriss des ganzen Flügels, bleiben so keine Löcher. */
function handhaut(b: Fellblatt, f: Fluegel, ton: Farbe, lk: number): void {
  for (let i = 0; i < 3; i++) {
    const [p, q] = [f.spitzen[i], f.spitzen[i + 1]];
    b.feinform(kurve([[...f.gelenk, 1], [...p, 1], [...zwischen(zwischen(p, q, 0.5), f.gelenk, 0.3)], [...q, 1]], true, 4), { f: ton, rund: 14, lk, ao: 0.12, aoR: 8, win: strecke(f.gelenk, p), flach: 0.85 }, 0.45);
  }
}

export function fluegel(b: Fellblatt, f: Fluegel, lk: number): void {
  const s = saum(f), rand = kurve(s, false, 5) as P2[], hinten = zwischen(f.fuss, f.schulter, 0.4), mitte = zwischen(f.schulter, f.spitzen[2], 0.5);
  const umriss: Pt[] = [[...f.schulter], [...f.ellbogen], [...f.gelenk, 1], ...s, [...f.fuss, 1], hinten];
  const ton = flughaut(f, rand);
  handhaut(b, f, ton, lk);
  b.feinform(kurve(umriss, true, 6), { f: ton, rund: 24, lk, ao: 0.35, aoR: 18, win: strecke(f.gelenk, f.spitzen[2]), flach: 0.8 }, 0.45);
  // Haut wölbt sich zwischen den Fingern
  const felder: [P2, P2, P2][] = [[f.gelenk, f.spitzen[0], f.spitzen[1]], [f.gelenk, f.spitzen[1], f.spitzen[2]], [f.gelenk, f.spitzen[2], f.spitzen[3]], [f.ellbogen, f.spitzen[3], f.fuss]];
  for (const [w, p, q] of felder) {
    const m = zwischen(p, q, 0.5), l = Math.hypot(p[0] - q[0], p[1] - q[1]);
    b.wulst(glied([[...zwischen(w, m, 0.25), l * 0.07], [...zwischen(w, m, 0.7), l * 0.16]]), f.oben ? 0.7 : -0.7, Math.max(8, l * 0.13), f.oben ? 0.1 : -0.14);
  }
  // Falten vom Ellbogen zum Leib und feine Adern
  const r = zufall(f.oben ? 71 : 72);
  for (let i = 0; i < 9; i++) {
    const q = Math.floor(r() * 3), von = zwischen(zwischen(f.gelenk, f.spitzen[q], 0.25 + 0.5 * r()), mitte, 0.04), bis = zwischen(f.spitzen[q + 1], f.gelenk, 0.25 + 0.5 * r());
    b.haar([[...von, 2.6], [...zwischen(zwischen(von, bis, 0.5), f.gelenk, 0.12 * r()), 2], [...zwischen(von, bis, 0.86), 0.6]], HAUT_D, HAUT_D, { lk, nk: 0.2, deck: 0.5 });
  }
  for (const [i, w] of [[3, 7], [2, 8], [1, 8.5], [0, 10]]) finger(b, f.gelenk, f.spitzen[i], f.spitzen[Math.min(3, i + 1)], lk, w);
  knochen(b, f, lk);
}

/** Arm des Flügels mit kurzem Fell und der Daumenkralle. */
function knochen(b: Fellblatt, f: Fluegel, lk: number): void {
  const fell: Farbe = (x, y) => mix3(FINGER, FINGER_D, klemme(fbm(x / 24 + 50, y / 24 + 50, 2, 12) * 1.8 - 0.4));
  b.feinform(glied([[...f.schulter, 30], [...zwischen(f.schulter, f.ellbogen, 0.6), 21], [...f.ellbogen, 17]]), { f: fell, rund: 16, lk, ao: 0.4, aoR: 9, win: strecke(f.schulter, f.ellbogen) });
  b.feinform(glied([[...f.ellbogen, 17], [...zwischen(f.ellbogen, f.gelenk, 0.4), 14], [...f.gelenk, 13]]), { f: fell, rund: 13, lk, ao: 0.4, aoR: 8, win: strecke(f.ellbogen, f.gelenk) });
  b.haar([[...f.gelenk, 9], [...zwischen(f.gelenk, f.daumen, 0.6), 6.5], [...f.daumen, 1]], KLAUE, KLAUE, { lk, fein: 0.7 });
}
