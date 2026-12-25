// Wehrturm der Welt Nil: geböschter Pfeiler mit Hohlkehle und runden Zinnen, darauf je Stufe Palmdach, Säulenkiosk oder die goldene Lotosblüte mit Kristall.
// Höhe, Schaft, Schützenplatz und Merkpunkte wie `stronghold/towers.ts`.
import { glied, kurve, MASSSTAB, type Ebenen, type Gl, type Stueck } from '../../core';
import { banner, wimpel } from '../shared/build/cloth';
import { druse, kristall } from '../shared/build/crystals';
import { KRISTALLLICHT, stimme, type Stoff } from '../shared/build/materials';
import { fenster, tuer } from '../shared/build/openings';
import { Bau } from '../shared/build/sheet';
import { balken, seilbund } from '../shared/build/timber';
import { farbband, saeule, schrift } from './columns';
import { balkenkoepfe, boeschung, hohlkehle, rundzinnen, sandfuss } from './parts';
import { palmdach } from './roofs';
import { PALMHOLZ, SCHILFROHR, STUFEN_NIL, TUERKIS, type Nr } from './stuffs';

const HOCH = 378;
const SCHAFT: Record<Nr, number> = { 1: -218, 2: -269, 3: -262, 4: -262, 5: -258 };
const PLATZ: Record<Nr, number> = { 1: -216, 2: -257, 3: -250, 4: -250, 5: -246 };
const HALB = 40;

function schaft(b: Bau, s: Stoff, nr: Nr): void {
  const y = SCHAFT[nr], kalt = nr === 5, farbe = kalt ? KRISTALLLICHT : undefined;
  boeschung(b, { x0: -HALB, x1: HALB, oben: y, stoff: s, seed: 140 + nr, anlauf: 15 });
  if (nr === 1) for (const q of [-46, -112, -176]) balkenkoepfe(b, -HALB + 1 - q * 0.02, HALB - 1 + q * 0.02, q, 150 - q, 3);
  if (nr > 2) farbband(b, -HALB + 3, HALB - 3, y + 14, 7, s, 5);
  if (nr > 3) for (const q of [-1, 1]) schrift(b, q * 28, y + 38, 6, 5, nr + q);
  fenster(b, { x: 14, y: y + 66, w: 4.4, h: 22, art: 'eckig', stoff: s, licht: 1, kreuz: false, name: kalt ? 'kristall2' : 'fenster', farbe });
  fenster(b, { x: -10, y: y + 122, w: 4.4, h: 22, art: 'eckig', stoff: s, licht: 1, kreuz: false, name: kalt ? 'kristall3' : 'fenster2', farbe });
  tuer(b, { x: 2, y: 2, w: 14, h: 50, art: 'eckig', stoff: s, seed: 145 });
  if (nr > 2) hohlkehle(b, { x0: -17, x1: 21, y: -54, h: 8, stoff: s });
}

/** Brüstung vor den Schützen: Gesims und runde Zinnen, auf Stufe 1 geflochtenes Rohr. */
function bruestung(b: Bau, nr: Nr): void {
  const y = SCHAFT[nr], s = STUFEN_NIL[nr];
  if (nr === 1) {
    balken(b, [-70, y - 1], [70, y - 2], 4, 170, { ton: PALMHOLZ, ao: 0.6 });
    b.form([[-64, y - 4], [-63, y - 31], [63, y - 32], [64, y - 4]], { f: (X, Y) => stimme(SCHILFROHR, Math.sin(X * 1.05 + Math.floor(Y / 5.5) * 1.6) * 0.6 - 0.1), rund: 2.6, ao: 0.6, aoR: 5 });
    for (const v of [-31, -17]) balken(b, [-67, y + v], [67, y + v - 1], 2.3, 172 + v, { ton: PALMHOLZ });
    for (const x of [-48, -16, 18, 50]) seilbund(b, x, y - 17, 4, 180 + x);
    b.form(kurve([[-1, y - 24, 1], [13, y - 24, 1], [16, y - 37, 1], [-4, y - 37, 1]]), { f: stimme(STUFEN_NIL[3].zier, -0.3), rund: 3, glanz: 0.4, ao: 0.5, aoR: 3 });
    return;
  }
  hohlkehle(b, { x0: -HALB, x1: HALB, y: y + 1, h: 17, stoff: s });
  rundzinnen(b, { x0: -56, x1: 56, y: y - 18, n: 5, h: 17, stoff: s, seed: 190 + nr });
}

/** Offener Kiosk auf vier Säulen mit flachem Dach, Zinnenkamm und kleiner Pyramidenspitze. */
function kiosk(b: Bau, nr: 2 | 3 | 4): void {
  const s = STUFEN_NIL[nr], y = SCHAFT[nr] - 12, dach = y - 52;
  b.form([[-33, y], [-33, dach], [33, dach], [33, y]], { f: stimme(s.mauer, -1), rund: 4, lk: 0.35 });
  for (const x of [-34, -12, 12, 34]) saeule(b, { x, y0: y, y1: dach, d: 4.2, stoff: s, seed: 200 + x, kopf: 'knospe' });
  boeschung(b, { x0: -41, x1: 41, oben: dach - 8, unten: dach + 1, stoff: s, seed: 204, stab: false });
  hohlkehle(b, { x0: -41, x1: 41, y: dach - 8, h: 9, stoff: s });
  const g = nr === 2 ? s.mauer : s.zier, o = dach - 20;
  b.form([[4, o], [0, -HOCH + 4], [20, o]], { f: stimme(g, -0.6), rund: 1, glanz: s.zierGlanz }).neige(0.7, -0.2);
  b.form([[-20, o], [0, -HOCH + 4], [8, o]], { f: stimme(g, 0.4), rund: 2, glanz: s.zierGlanz, ao: 0.3, aoR: 2 }).neige(-0.2, -0.4);
}

/** Goldene Lotosblüte, in der ein großer Kristall steht. */
function lotoskrone(b: Bau, s: Stoff): void {
  const y = SCHAFT[5] - 16, blatt = (u: number, h: number, f: [number, number, number], glanz: number) => b.form(glied([[u * 10, y + 4, 5], [u * 34, y - h * 0.45, 8.5], [u * 42, y - h * 0.8, 4.4], [u * 47, y - h, 0.5]] as Gl[], 6), { f, rund: 6, glanz, ao: 0.45, aoR: 4 });
  for (const u of [-0.75, 0.75, -0.3, 0.3]) blatt(u, 46, stimme(TUERKIS, -0.2), 0.3);
  kristall(b, { x: 0, y: y - 6, h: 88, b: 16, seed: 5, k: 1.15 });
  for (const u of [-1.15, 1.15]) blatt(u, 34, stimme(s.zier, 0.1), 0.8);
  for (const u of [-0.62, 0.62]) blatt(u, 26, stimme(s.zier, 0.35), 0.85);
  blatt(0, 20, stimme(s.zier, 0.55), 0.85);
  b.licht(0, SCHAFT[5] - 74, 120, 0.85, 'kristall', [0.4, 0.85, 1]);
}

function turm(nr: Nr): Ebenen {
  const b = new Bau(176, HOCH + 4, 10), s = STUFEN_NIL[nr], y = SCHAFT[nr];
  schaft(b, s, nr);
  if (nr === 1) {
    for (const i of [-3, -1, 1, 3]) balken(b, [i * 12, y + 28], [i * 20, y + 2], 2.6, 160 + i, { ton: PALMHOLZ, lk: 0.75 });
    for (const x of [-58, -20, 22, 58]) balken(b, [x, y], [x * 0.94, y - 78], 3, 165 + x, { ton: PALMHOLZ });
    bruestung(b, 1);
    b.licht(6, y - 44, 74, 0.6);
    palmdach(b, { x0: -80, x1: 80, first: -HOCH + 10, traufe: y - 72, schmal: 14, seed: 168 });
  } else if (nr === 5) {
    lotoskrone(b, s);
    bruestung(b, 5);
    druse(b, -54, 5, 16, 40, 5, 31, 0.9);
    druse(b, 57, 5, 12, 26, 4, 37, 0.9);
  } else {
    kiosk(b, nr);
    bruestung(b, nr);
    if (nr > 2) for (const q of [-1, 1]) wimpel(b, { x: q * 52, y: y - 24, h: 52, l: 25, seed: nr + q });
  }
  if (nr > 2) banner(b, { x: -19, y: y + 30, w: 11, h: 46, seed: 3 + nr });
  sandfuss(b, -62, 62, 210 + nr);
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
  id: 'gebaeude-nil/turm',
  bewegungen: Object.fromEntries(([1, 2, 3, 4, 5] as Nr[]).flatMap((nr) => [
    [name(nr), { frames: 1, fps: 1, punkte: () => merkpunkte(nr), male: () => turm(nr) }],
    [`${name(nr)}+brust`, { frames: 1, fps: 1, male: () => brustwehr(nr) }],
  ])),
};
