// Zeug des Kamels: gewebte Decke vor dem Höcker mit Streifen und langen Quasten, Holzsattel mit Goldknäufen, Halsband mit Glocke, Kopfputz mit Wollbommeln.
import { fbm, hex, klemme, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import { frac, um, type Abb, type P2 } from '../king/chain';
import { GOLD, LEDER } from '../king/measures';
import type { Figurenblatt } from '../king/sheet';
import type { Kamel } from './camelPose';
import { pendel } from './stallionTack';

const ROT = hex('#a02430');
const ROT_D = hex('#5b1020');
const TUERKIS = hex('#1f9a94');
const CREME = hex('#f0dcae');
const SAFRAN = hex('#ee9c34');

/** Wollbommel. */
function bommel(b: Figurenblatt, [x, y]: P2, r: number, f: RGB): void {
  b.form(Array.from({ length: 10 }, (_v, i): [number, number] => [x + Math.cos(i * 0.6283) * r, y + Math.sin(i * 0.6283) * r]), { f, rund: r, ao: 0.4, aoR: 5, win: 0.8 });
}
/** Lange Wollquaste in drei Farben. */
function strang(b: Figurenblatt, [x, y]: P2, l: number, schwung: number, f: RGB): void {
  for (let i = 0; i < 4; i++) {
    const v = i - 1.5;
    b.strich([[x + v * 2, y, 3.6], [x + v * 3 - schwung * 0.4, y + l * 0.5, 4.4], [x + v * 4.6 - schwung, y + l - Math.abs(v) * 4, 1.2]], mix3(f, i % 2 ? CREME : ROT_D, i % 2 ? 0.25 : 0.4));
  }
  b.strich([[x - 4, y, 4.5], [x + 4, y, 4.5]], GOLD, { glanz: 0.9 });
}

const DECKE: Pt[] = [[470, 470], [500, 434], [548, 420], [606, 418], [664, 424], [708, 440], [738, 470], [742, 560], [734, 652, 1], [600, 672], [474, 654, 1], [456, 550]];
/** Muster in Ruhelage: rote Bahn, zum Saum Streifen und Rauten. */
function gewebe(x: number, y: number): RGB {
  const v = y - 10 * Math.sin(((x - 460) / 280) * Math.PI), n = fbm(x / 40 + 3, y / 24 + 3, 3, 27), grund = mix3(ROT, ROT_D, klemme(n * 1.1 - 0.2));
  if (v > 642) return mix3(SAFRAN, ROT_D, 0.2 * n);
  if (v > 628) return mix3(TUERKIS, hex('#0c4a50'), n);
  if (v > 584) return Math.abs(frac(x / 46) - 0.5) * 44 + Math.abs(v - 606) < 17 ? mix3(CREME, SAFRAN, n * 0.6) : grund;
  if (v > 572) return mix3(TUERKIS, hex('#0c4a50'), n);
  if (v > 562) return CREME;
  return Math.abs(v - 506) < 7 ? mix3(SAFRAN, ROT, n * 0.6) : grund;
}
/** Decke liegt über dem Widerrist und schwingt unten; die Abbildung D des Königs ist genau dafür da. */
export function decke(b: Figurenblatt, k: Kamel): void {
  const { D, R, rD } = k.h;
  b.teil('schabracke').flaeche(DECKE, D, { f: (X, Y) => gewebe(...rD(X, Y)), rund: 34, ao: 0.5, win: 0.1 });
  b.falte([[520, 440, 9], [506, 640, 15]], D, 0.6, 11).falte([[584, 430, 8], [588, 650, 13]], D, -0.45, 12, -0.1).falte([[690, 440, 9], [702, 650, 14]], D, 0.6, 11);
  const farben = [SAFRAN, TUERKIS, ROT, CREME];
  for (let i = 0; i < 9; i++) strang(b, D(478 + i * 31.5, 656 + 12 * Math.sin((i / 8) * Math.PI)), 50, k.h.franse(i) * 1.6, farben[i % 4]);
  // Sattel: zwei Holzbögen mit Polster, Knäufe aus Gold
  b.teil('sattel').flaeche([[474, 398], [520, 404], [600, 414], [676, 398], [712, 384], [716, 420], [690, 446], [600, 456], [508, 450], [470, 430]], R, { f: LEDER, rund: 14, ao: 0.5 });
  b.glied([[488, 430, 9], [480, 392, 9], [472, 356, 7]], R, { f: hex('#6e4526'), rund: 8 }).glied([[706, 424, 9], [716, 384, 9], [724, 350, 7]], R, { f: hex('#6e4526'), rund: 8 });
  b.zug([[486, 402, 9.5], [483, 394, 9.5]], R, GOLD, { glanz: 0.8 }).zug([[712, 396, 9.5], [714, 388, 9.5]], R, GOLD, { glanz: 0.8 });
  b.knopf(471, 350, 11, R, GOLD).knopf(725, 344, 11, R, GOLD);
}

/** Brustgurt und Halsband; `N` = Hals. */
export function halszeug(b: Figurenblatt, k: Kamel): void {
  const { N, h } = k, band = (p: Gl[], f: RGB) => b.zug(p, N, f).zug(p.map(([x, y]): Gl => [x, y - 5, 1.8]), N, CREME).zug(p.map(([x, y]): Gl => [x, y + 5, 1.8]), N, GOLD);
  b.teil('rumpf');
  band([[730, 566, 8], [800, 612, 9], [876, 648, 9], [950, 664, 7]], ROT);
  for (const [i, x] of [764, 808, 852, 896].entries()) strang(b, N(x, mix(596, 656, i / 3)), 58, pendel(h, x), [SAFRAN, TUERKIS, CREME, TUERKIS][i]);
  band([[968, 462, 7], [1010, 482, 8], [1060, 470, 7]], TUERKIS);
  for (const x of [984, 1042]) bommel(b, N(x, 488), 9.5, ROT);
  const g = N(1014, 492), w = -pendel(h, 1014) * 0.02, G: Abb = (x, y) => um(x, y, [0, 0], g, w);
  b.form(([[-6, 0], [6, 0], [13, 22], [18, 34], [-18, 34], [-13, 22]] as P2[]).map(([x, y]) => G(x, y)), { f: GOLD, rund: 12, ao: 0.4, glanz: 1 }).strich([[...G(0, 34), 5], [...G(0, 39), 5]], LEDER);
}
/** Halfter mit Bommeln über Stirn und Backe, am Genick ein Federbusch aus Wolle. */
export function kopfputz(b: Figurenblatt, k: Kamel): void {
  const { K, h } = k;
  b.teil('pferdekopf').zug([[1026, 206, 4.5], [1034, 256, 4.5], [1050, 312, 4.5]], K, ROT).zug([[1034, 252, 4], [1090, 266, 4], [1146, 262, 4]], K, ROT).zug([[1144, 232, 4.5], [1150, 266, 4.5], [1146, 312, 4.5]], K, ROT);
  b.zug([[1036, 250, 1.2], [1090, 263, 1.2], [1146, 259, 1.2]], K, CREME).zug([[1028, 206, 4], [1060, 200, 4], [1088, 208, 4]], K, TUERKIS);
  b.knopf(1149, 264, 6.5, K, GOLD).knopf(1035, 254, 6.5, K, GOLD);
  strang(b, K(1042, 262), 50, pendel(h, 1042, 0.8), SAFRAN);
  strang(b, K(1054, 310), 40, pendel(h, 1070, 0.8), TUERKIS);
  for (const [x, y, f] of [[1040, 200, SAFRAN], [1060, 195, ROT], [1080, 200, TUERKIS]] as const) bommel(b, K(x, y), 9, f);
}
