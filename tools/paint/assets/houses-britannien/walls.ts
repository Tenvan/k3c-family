// Mauer der Welt Britannien in fünf Stufen und die dunklere, in x kachelnde Hintergrundmauer; Höhen und Bahn wie `stronghold/walls.ts`.
import { glied, zufall, type Ebenen, type Stueck } from '../../core';
import { zinnenkranz } from '../shared/build/battlements';
import { druse, kristall } from '../shared/build/crystals';
import { efeu, fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { DUNKEL, stimme } from '../shared/build/materials';
import { oeffnung, scharte } from '../shared/build/openings';
import { ringbild, umlauf } from '../shared/build/ring';
import { Bau } from '../shared/build/sheet';
import { balken, pfahl } from '../shared/build/timber';
import { erdwall, fachwerk, fiale, rundschild, strebe, traufdach } from './parts';
import { ART, EICHE, EICHE_ALT, ton, type Nr } from './stuffs';

const HOEHE: Record<Nr, [number, number]> = { 1: [78, 66], 2: [97, 82], 3: [116, 100], 4: [136, 118], 5: [155, 134] };
const BAHN = 362;

/** Flechtzaun zwischen Eichenpfählen auf einem Erdwall, davor angespitzte Pfähle. */
function flechtwall(b: Bau, hoch: number): void {
  const r = zufall(31);
  for (let y = -hoch * 0.8, i = 0; y < -16; y += 4.6, i++) b.strich([-42, -28, -14, 0, 14, 28, 42].map((x, k) => [x, y + ((i + k) % 2 ? 1.6 : -1.6), 2.5]), stimme(EICHE_ALT, (r() - 0.4) * 1.5), { rund: 2, ao: 0.4, aoR: 2 });
  for (const x of [-35, -21, -7, 7, 21, 35]) pfahl(b, { x, w: 3.4, h: hoch * (0.88 + r() * 0.12), neig: (r() - 0.5) * 4, seed: 40 + x, ton: EICHE });
  rundschild(b, 14, -hoch * 0.58, 12, ton('#33508a', '#1b2c56', '#5f83c0'));
  erdwall(b, -47, 47, 24, 33);
  for (const x of [-30, -4, 24]) balken(b, [x + 10, 4], [x - 9, -32], 2.8, 50 + x, { ton: EICHE_ALT });
}

function mauer(nr: Nr): Ebenen {
  const hoch = HOEHE[nr][0], b = new Bau(104, hoch + 6, 10), s = ART[nr].stoff;
  if (nr === 1) { flechtwall(b, hoch); fussgras(b, -44, 44, 30, 6); return b.fertig(); }
  if (nr === 2) {
    // Feldsteinmauer mit hölzernem Wehrgang unter Schindeln
    wand(b, { x0: -39, x1: 39, oben: -52, stoff: s, seed: 62, anlauf: 6, dicht: 0.8 });
    for (const x of [-34, -12, 12, 34]) balken(b, [x * 0.94, -38], [x * 1.06, -53], 2.6, 64 + x, { ton: ART[2].holz });
    fachwerk(b, 2, { x0: -41, x1: 41, oben: -80, unten: -52, n: 5, seed: 66, muster: 'v.x.v' });
    for (const x of [-16.4, 16.4]) b.form([[x - 4, -60], [x - 4, -72], [x + 4, -72], [x + 4, -60]], { f: DUNKEL, rund: 1, lk: 0.6 }).leuchte([0.5, 0.3, 0.12]);
    traufdach(b, 2, { x0: -41, x1: 41, traufe: -80, first: -hoch + 3, seed: 68, ein: 5, ueber: 5 });
    efeu(b, { x: -30, y: 2, hoch: 60, breit: 24, zug: 10, n: 110, seed: 4 });
  } else {
    const y = -hoch + [0, 0, 0, 27, 30, 32][nr];
    wand(b, { x0: -38, x1: 38, oben: y - 2, stoff: s, seed: 60 + nr, anlauf: 5, dicht: 0.65, ecken: false });
    b.form(glied([[-41, y + 20, 2.4], [41, y + 20, 2.4]]), { f: stimme(nr > 3 ? s.zier : s.mauer, 0.4), rund: 2, glanz: nr > 3 ? s.zierGlanz : 0, ao: 0.5, aoR: 3, win: 0 });
    blenden(b, nr, y);
    zinnenkranz(b, { x0: -45, x1: 45, y, stoff: s, seed: 70 + nr, n: 3, schaft: 39, krag: 8, hoch: 13, zinne: 13, zier: nr === 5, kristalle: false });
    for (const q of [-1, 1]) strebe(b, s, q * 37, y + 18, 4, 7.4, 74 + q, nr > 3 ? 40 : 0);
    if (nr === 3) efeu(b, { x: 30, y: 2, hoch: 70, breit: 20, zug: -8, n: 100, seed: 9 });
  }
  if (nr === 5) {
    kristall(b, { x: 0, y: -49, h: 36, b: 6.6, seed: 4, k: 1.1 });
    b.licht(0, -66, 60, 0.8, 'kristall', [0.4, 0.85, 1]);
    druse(b, -30, 4, 9, 24, 4, 12, 0.9);
    druse(b, 30, 4, 7, 18, 3, 15, 0.9);
  }
  fussgras(b, -44, 44, 30, 5 + nr);
  return b.fertig();
}

/** Blendbögen auf der Mauerfläche; auf Stufe 5 trägt der mittlere den Kristall. */
function blenden(b: Bau, nr: Nr, y: number): void {
  const s = ART[nr].stoff, art = nr > 3 ? 'spitz' : 'rund', unten = nr === 5 ? -40 : -12, h = -y - 30 + unten;
  for (const x of nr === 5 ? [0] : [-15, 15]) {
    const w = nr === 5 ? 13 : 10;
    b.form(oeffnung(x, unten, w + 3, h + 4, art), { f: stimme(s.mauer, 0.45), rund: 2.4, ao: 0.6, aoR: 4 });
    b.form(oeffnung(x, unten, w, h, art), { f: stimme(s.mauer, -0.75), rund: 2, lk: 0.7, ao: 0.4, aoR: 3 });
    if (nr !== 5) scharte(b, x, unten - 6, 20, s, 0.8);
  }
  if (nr === 5) for (const x of [-24, 24]) scharte(b, x, -30, 20, s, 0.7);
}

/** Hintergrundmauer: ruhige Wand mit Pfeilern im gleichen Abstand, dunkler als die Mauer davor. */
function hintergrund(nr: Nr): Ebenen {
  const hoch = HOEHE[nr][1], b = new Bau(BAHN + 28, hoch + 4, 10), s = ART[nr].stoff, dunkel = 0.36, W = BAHN * 0.75;
  if (nr === 1) {
    const r = zufall(9), n = 34;
    b.form([[-210, 5], [-210, -hoch * 0.62], [210, -hoch * 0.62], [210, 5]], { f: [0.07, 0.055, 0.05], rund: 3, lk: 0.1 });
    for (let i = 0; i < n; i++) { const w = 5 + r() * 1.4, h = hoch * (0.84 + r() * 0.16), t = { g: stimme(EICHE_ALT, -0.6), d: EICHE_ALT.d, h: stimme(EICHE_ALT, -0.1) }; umlauf(((i + 0.5) / n - 0.5) * BAHN, w, BAHN, (x) => pfahl(b, { x, w, h, neig: 0, seed: 300 + i, ton: t })); }
    balken(b, [-212, -hoch * 0.6], [212, -hoch * 0.6], 2.8, 5, { ton: EICHE });
  } else {
    const y = -hoch + (nr > 3 ? 34 : 26);
    zinnenkranz(b, { x0: -W, x1: W, y, stoff: { ...s, zierGlanz: s.zierGlanz * 0.6 }, seed: 80 + nr, n: 27, krag: 0, hoch: 12, zinne: 12, dunkel, zier: false });
    wand(b, { x0: -W, x1: W, oben: y, stoff: s, seed: 90 + nr, dunkel, ecken: false, dicht: 0.45 });
    b.dunkle([[-212, y], [212, y], [212, y + 7], [-212, y + 7]], 0.5, 4);
    for (let i = 0; i < 6; i++) umlauf((i / 6 - 0.5) * BAHN, 14, BAHN, (x) => {
      const k = { ...s, mauer: { g: stimme(s.mauer, -0.5), d: s.mauer.d, h: stimme(s.mauer, -0.05) } };
      wand(b, { x0: x - 7, x1: x + 7, oben: y - 8, stoff: s, seed: 95 + (i % 3), anlauf: 4, dunkel: dunkel - 0.06, dicht: 0.8, ecken: false });
      if (nr > 3) fiale(b, k, x, y - 6, hoch + y - 9, 4.4);
    });
  }
  b.jeder((k) => { b.lk[k] *= 0.8; }, 1, { x0: 0, y0: 0, w: b.w, h: b.h, d: b.a });
  return ringbild(b, BAHN);
}

const stand = (male: () => Ebenen, punkte?: Record<string, [number, number]>) => ({ frames: 1, fps: 1, ...(punkte ? { punkte: () => punkte } : {}), male });
const NAMEN = ['stand', 'stand.s2', 'stand.s3', 'stand.s4', 'stand.s5'] as const;

export const wehrmauer: Stueck = { id: 'gebaeude-britannien/mauer', bewegungen: Object.fromEntries(NAMEN.map((n, i) => [n, stand(() => mauer((i + 1) as Nr), i === 4 ? { kristall: [0, -1.46] } : undefined)])) };
export const hintergrundmauer: Stueck = { id: 'gebaeude-britannien/hintergrundmauer', ring: true, bewegungen: Object.fromEntries(NAMEN.map((n, i) => [n, stand(() => hintergrund((i + 1) as Nr))])) };
