// Der Wanderer am Feuer aus dem Vorbild: hockt, Kapuze auf, die Hände zur Glut gestreckt, das Bündel neben sich. Er atmet und wärmt die Hände.
import { type Blatt, glied, hex, kurve, type Gl, type RGB } from '../../core';
import { HAAR, HAUT, LEDER, type Paar, STIEFEL, stoff } from './cloth';
import { welle } from './gait';
import { F, G, type Abb } from './pose';

const MANTEL: Paar = [hex('#5f6a72'), hex('#2f363d')];
const TUCH: Paar = [hex('#77828a'), hex('#2f363d')];
const HOSE: Paar = [hex('#6b5138'), hex('#3a2a20')];
const DUNKEL: RGB = hex('#2f363d');
/** Vorbildmaße (Fuß bei 460, 1000) → Einheiten ab Fußpunkt. */
const fest: Abb = (x, y) => [x - 460, y - 1000];

function schuh(b: Blatt, x: number, s: number, lk: number): void {
  b.form(kurve(F([[-34, -92], [30, -96], [38, -46], [86, -22], [96, 0, 1], [-38, 0, 1]], (u, v) => fest(x + u * s, 1000 + v * s))), { f: STIEFEL, rund: 22, lk, ao: 0.25, win: 0.3 });
}

function falte(b: Blatt, zuege: Gl[][], m: Abb, k: number, r: number): void {
  zuege.forEach((p, i) => b.wulst(glied(G(p, m)), i % 2 ? -k : k, r, i % 2 ? -0.24 : 0.12));
}

function buendel(b: Blatt): void {
  b.form(kurve(F([[110, 900], [160, 838], [250, 842], [296, 900], [290, 980], [200, 1002], [116, 984]], fest)), { f: stoff([hex('#7a6a4c'), hex('#4c4030')], 50, 5), rund: 40, win: 0.4 });
  b.strich(G([[112, 922, 9], [210, 900, 9], [292, 916, 9]], fest), LEDER).strich(G([[206, 844, 8], [214, 1000, 8]], fest), LEDER);
}

function unten(b: Blatt, m: Abb, arm: Abb): void {
  b.form(glied(G([[470, 860, 70], [590, 760, 60], [610, 780, 54], [570, 900, 40], [560, 960, 34]], fest)), { f: DUNKEL, rund: 34, lk: 0.5, win: 1.2 });
  schuh(b, 580, 1, 0.5);
  b.form(glied(G([[520, 610, 50], [600, 690, 38], [712, 668, 28]], arm)), { f: DUNKEL, rund: 26, lk: 0.6, win: 0.2 });
  b.form(glied(G([[716, 666, 21], [752, 650, 17], [784, 644, 8]], arm)), { f: HAUT, rund: 12, lk: 0.7 });
  b.form(kurve(F([[430, 500], [500, 520], [560, 600], [570, 700], [606, 790], [560, 860], [500, 900], [470, 980], [400, 1002], [300, 1000], [240, 1002, 1], [252, 900], [268, 780], [300, 640], [350, 550]], m)), { f: stoff(MANTEL, 50, 5), rund: 90, win: (x) => 1.9 - (x + 60) / 500 });
  falte(b, [[[380, 560, 10], [330, 740, 20], [290, 980, 20]], [[410, 560, 8], [370, 760, 16], [340, 990, 16]], [[440, 570, 10], [430, 760, 20], [400, 980, 18]], [[470, 600, 8], [480, 740, 14], [450, 900, 14]]], m, 0.8, 16);
  b.form(glied(G([[420, 880, 66], [540, 806, 60], [574, 822, 52], [540, 920, 38], [520, 968, 34]], fest)), { f: stoff(HOSE, 50, 6), rund: 34, win: 1.1, ao: 0.5 });
  b.wulst(glied(G([[470, 850, 14], [570, 800, 16]], fest)), 0.7, 14, 0.1);
  schuh(b, 520, 1.05, 1);
}

function oben(b: Blatt, m: Abb, K: Abb, arm: Abb): void {
  b.form(glied(G([[446, 590, 62], [500, 690, 50], [540, 722, 44]], arm)), { f: stoff(MANTEL, 50, 7), rund: 34, ao: 0.6, win: 1 });
  b.form(glied(G([[530, 718, 42], [640, 700, 34], [716, 676, 30]], arm)), { f: stoff(MANTEL, 50, 8), rund: 24, ao: 0.35, win: 0.1 });
  b.wulst(glied(G([[560, 700, 9], [690, 666, 8]], arm)), 0.8, 9, 0.12);
  b.form(glied(G([[720, 674, 23], [764, 664, 19], [800, 662, 8]], arm)), { f: HAUT, rund: 12, ao: 0.3 }).strich(G([[760, 650, 8], [778, 636, 6], [786, 626, 4]], arm), HAUT);
  b.form(kurve(F([[360, 540], [440, 500], [540, 520], [578, 590], [540, 640], [450, 660], [350, 660], [300, 640], [316, 580]], m)), { f: stoff(TUCH, 40, 9), rund: 44, ao: 0.5, win: 0.5 });
  falte(b, [[[400, 540, 8], [360, 640, 12]], [[430, 540, 8], [410, 650, 10]], [[470, 540, 8], [470, 650, 12]]], m, 0.7, 12);
  b.form(kurve(F([[530, 386], [560, 420], [566, 470], [546, 520], [500, 530], [484, 460]], K)), { f: hex('#20181a'), rund: 20 });
  b.form(kurve(F([[540, 408], [560, 430], [578, 464, 1], [560, 474], [556, 510], [520, 520], [510, 440]], K)), { f: HAUT, rund: 18, lk: 0.8 });
  b.strich(G([[546, 446, 5], [560, 446, 4]], K), hex('#1d1416'), { lk: 0.7 }).strich(G([[556, 480, 14], [540, 516, 18], [530, 540, 6]], K), HAAR);
  b.form(kurve(F([[404, 420], [450, 362], [510, 350], [556, 384], [548, 408], [520, 430], [512, 480], [520, 540], [470, 566], [400, 556], [356, 586, 1], [366, 500]], K)), { f: stoff(TUCH, 40, 11), rund: 46, ao: 0.4, win: 1.9 });
  b.wulst(glied(G([[540, 392, 10], [512, 430, 10], [506, 500, 10], [516, 540, 8]], K)), 0.8, 9, 0.16).wulst(glied(G([[470, 390, 9], [440, 470, 12], [440, 550, 10]], K)), -0.6, 12, -0.18);
}

/** Phase t 0..1: ein Atemzug je Umlauf, die Hände heben und senken sich über der Glut. */
export function wanderer(b: Blatt, t: number): void {
  const a = welle(t, 1, 0.3), n = welle(t, 1, 0.62), h = welle(t, 2, 0.1);
  const hebt = (y: number) => Math.max(0, Math.min(1, (960 - y) / 420));
  const m: Abb = (x, y) => fest(x - 2.5 * a * hebt(y), y - 7 * a * hebt(y));
  const K: Abb = (x, y) => { const w = 0.035 * n, dx = x - 450, dy = y - 550; return fest(450 + dx - dy * w - 2.5 * a, 550 + dy + dx * w - 7 * a); };
  const arm: Abb = (x, y) => { const v = Math.max(0, Math.min(1, (x - 470) / 280)); return fest(x + 5 * n * v, y - 7 * a * (1 - v) + (9 * h - 5 * n) * v); };
  buendel(b);
  unten(b, m, arm);
  oben(b, m, K, arm);
}
