// Wehrturm der Welt Britannien: erst ein runder Trockensteinturm mit Strohdach, dann ein eckiger Turm mit Fachwerkstube, zuletzt die offene Steinkrone mit schwebendem Kristall.
// Höhe, Schaft, Schützenplatz und Merkpunkte wie `stronghold/towers.ts`.
import { glied, kurve, MASSSTAB, type Ebenen, type Gl, type Stueck } from '../../core';
import { zinnenkranz } from '../shared/build/battlements';
import { banner, wimpel } from '../shared/build/cloth';
import { druse, kristall } from '../shared/build/crystals';
import { efeu, fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { KRISTALLLICHT, stimme } from '../shared/build/materials';
import { fenster, tuer } from '../shared/build/openings';
import { dachspitze, decke, kegel } from '../shared/build/roofs';
import { Bau } from '../shared/build/sheet';
import { balken, bohlenwand } from '../shared/build/timber';
import { spirale } from '../things-worlds/carving';
import { fachwerk, fiale, kreuzfenster, rundschild } from './parts';
import { ART, EICHE, WAID, ton, type Nr } from './stuffs';

const HOCH = 378;
const SCHAFT: Record<Nr, number> = { 1: -218, 2: -269, 3: -262, 4: -262, 5: -258 };
const PLATZ: Record<Nr, number> = { 1: -216, 2: -257, 3: -250, 4: -250, 5: -246 };
const HALB = 41;

/** Schaft: Stufe 1 rund und geböscht, sonst eckig mit Eckpfeilern und Gesimsen. */
function schaft(b: Bau, nr: Nr): void {
  const s = ART[nr].stoff, y = SCHAFT[nr], kalt = nr === 5, farbe = kalt ? KRISTALLLICHT : undefined;
  if (nr === 1) wand(b, { x0: -42, x1: 42, oben: y, stoff: s, seed: 141, anlauf: 20, rund: true, dicht: 0.95, reihe: 7 });
  else {
    wand(b, { x0: -HALB, x1: HALB, oben: y, stoff: s, seed: 140 + nr, anlauf: 4, dicht: 0.55, ecken: false });
    for (const q of [-1, 1]) wand(b, { x0: q * 40 - 9, x1: q * 40 + 9, oben: y + 12, stoff: s, seed: 142 + q, anlauf: 5, dicht: 0.8, ecken: false });
    for (const v of [-86, -176]) b.form(glied([[-51, v, 2.4], [51, v, 2.4]]), { f: stimme(nr > 3 ? s.zier : s.mauer, 0.4), rund: 2, glanz: nr > 3 ? s.zierGlanz : 0, ao: 0.5, aoR: 3, win: 0 });
  }
  const art = nr > 3 ? 'spitz' : 'rund';
  fenster(b, { x: 14, y: y + 66, w: 4.4, h: 22, art, stoff: s, licht: 1, kreuz: false, name: kalt ? 'kristall2' : 'fenster', farbe });
  fenster(b, { x: -10, y: y + 122, w: 4.4, h: 22, art, stoff: s, licht: 1, kreuz: false, name: kalt ? 'kristall3' : 'fenster2', farbe });
  tuer(b, { x: 2, y: 1, w: 15, h: 52, art, stoff: s, seed: 145, rahmen: nr === 1 ? EICHE : undefined });
  if (nr === 1) spirale(b, { x: -22, y: -84, r: 11, f: WAID, d: 1.4 });
}

/** Brüstung vor den Schützen: Bohlen mit Schilden, dann Zinnen. */
function bruestung(b: Bau, nr: Nr): void {
  const y = SCHAFT[nr];
  if (nr > 1) { zinnenkranz(b, { x0: -56, x1: 56, y: y + 1, stoff: ART[nr].stoff, seed: 150 + nr, n: 5, zinne: 15, krag: 12, schaft: 44, rueck: false, zier: nr === 5, kristalle: false }); return; }
  balken(b, [-76, y], [76, y - 1], 4, 170, { ton: EICHE, ao: 0.6 });
  bohlenwand(b, { x0: -70, x1: 70, oben: y - 32, unten: y - 3, seed: 9, breite: 9, ungleich: 7, schief: 2 });
  balken(b, [-73, y - 17], [73, y - 19], 2.6, 172, { ton: EICHE, ao: 0.6 });
  rundschild(b, -42, y - 17, 13, ton('#33508a', '#1b2c56', '#5f83c0'));
  rundschild(b, 46, y - 18, 13, ton('#7c2c28', '#3f1616', '#b0523c'));
  b.form(kurve([[-1, y - 24, 1], [13, y - 24, 1], [16, y - 37, 1], [-4, y - 37, 1]]), { f: stimme(ART[2].stoff.zier, -0.3), rund: 3, glanz: 0.4, ao: 0.5, aoR: 3 });
}

/** Wachstube aus Fachwerk unter hohem Zeltdach. */
function wachstube(b: Bau, nr: 2 | 3 | 4): void {
  const y = SCHAFT[nr] - 12, s = ART[nr].stoff, w = 36, oben = y - 54;
  fachwerk(b, nr, { x0: -w, x1: w, oben, unten: y, n: 4, seed: 200, muster: 'v.', dick: 2.2 });
  for (const x of [-9, 9]) kreuzfenster(b, nr, x, y - 24, 6, 18, 1);
  if (nr === 4) for (const q of [-1, 1]) fiale(b, s, q * 45, y - 2, 56, 4.4);
  b.dunkle([[-w, oben], [w, oben], [w, oben + 10], [-w, oben + 10]], 0.5, 5);
  decke(b, kegel({ x: 0, y: oben + 4, r: w + 11, h: HOCH - 22 + oben + 4, schwung: nr === 4 ? 0 : 0.2 }), s, 204);
  dachspitze(b, 0, -HOCH + 23, s, 0.8);
}

/** Offene Steinkrone: vier Bögen steigen von den Ecken zu einer Laterne, darin schwebt der Kristall. */
function steinkrone(b: Bau): void {
  const s = ART[5].stoff, y = SCHAFT[5] - 14, bogen = (q: number, hinten: boolean) => { const w = hinten ? 26 : 46; b.form(glied([[q * w, y, 4.6], [q * w * 0.94, y - 32, 4.2], [q * w * 0.56, y - 64, 3.6], [q * 5, y - 78, 3.4]] as Gl[], 6), { f: stimme(s.mauer, hinten ? -0.45 : 0.3), rund: 3, ao: 0.5, aoR: 4 }); if (!hinten) for (const [u, v] of [[0.99, 20], [0.86, 42], [0.62, 61]]) b.strich([[q * (w * u + 4), y - v, 1.6], [q * (w * u + 8), y - v - 4, 0.9]], stimme(s.zier, 0.3), { glanz: 0.7, rund: 1 }); };
  bogen(-1, true); bogen(1, true);
  kristall(b, { x: 0, y: y - 14, h: 58, b: 13, seed: 5, k: 1.15 });
  for (const [x, dy, h] of [[-19, 26, 11], [20, 34, 10]] as const) kristall(b, { x, y: y - dy, h, b: 2.4, seed: dy, neig: x / 160 });
  bogen(-1, false); bogen(1, false);
  fiale(b, s, 0, y - 74, HOCH + y - 78, 6);
  for (const q of [-1, 1]) fiale(b, s, q * 50, y + 2, 48, 4.6);
  b.licht(0, SCHAFT[5] - 74, 120, 0.85, 'kristall', [0.4, 0.85, 1]);
}

function turm(nr: Nr): Ebenen {
  const b = new Bau(176, HOCH + 4, 10), y = SCHAFT[nr];
  schaft(b, nr);
  if (nr === 1) {
    for (let i = -3; i <= 3; i++) balken(b, [i * 13, y + 28], [i * 21, y + 2], 2.6, 160 + i, { ton: EICHE, lk: 0.75 });
    for (const x of [-60, -20, 24, 62]) balken(b, [x, y], [x * 0.95, y - 74], 3.2, 165 + x, { ton: EICHE });
    bruestung(b, 1);
    b.licht(6, y - 44, 74, 0.6);
    decke(b, kegel({ x: 0, y: y - 66, r: 80, h: 84, schwung: 0.04 }), ART[1].stoff, 168);
    dachspitze(b, 0, y - 149, ART[1].stoff, 1);
  } else {
    if (nr === 5) steinkrone(b);
    else wachstube(b, nr);
    bruestung(b, nr);
  }
  if (nr < 4) efeu(b, { x: nr === 1 ? 44 : -44, y: 2, hoch: 130, breit: 34, zug: nr === 1 ? -14 : 12, n: 220, seed: 6 });
  if (nr > 2) banner(b, { x: -19, y: y + 24, w: 12, h: 50, seed: 3 + nr, zipfel: 'schwalbe' });
  if (nr === 3 || nr === 4) for (const q of [-1, 1]) wimpel(b, { x: q * 53, y: y - 20, h: 46, l: 24, seed: nr + q });
  if (nr === 5) { druse(b, -54, 5, 16, 40, 5, 31, 0.9); druse(b, 57, 5, 12, 26, 4, 37, 0.9); }
  fussgras(b, -63, 63, 42, 3 + nr);
  return b.fertig();
}

/** Nur die Brüstung: Das Spiel legt sie über die Schützen auf dem Turm. */
function brustwehr(nr: Nr): Ebenen {
  const b = new Bau(176, HOCH + 4, 10);
  bruestung(b, nr);
  return b.fertig();
}

function merkpunkte(nr: Nr): Record<string, [number, number]> {
  const y = SCHAFT[nr], p = (x: number, h: number): [number, number] => [x / MASSSTAB, h / MASSSTAB];
  if (nr === 5) return { platz: p(0, PLATZ[5]), kristall: p(0, y - 74), kristall2: p(14, y + 55), kristall3: p(-10, y + 111) };
  return { platz: p(0, PLATZ[nr]), ...(nr === 1 ? { flamme: p(6, y - 37) } : {}), fenster: p(14, y + 55), fenster2: p(-10, y + 111) };
}

const name = (nr: Nr) => (nr === 1 ? 'stand' : `stand.s${nr}`);
export const wehrturm: Stueck = {
  id: 'gebaeude-britannien/turm',
  bewegungen: Object.fromEntries(([1, 2, 3, 4, 5] as Nr[]).flatMap((nr) => [
    [name(nr), { frames: 1, fps: 1, punkte: () => merkpunkte(nr), male: () => turm(nr) }],
    [`${name(nr)}+brust`, { frames: 1, fps: 1, male: () => brustwehr(nr) }],
  ])),
};
