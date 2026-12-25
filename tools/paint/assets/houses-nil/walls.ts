// Mauer der Welt Nil in fünf Stufen und die dunklere, in x kachelnde Hintergrundmauer; Höhen und Bahn wie `stronghold/walls.ts`.
import { glied, kurve, zufall, type Ebenen, type Stueck } from '../../core';
import { druse, kristall } from '../shared/build/crystals';
import { stimme } from '../shared/build/materials';
import { fenster } from '../shared/build/openings';
import { ringbild, umlauf } from '../shared/build/ring';
import { Bau } from '../shared/build/sheet';
import { balken, seilbund } from '../shared/build/timber';
import { farbband, schrift } from './columns';
import { balkenkoepfe, boeschung, fluegelsonne, hohlkehle, rundzinnen, sandfuss } from './parts';
import { PALMHOLZ, SCHILFROHR, STUFEN_NIL, type Nr } from './stuffs';

const HOEHE: Record<Nr, [number, number]> = { 1: [78, 66], 2: [97, 82], 3: [116, 100], 4: [136, 118], 5: [155, 134] };
const BAHN = 362;

/** Zaun aus Schilfbündeln zwischen Palmstämmen auf einem Lehmsockel. */
function schilfzaun(b: Bau, hoch: number): void {
  const r = zufall(31);
  for (let x = -40; x <= 40; x += 5.4) {
    const h = hoch * (0.8 + r() * 0.16);
    b.form(glied([[x, 3, 3.4], [x + (r() - 0.5) * 2, -h * 0.6, 3.5], [x + (r() - 0.5) * 4, -h, 2.2]]), { f: (X, Y) => stimme(SCHILFROHR, Math.sin(X * 2.4) * 0.45 + (r() - 0.5) * 0.02 + (Y < -h + 9 ? 0.45 : 0) - 0.1), rund: 2.6, ao: 0.5, aoR: 3 });
    for (let k = 0; k < 5; k++) b.strich([[x + (r() - 0.5) * 4, -h + 5, 0.8], [x + (r() - 0.5) * 9, -h - 4 - r() * 6, 0.25]], stimme(SCHILFROHR, 0.2 + r() * 0.6), { win: 1.5 });
  }
  boeschung(b, { x0: -42, x1: 42, oben: -30, stoff: STUFEN_NIL[1], seed: 33, anlauf: 4 });
  for (const x of [-36, 34]) balken(b, [x, 4], [x + 2, -hoch - 1], 4.6, 40 + x, { ton: PALMHOLZ });
  for (const [y, s] of [[-0.86, 3], [-0.55, 4]] as const) {
    balken(b, [-46, hoch * y], [46, hoch * y + 2], 2.6, s, { ton: PALMHOLZ, ao: 0.6 });
    for (const x of [-35, 0, 35]) seilbund(b, x, hoch * y, 4.6, s * 31 + x);
  }
}

function mauer(nr: Nr): Ebenen {
  const hoch = HOEHE[nr][0], b = new Bau(104, hoch + 6, 10), s = STUFEN_NIL[nr];
  if (nr === 1) {
    schilfzaun(b, hoch);
    sandfuss(b, -44, 44, 5);
    return b.fertig();
  }
  const zier = [0, 0, 0, 1, 12, 11][nr], kehle = nr === 2 ? 7 : 11, y = -hoch + zier + 15 + kehle + 3;
  boeschung(b, { x0: -37, x1: 37, oben: y, stoff: s, seed: 60 + nr, anlauf: 8 });
  if (nr === 2) balkenkoepfe(b, -30, 30, y + 14, 61, 3);
  if (nr > 2) farbband(b, -35, 35, y + 13, 7, s, 4);
  if (nr === 3) fluegelsonne(b, 0, y + 34, 32, s);
  if (nr === 4) for (const q of [-1, 0, 1]) b.form(kurve([[q * 24 - 9, 1, 1], [q * 24 - 8.4, -44, 1], [q * 24 + 8.4, -44, 1], [q * 24 + 9, 1, 1]], true, 3), { f: (X, Y) => stimme(s.zier, 0.2 + Math.sin(X * 0.4 + Y * 0.05) * 0.4), rund: 2.4, glanz: s.zierGlanz, ao: 0.5, aoR: 3 });
  if (nr === 4) fluegelsonne(b, 0, y + 32, 30, s);
  if (nr === 5) {
    for (const q of [-1, 1]) schrift(b, q * 27, y + 28, 6, 5.4, 3 + q);
    b.form(kurve([[-13, -18, 1], [-12, -78, 1], [0, -88], [12, -78, 1], [13, -18, 1]], true, 5), { f: stimme(s.zier, 0.1), rund: 4, glanz: 0.7, ao: 0.6, aoR: 4 });
    b.form(kurve([[-9, -21, 1], [-8.4, -75, 1], [0, -83], [8.4, -75, 1], [9, -21, 1]], true, 5), { f: stimme(s.mauer, -0.95), rund: 3, lk: 0.5 });
    kristall(b, { x: 0, y: -28, h: 46, b: 7.5, seed: 4, k: 1.1 });
    b.licht(0, -66, 60, 0.8, 'kristall', [0.4, 0.85, 1]);
    druse(b, -38, 4, 9, 24, 4, 12, 0.9);
    druse(b, 41, 4, 7, 18, 3, 15, 0.9);
  } else if (nr < 4) for (const x of nr === 2 ? [0] : [-24, 24]) fenster(b, { x, y: -22, w: 2.6, h: 15, art: 'eckig', stoff: s, licht: 0.8, kreuz: false, bank: false });
  hohlkehle(b, { x0: -37, x1: 37, y, h: kehle, stoff: s });
  rundzinnen(b, { x0: -44, x1: 44, y: y - kehle - 3, n: 4, h: 15, stoff: s, seed: 70 + nr });
  sandfuss(b, -42, 42, 8 + nr);
  return b.fertig();
}

/** Hintergrundmauer: ruhige Wand mit Nischenpfeilern, dunkler als die Mauer davor. */
function hintergrund(nr: Nr): Ebenen {
  const hoch = HOEHE[nr][1], b = new Bau(BAHN + 28, hoch + 4, 10), s = STUFEN_NIL[nr], dunkel = 0.36, n = 14, h = nr === 1 ? 11 : 13, kehle = nr < 3 ? 0 : 8, zier = [0, 0, 0, 1, 12, 11][nr], y = -hoch + zier + h + kehle + (kehle ? 3 : 0), W = BAHN * 0.75;
  boeschung(b, { x0: -W, x1: W, oben: y, stoff: s, seed: 90 + nr, dunkel, stab: false });
  for (let i = 0; i < 6; i++) umlauf((i / 6 - 0.5) * BAHN, 16, BAHN, (x) => {
    boeschung(b, { x0: x - 13, x1: x + 13, oben: y + 10, stoff: s, seed: 95 + i, anlauf: 2, dunkel: dunkel - 0.05, stab: false });
    b.dunkle([[x + 14, y + 8], [x + 20, y + 8], [x + 20, 3], [x + 14, 3]], 0.35, 4);
    if (nr === 1) balkenkoepfe(b, x - 8, x + 8, y + 19, 100 + i, 2.6);
  });
  if (kehle) for (let i = 0; i < 1; i++) hohlkehle(b, { x0: -BAHN * 0.75, x1: BAHN * 0.75, y, h: kehle, stoff: { ...s, zierGlanz: s.zierGlanz * 0.5 }, dunkel: dunkel + 0.06 });
  rundzinnen(b, { x0: -BAHN, x1: BAHN, y: y - kehle - (kehle ? 3 : 0), n: n * 2, h, stoff: { ...s, zierGlanz: s.zierGlanz * 0.5 }, seed: 80 + nr, dunkel, leuchtet: nr === 5 });
  b.jeder((k) => { b.lk[k] *= 0.8; }, 1, { x0: 0, y0: 0, w: b.w, h: b.h, d: b.a });
  return ringbild(b, BAHN);
}

const stand = (male: () => Ebenen, punkte?: Record<string, [number, number]>) => ({ frames: 1, fps: 1, ...(punkte ? { punkte: () => punkte } : {}), male });
const NAMEN = ['stand', 'stand.s2', 'stand.s3', 'stand.s4', 'stand.s5'] as const;

export const wehrmauer: Stueck = { id: 'gebaeude-nil/mauer', bewegungen: Object.fromEntries(NAMEN.map((n, i) => [n, stand(() => mauer((i + 1) as Nr), i === 4 ? { kristall: [0, -1.46] } : undefined)])) };
export const hintergrundmauer: Stueck = { id: 'gebaeude-nil/hintergrundmauer', ring: true, bewegungen: Object.fromEntries(NAMEN.map((n, i) => [n, stand(() => hintergrund((i + 1) as Nr))])) };
