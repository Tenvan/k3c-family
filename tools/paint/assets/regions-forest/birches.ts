// Birkenhain: weiße Stämme mit schwarzen Narben, viel feines Geäst, dahinter sanfte Hügel um einen hellen See.
import { blattstriche, fbm, glatt, klemme, zufall, type Ebenen, type Stueck } from '../../core';
import { fernbaum } from '../landscape/farTrees';
import { Tonbild } from '../landscape/toneImage';
import { fertig, GEH, hoeheAuf, kante, panorama, S, stuecke, WEIT, zeile } from '../shared/region/panorama';
import { BAUM, fern as dunstig, stamm, type Stamm } from '../shared/region/trees';
import { wasser } from '../shared/region/water';

const gegend = stuecke('gegend-wald');

function see(): Ebenen {
  const ufer = kante(520, [[300, 420, -70], [900, 300, -24], [1500, 260, -92], [2060, 330, -40], [2600, 260, -84]], 16, 5101);
  const b = panorama({
    seed: 5103, boden: ufer, tiefe: 0.5, ruhe: 0.5, moos: 0.6, strich: 0.4, bruch: 0, dunst: (_x, y) => 0.34 + 0.34 * glatt(400, 540, y),
    mehr: (R) => { for (let y = zeile(546); y < R.hoch; y++) R.a.fill(0, y * R.w, (y + 1) * R.w); },
  });
  const r = zufall(5104);
  for (let reihe = 0; reihe < 3; reihe++) for (let x = 0; x < WEIT; x += 13 + r() * 20) {
    if (fbm(x / 120, reihe, 2, 5105) < 0.42) continue;
    fernbaum(b, x * S, zeile(hoeheAuf(ufer, x) + 8 + reihe * 16), 12 + 12 * r() + reihe * 3, dunstig(0.44 - reihe * 0.08, 0.7, 0.06), Math.floor(x) + reihe);
  }
  wasser(b, 544, 5106, 1.5, (y) => 0.62 - 0.3 * glatt(544, 640, y));
  return fertig(b);
}

/** Eine Birke des Hains: Fuß in Bildpunkten, Höhe, halbe Dicke, Dunst; `neig` = Versatz der Spitze. */
interface Birke { x: number; y: number; h: number; dick: number; dunst: number; neig: number; seed: number }

const hainboden = () => kante(596, [[500, 380, -20], [1700, 420, -28], [2500, 260, -14]], 10, 5131);

/** Die Bäume des Hains, hinten zuerst: Stämme und Kronen liegen auf zwei Blättern und müssen zusammenpassen. */
function baeume(): Birke[] {
  const boden = hainboden(), r = zufall(5134), alle: Birke[] = [];
  for (let i = 0; i < 46; i++) {
    const x = ((i + r() * 0.9) / 46) * WEIT, h = 82 + 78 * r(), nah = r(), neig = (r() - 0.5) * h * 0.16;
    if (fbm(x / 190, 3, 2, 5135) < 0.4) continue;
    alle.push({ x: x * S, y: zeile(hoeheAuf(boden, x)) + 4, h, dick: (1.5 + 0.8 * nah) * (h / 110), dunst: 0.34 - 0.2 * nah, neig, seed: 5140 + i * 40 });
  }
  return alle.sort((a, b) => b.dunst - a.dunst);
}

/** Punkt auf dem Stamm bei der Höhe t (0 Boden, 1 Spitze). */
const auf = (q: Birke, t: number): [number, number] => [q.x + q.neig * t ** 1.5, q.y - q.h * t];

/** Äste einer Birke: Ansatz und Spitze; sie steigen auf und tragen je einen Ballen der Krone. */
function aeste(q: Birke): [ansatz: [number, number], spitze: [number, number], t: number][] {
  const r = zufall(q.seed + 7);
  return Array.from({ length: 9 }, (_v, i) => {
    const t = 0.36 + 0.54 * ((i + r() * 0.7) / 9), s = i % 2 ? 1 : -1, l = q.h * (0.2 - 0.19 * Math.max(0, t - 0.5)) * (0.55 + 0.7 * r()), [x, y] = auf(q, t);
    return [[x, y], [x + s * l, y - l * (0.6 + 0.4 * r())], t];
  });
}

/** Nur die Stämme samt Geäst. Sie liegen auf eigenem Blatt, weil Rinde und Laub verschiedene Farbreihen brauchen: Am hellen Ende der
 *  Laubreihe steht Sonnengelb, eine Birke ist aber hellgrau. */
function staemme(): Ebenen {
  const b = new Tonbild(WEIT * S, zeile(GEH + 14), true);
  for (const q of baeume()) {
    const r = zufall(q.seed), f = dunstig(q.dunst, 1);
    for (const [[x, y], [X, Y]] of aeste(q)) {
      b.zug([[x, y, q.dick * 0.5], [(x + X) / 2, (y + Y) / 2 + 1, q.dick * 0.34], [X, Y, 0.3]], () => f(0.4, Math.sign(X - x) * 0.25));
    }
    b.zug([[...auf(q, 0), q.dick * 1.25], [...auf(q, 0.08), q.dick], [...auf(q, 0.5), q.dick * 0.78], [...auf(q, 1), 0.4]], (t) => f(0.69 - 0.14 * t, 0.12));
    for (let i = 0; i < 9; i++) {
      const [x, y] = auf(q, 0.04 + 0.6 * r());
      b.strich(x + (r() - 0.5) * q.dick, y, 0.1, q.dick * (0.5 + 0.5 * r()), 0.6, f(0.24, 0), 0.75, q.seed + i, { form: 1, sperre: true });
    }
  }
  return fertig(b);
}

/** Zusammenhängende Krone: ein Kern um den oberen Stamm und je Ast ein Ballen; das Licht folgt der ganzen Krone, nicht dem Ballen. */
function krone(b: Tonbild, q: Birke): void {
  const f = dunstig(q.dunst, 0.8, 0.04), [mx, my] = auf(q, 0.7), W = q.h * 0.26, H = q.h * 0.36;
  const kern = [0.5, 0.64, 0.78, 0.92].map((t, i): Ballen => [...auf(q, t), q.h * [0.07, 0.11, 0.1, 0.06][i], q.h * 0.1]);
  const rand = aeste(q).map(([, [x, y], t]): Ballen => [x, y, q.h * (0.12 - 0.05 * t), q.h * 0.075]);
  for (const [i, ballen] of [...rand, ...kern].entries()) for (const s of blattstriche(ballen, 20 + q.h * 0.42, Math.max(1.5, q.h * 0.02), q.seed + i * 31, 0.9)) {
    const ux = klemme((s.x - mx) / W, -1, 1), uy = klemme((s.y - my) / H, -1, 1), ton = klemme(0.3 + (s.grund - 0.34) * 0.5 - uy * 0.17 - s.uy * 0.08 + s.rest);
    b.strich(s.x, s.y, s.win, s.l, s.b, f(ton, ux * 0.6 + s.ux * 0.2), 0.95, s.seed, { form: 1, var: 0.18, trocken: 0.3 });
  }
}
type Ballen = [number, number, number, number];

/** Vorn eine lichte Reihe Birken: Boden und Kronen, die Stämme stehen dahinter (`staemme`). */
function hain(): Ebenen {
  const b = panorama({ seed: 5133, boden: hainboden(), tiefe: 0.6, ruhe: 0.5, moos: 0.8, strich: 0.5, bruch: 0, dunst: (_x, y) => 0.16 + 0.2 * glatt(520, 620, y) });
  for (const q of baeume()) krone(b, q);
  return fertig(b);
}

const STAEMME: Stamm[] = [
  { b: 17, neig: 30, seed: 5301, rinde: 'birke', aeste: [[0.42, -1, 120], [0.52, 1, 170], [0.62, -1, 210], [0.7, 1, 190], [0.78, -1, 170]] },
  { b: 21, neig: -36, seed: 5312, rinde: 'birke', aeste: [[0.36, 1, 100], [0.5, -1, 200], [0.58, 1, 220], [0.68, -1, 200], [0.76, 1, 180]] },
  { b: 14, neig: 54, seed: 5323, rinde: 'birke', aeste: [[0.48, 1, 130], [0.56, -1, 180], [0.66, 1, 170], [0.74, -1, 190]] },
];
const DUENN: Stamm[] = [{ b: 9, neig: 18, seed: 5341, rinde: 'birke', aeste: [[0.5, -1, 110], [0.62, 1, 130], [0.7, -1, 120]] }, { b: 11, neig: -26, seed: 5352, rinde: 'birke', aeste: [[0.44, 1, 90], [0.58, -1, 140], [0.7, 1, 120]] }];

export const birken: Stueck[] = [
  gegend('birken-fern', see), gegend('birken-staemme', staemme), gegend('birken-nah', hain),
  ...STAEMME.map((q, i) => gegend(`birke-${i + 1}`, () => stamm(q), BAUM)), ...DUENN.map((q, i) => gegend(`birke-duenn-${i + 1}`, () => stamm(q), BAUM)),
];
