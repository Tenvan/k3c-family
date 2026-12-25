// Burg der Welt Britannien: breiter normannischer Bergfried mit vier Ecktürmchen, Fachwerkhallen im Hof, Torhaus aus zwei Rundtürmen mit Giebelstube.
// Die letzte Stufe ist die Königsburg der Sage: heller Kalkstein, Fialen, Rosette und ein hoher blauer Turmhelm. Maße und Merkpunkte wie `stronghold/castle.ts`.
import { glied, MASSSTAB, type Ebenen, type Stueck } from '../../core';
import { zinnenkranz } from '../shared/build/battlements';
import { banner, wimpel } from '../shared/build/cloth';
import { druse } from '../shared/build/crystals';
import { efeu, fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { KRISTALLLICHT, stimme } from '../shared/build/materials';
import { decke, kegel } from '../shared/build/roofs';
import { Bau } from '../shared/build/sheet';
import { balken } from '../shared/build/timber';
import { burgtor, burgturm, kurtine, loch } from '../stronghold/castleParts';
import { huettenhof } from './courtyard';
import { fachwerk, fiale, giebel, kreuzfenster, masswerk, rosette, schornstein, strebe, traufdach } from './parts';
import { ART } from './stuffs';

type Steinnr = 2 | 3 | 4 | 5;
/** Höhe und Breite wie die Waldburg; Oberkanten von Bergfried, Ecktürmchen, Ecktürmen und Torhaus, dazu der Turmhelm [Kranz, Spitze]. */
interface Plan { hoch: number; breit: number; fried: number; ecke: number; tor: number; helm: [number, number] }
const PLAN: Record<Steinnr, Plan> = {
  2: { hoch: 500, breit: 640, fried: -322, ecke: -212, tor: -206, helm: [-388, -458] }, 3: { hoch: 540, breit: 650, fried: -344, ecke: -226, tor: -212, helm: [-410, -496] },
  4: { hoch: 572, breit: 664, fried: -358, ecke: -240, tor: -218, helm: [-420, -528] }, 5: { hoch: 602, breit: 680, fried: -366, ecke: -250, tor: -222, helm: [-414, -546] },
};
const MAUER = -160;

/** Schlanker Turm hinter dem Bergfried, auf Stufe 4 und 5 mit Fialenkranz um den Helm. */
function helmturm(b: Bau, nr: Steinnr, p: Plan): void {
  const s = ART[nr].stoff, [kranz, spitze] = p.helm, x = 52, halb = 25;
  wand(b, { x0: x - halb, x1: x + halb, oben: kranz, unten: -250, stoff: s, seed: 104, dicht: 0.5 });
  for (const q of [-9, 9]) loch(b, s, { x: x + q, y: kranz + 36, w: 4.6, h: 24 });
  if (nr > 3) for (const q of [-1, 1]) fiale(b, s, x + q * 25, kranz + 8, 52, 4.6);
  const d = kegel({ x, y: kranz + 3, r: halb + (nr > 3 ? 0 : 8), h: kranz + 3 - spitze, schwung: nr > 3 ? 0 : 0.12 });
  b.dunkle([[x - halb, kranz], [x + halb, kranz], [x + halb, kranz + 10], [x - halb, kranz + 10]], 0.5, 5);
  decke(b, d, s, 107);
  if (nr > 3) for (const q of [-1, 1]) { const y = kranz - 22; b.form([[x + q * 11 - 5, y], [x + q * 11, y - 17], [x + q * 11 + 5, y]], { f: stimme(s.mauer, 0.2), rund: 1.6, ao: 0.5, aoR: 3 }); }
  if (nr < 5) wimpel(b, { x, y: spitze + 2, h: 40, l: 34, seed: 109 });
}

/** Bergfried: breiter Block mit flachen Wandpfeilern, Rundbogenfenstern und vier Ecktürmchen mit Haube. */
function bergfried(b: Bau, nr: Steinnr, p: Plan): void {
  const s = ART[nr].stoff, x0 = -112, x1 = 112, y = p.fried;
  for (const x of [-84, 84]) eckhaube(b, nr, x * 0.98, y - 24, 15);
  wand(b, { x0, x1, oben: y, unten: -140, stoff: s, seed: 101, dicht: 0.5 });
  b.dunkle([[x0, y], [x1, y], [x1, y + 12], [x0, y + 12]], 0.4, 6);
  zinnenkranz(b, { x0: x0 + 14, x1: x1 - 14, y, stoff: s, seed: 103, n: 7, krag: 8, zier: false });
  for (const x of [-50, 50]) wand(b, { x0: x - 6, x1: x + 6, oben: y + 16, unten: -140, stoff: s, seed: 111 + x, dicht: 0.6, ecken: false });
  if (nr > 3) { rosette(b, nr, 0, y + 46, nr === 5 ? 24 : 21); b.licht(0, y + 46, 90, 0.55); } else for (const x of [-13, 13]) loch(b, s, { x, y: y + 66, w: 7.5, h: 36 });
  for (const q of [-1, 1]) for (const [v, h] of [[62, 30], [118, 28]]) loch(b, s, { x: q * 74, y: y + v, w: 6, h });
  for (const q of [-1, 1]) { wand(b, { x0: q * 112 - 17, x1: q * 112 + 17, oben: y - 22, unten: -140, stoff: s, seed: 113 + q, dicht: 0.55 }); loch(b, s, { x: q * 112, y: y + 26, w: 4.6, h: 22 }); eckhaube(b, nr, q * 112, y - 22, 19); }
}

/** Haube eines Ecktürmchens mit Knauf. */
function eckhaube(b: Bau, nr: Steinnr, x: number, y: number, halb: number): void {
  const s = ART[nr].stoff, h = [0, 0, 34, 40, 54, 66][nr];
  if (y < -330 || nr > 2) wand(b, { x0: x - halb, x1: x + halb, oben: y, unten: y + 40, stoff: s, seed: 120 + x, dicht: 0.5 });
  b.form([[x - halb - 4, y + 4], [x - halb - 4, y - 2], [x + halb + 4, y - 2], [x + halb + 4, y + 4]], { f: stimme(s.mauer, 0.45), rund: 2, ao: 0.5, aoR: 4 });
  decke(b, kegel({ x, y: y - 1, r: halb + 4, h, schwung: nr === 3 ? -0.25 : 0.05 }), s, 122 + x);
  b.form(glied([[x, y - h + 1, 2.2], [x, y - h - 10, 0.6]]), { f: stimme(s.nr > 2 ? s.zier : s.mauer, 0.3), rund: 1.6, glanz: s.zierGlanz });
}

/** Fachwerkhalle im Hof mit zwei Giebeln zur Mauer und einem Schornstein. */
function hofhalle(b: Bau, nr: Steinnr, q: 1 | -1): void {
  const m = q * 188, x0 = m - 74, x1 = m + 74, traufe = -206 - nr * 4, f = traufe - 58;
  schornstein(b, nr, m + q * 58, f - 34, traufe, 10, 150 + q, 3);
  traufdach(b, nr, { x0, x1, traufe, first: f, seed: 154 + q });
  fachwerk(b, nr, { x0, x1, oben: traufe + 1, unten: MAUER + 8, n: 7, seed: 152 + q, muster: '.v', dick: 2.2 });
  for (const u of [-36, 32]) {
    const x = m + u, h = 24;
    fachwerk(b, nr, { x0: x - h, x1: x + h, oben: traufe - 10, unten: MAUER + 8, n: 2, seed: 156 + u, muster: 'v', dick: 2.2 });
    kreuzfenster(b, nr, x, traufe + 20, 13, 17, 1);
    giebel(b, nr, { x, y: traufe - 9, halb: h, hoch: 38, seed: 158 + u, fenster: false });
  }
}

/** Rundes Torhaus: zwei Trommeln, dazwischen der Bogen, darüber eine vorkragende Giebelstube. */
function torhaus(b: Bau, nr: Steinnr, p: Plan): void {
  const s = ART[nr].stoff, y = p.tor;
  wand(b, { x0: -66, x1: 66, oben: -190, stoff: s, seed: 130, dicht: 0.45, ecken: false });
  burgtor(b, s);
  fachwerk(b, nr, { x0: -52, x1: 52, oben: y - 24, unten: -186, n: 4, seed: 132, muster: nr > 3 ? 'r..r' : 'x..x', dick: 2.4 });
  for (const x of [-22, 22]) kreuzfenster(b, nr, x, y + 14, 12, 26, 1.1);
  for (let i = -3; i <= 3; i++) balken(b, [i * 15, -172], [i * 16.5, -186], 2.6, 134 + i, { ton: ART[nr].holz });
  giebel(b, nr, { x: 0, y: y - 23, halb: 54, hoch: 48, seed: 136, fenster: true, ueber: 9 });
  for (const q of [-1, 1]) {
    burgturm(b, { x: q * 85, halb: 27, kranz: y + 2, stoff: s, seed: 138 + q, anlauf: 6, dach: nr > 2 ? 58 + nr * 5 : 50, ueber: true, fenster: [{ x: 0, y: y + 46, w: 5, h: 22 }, { x: 0, y: y + 104, art: 'scharte' }] });
    if (nr > 2) b.form(glied([[q * 85 - 28, -96, 2.2], [q * 85, -93.6, 2.4], [q * 85 + 28, -96, 2.2]]), { f: stimme(s.zier, 0.1), rund: 2, glanz: s.zierGlanz, ao: 0.5, aoR: 2.4, win: 0 });
  }
}

/** Eckturm mit hölzerner Hurde unter dem Kegeldach; ab Stufe 4 steinerner Kranz mit Strebepfeilern. */
function eckturm(b: Bau, nr: Steinnr, p: Plan, q: 1 | -1): void {
  const s = ART[nr].stoff, x = q * 280, y = p.ecke, halb = 38;
  if (nr < 4) {
    wand(b, { x0: x - halb, x1: x + halb, oben: y + 30, stoff: s, seed: 160 + q, anlauf: 9, rund: true, dicht: 0.5 });
    for (let i = -2; i <= 2; i++) balken(b, [x + i * 15, y + 46], [x + i * 19, y + 31], 2.6, 162 + i, { ton: ART[nr].holz, lk: 0.8 });
    fachwerk(b, nr, { x0: x - 43, x1: x + 43, oben: y - 2, unten: y + 32, n: 4, seed: 164 + q, muster: 'v..v', dick: 2.2 });
    for (const u of [-14.5, 14.5]) kreuzfenster(b, nr, x + u, y + 24, 5, 13, 1);
    decke(b, kegel({ x, y: y + 2, r: 51, h: 84 + nr * 4, schwung: 0.12 }), s, 166 + q);
    wimpel(b, { x, y: y - 80 - nr * 4, h: 36, l: 30, seed: 168 + q });
  } else burgturm(b, { x, halb, kranz: y, stoff: s, seed: 160 + q, anlauf: 9, dach: nr === 5 ? 124 : 112, kristall: nr === 5 ? 28 : undefined, fenster: [] });
  for (const [v, h] of [[nr < 4 ? 78 : 52, 26], [128, 24]]) loch(b, s, { x: x - q * 3, y: y + v, w: 5.5, h });
  if (nr > 3) strebe(b, s, x + q * 37, y + 62, 4, 8, 170 + q, 34);
}

/** Banner, Efeu und auf der letzten Stufe Kristalle. */
function schmuck(b: Bau, nr: Steinnr, p: Plan): void {
  if (nr < 5) efeu(b, { x: -262, y: 2, hoch: 160, breit: 58, zug: 24, n: nr === 4 ? 220 : 340, seed: 21 });
  if (nr < 4) efeu(b, { x: 128, y: 2, hoch: 118, breit: 46, zug: 14, n: 230, seed: 27 });
  for (const q of [-1, 1]) banner(b, { x: q * 156, y: MAUER + 26, w: 13, h: 62, seed: 180 + q, zipfel: 'schwalbe' });
  if (nr !== 5) return;
  for (const q of [-1, 1]) for (const u of [128, 236]) strebe(b, ART[5].stoff, q * u, MAUER + 24, 4, 7, 184 + u * q, 0);
  druse(b, 52, p.helm[1] + 2, 6, 34, 4, 5, 1.2);
  b.licht(52, -571, 90, 0.8, 'kristall', [0.4, 0.85, 1]);
  for (const [x, w, h, n] of [[-226, 18, 50, 6], [208, 15, 40, 5], [-326, 9, 24, 4], [328, 9, 26, 4]] as const) { druse(b, x, 5, w, h, n, 200 + x); b.licht(x, -h * 0.4, h * 1.4, 0.45, undefined, KRISTALLLICHT); }
}

function burg(nr: Steinnr): Ebenen {
  const p = PLAN[nr], b = new Bau(p.breit + 16, p.hoch + 6, 10), s = ART[nr].stoff;
  helmturm(b, nr, p);
  bergfried(b, nr, p);
  for (const q of [-1, 1] as const) hofhalle(b, nr, q);
  kurtine(b, { x0: -262, x1: -100, kranz: MAUER, stoff: s, seed: 120, n: 7 });
  kurtine(b, { x0: 100, x1: 262, kranz: MAUER, stoff: s, seed: 124, n: 7 });
  for (const q of [-1, 1] as const) eckturm(b, nr, p, q);
  if (nr > 3) for (const q of [-1, 1]) masswerk(b, nr, q * 190, -26, 15, 62, 0.8);
  torhaus(b, nr, p);
  schmuck(b, nr, p);
  fussgras(b, -p.breit / 2 + 10, -58, 100, 5);
  fussgras(b, 58, p.breit / 2 - 10, 100, 6);
  return b.fertig();
}

const einmal = (male: () => Ebenen, punkte?: Record<string, [number, number]>) => ({ frames: 1, fps: 1, ...(punkte ? { punkte: () => punkte } : {}), male });
const TOR: [number, number] = [0, -45 / MASSSTAB];

export const burgen: Stueck = {
  id: 'gebaeude-britannien/burg',
  bewegungen: {
    stand: einmal(huettenhof), 'stand.s2': einmal(() => burg(2), { tor: TOR }), 'stand.s3': einmal(() => burg(3), { tor: TOR }), 'stand.s4': einmal(() => burg(4), { tor: TOR }),
    'stand.s5': einmal(() => burg(5), { tor: TOR, kristall: [52 / MASSSTAB, -571 / MASSSTAB] }),
  },
};
