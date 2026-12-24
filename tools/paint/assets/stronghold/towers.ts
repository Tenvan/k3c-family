// Der Wehrturm in fünf Stufen: Wachturm mit Strohdach wie im Vorbild, dann Stein, Kupfer, Eisen und zuletzt der Zauberturm mit schwebendem Kristall.
// Alle Stufen sind 378 Punkte hoch und stehen auf demselben Schaft; nur Stoff, Krone und Zier wechseln.
import { glied, kurve, MASSSTAB, type Ebenen, type Gl, type Stueck } from '../../core';
import { zinnenkranz } from '../shared/build/battlements';
import { banner, wimpel } from '../shared/build/cloth';
import { druse, kristall } from '../shared/build/crystals';
import { efeu, fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { KRISTALLLICHT, stimme, STUFEN, type Stoff } from '../shared/build/materials';
import { scharte, tuer } from '../shared/build/openings';
import { dachspitze, decke, kegel } from '../shared/build/roofs';
import { Bau } from '../shared/build/sheet';
import { balken, bohlenwand } from '../shared/build/timber';

type Nr = 1 | 2 | 3 | 4 | 5;
const HOCH = 378;
/** Oberkante des Schafts je Stufe; darauf sitzen Wehrgang oder Zinnenkranz. */
const SCHAFT: Record<Nr, number> = { 1: -218, 2: -269, 3: -262, 4: -262, 5: -258 };

/** Band aus Metall um den Schaft, mit Nieten. */
export function reif(b: Bau, x: number, y: number, halb: number, s: Stoff, d = 2.6): void {
  b.form(glied([[x - halb - 0.8, y, d], [x, y + 2.2, d * 1.08], [x + halb + 0.8, y, d]]), { f: stimme(s.zier, 0), rund: d, glanz: s.zierGlanz, ao: 0.5, aoR: 2.4, win: 0 });
  for (let i = -4; i <= 4; i++) {
    const v = (i / 4.6) * (Math.PI / 2), X = x + Math.sin(v) * halb;
    b.strich([[X, y + 2.2 * Math.cos(v), 1 * (0.5 + 0.5 * Math.cos(v))], [X + 0.3, y + 2.2 * Math.cos(v) - 0.3, 1 * (0.5 + 0.5 * Math.cos(v))]], stimme(s.zier, 0.75), { glanz: 0.7 });
  }
}

/** Fußpunkt der Schützen je Stufe: so tief, wie Bodenbalken und Kragsteine ihre Füße noch verdecken. */
const PLATZ: Record<Nr, number> = { 1: -216, 2: -257, 3: -250, 4: -250, 5: -246 };

/** Brüstung des Wehrgangs mit Bodenbalken und Feuerkorb; steht vor den Schützen. */
function bruestung(b: Bau, g: number): void {
  balken(b, [-79, g + 2], [79, g + 1], 4, 70, { ao: 0.6 });
  bohlenwand(b, { x0: -74, x1: 74, oben: g - 29, unten: g - 1, seed: 9, breite: 9.5, ungleich: 9, schief: 2.4 });
  balken(b, [-77, g - 16], [77, g - 18], 2.5, 90, { ao: 0.6 });
  b.form(kurve([[-1, g - 22, 1], [13, g - 22, 1], [15.5, g - 35, 1], [-3.5, g - 35, 1]]), { f: stimme(STUFEN[2].zier, -0.4), rund: 3, glanz: 0.4, ao: 0.5, aoR: 3 }).strich([[-4, g - 35, 1.3], [6, g - 34.2, 1.3], [16, g - 35, 1.3]], stimme(STUFEN[2].zier, 0.3), { glanz: 0.5 });
}

/** Zinnenkranz der Stufe; `rueck` malt auch die Zinnen der Rückseite. */
function kranzVon(b: Bau, nr: 2 | 3 | 4 | 5, rueck: boolean): void {
  const aussen = (nr === 2 ? 45 : 47) + 13;
  zinnenkranz(b, { x0: -aussen, x1: aussen, y: SCHAFT[nr] + 1, stoff: STUFEN[nr], seed: 50 + nr, rund: true, n: 5, zinne: 15, schaft: aussen - 13, rueck });
}

/** Nur die Brüstung: Das Spiel legt sie über die Schützen auf dem Turm. */
function brustwehr(nr: Nr): Ebenen {
  const b = new Bau(176, HOCH + 4, 10);
  if (nr === 1) bruestung(b, SCHAFT[1] - 2);
  else kranzVon(b, nr, false);
  return b.fertig();
}

/** Wehrgang aus Bohlen auf Streben, vier Pfosten und das Strohdach. */
function wehrgang(b: Bau, g: number): void {
  const s = STUFEN[1];
  for (let i = -3; i <= 3; i++) balken(b, [i * 13.5, g + 30], [i * 21.5, g + 2], 2.5, 60 + i, { lk: 0.75 });
  b.dunkle([[-48, g + 6], [48, g + 6], [44, g + 20], [-44, g + 20]], 0.45, 6);
  for (const [i, x] of [-63, -21, 25, 65].entries()) balken(b, [x, g], [x + (i % 2 ? -1 : 2), g - 72], 3, 80 + i);
  bruestung(b, g);
  b.licht(6, g - 42, 74, 0.6);
  const d = kegel({ x: 0, y: g - 64, r: 84, h: 84, schwung: -0.08 });
  decke(b, d, s, 12);
  dachspitze(b, 0, g - 147, s, 1);
}

/** Schaft mit Scharten und Tür; oben endet er bei `oben`. */
function schaft(b: Bau, s: Stoff, nr: Nr, oben: number, halb: number): void {
  wand(b, { x0: -halb, x1: halb, oben, stoff: s, seed: 40 + nr, anlauf: 14, rund: true, dicht: 0.6 });
  const kalt = nr === 5, f = kalt ? KRISTALLLICHT : undefined;
  scharte(b, 14, oben + 66, 22, s, 0.95, kalt ? 'kristall2' : 'fenster', f);
  scharte(b, -10, oben + 122, 22, s, 0.95, kalt ? 'kristall3' : 'fenster2', f);
  if (nr > 1) tuer(b, { x: 2, y: 1, w: 15, h: 52, art: nr > 3 ? 'spitz' : 'rund', stoff: s, seed: 45 });
}

/** Offene Wachstube mit Pfosten und Kegeldach über dem Zinnenkranz. */
function wachstube(b: Bau, s: Stoff, y: number, r: number, h: number): void {
  const hoch = 24;
  b.form([[-r * 0.72, y], [-r * 0.72, y - hoch], [r * 0.72, y - hoch], [r * 0.72, y]], { f: stimme(s.mauer, -1), rund: 5, lk: 0.35 });
  for (const u of [-0.72, -0.26, 0.26, 0.72]) balken(b, [u * r, y + 4], [u * r, y - hoch], 2.4, 95 + u * 10, s.nr > 3 ? { ton: s.zier } : {});
  const d = kegel({ x: 0, y: y - hoch + 4, r, h, schwung: s.nr > 2 ? 0.4 : 0.1 });
  decke(b, d, s, 14 + s.nr);
}

/** Zauberturm: goldene Krallen halten einen großen Kristall über dem Kranz. */
function zauberkrone(b: Bau, s: Stoff, y: number): void {
  const kralle = (q: number, hinten: boolean) => b.form(glied([[q * 34, y + 4, 4.2], [q * 47, y - 20, 3.8], [q * 40, y - 46, 2.8], [q * 24, y - 62, 0.8]] as Gl[]), { f: stimme(s.zier, hinten ? -0.6 : 0.35), rund: 3, glanz: 0.9, ao: 0.4, aoR: 3 });
  kralle(-0.45, true);
  kralle(0.45, true);
  b.form(kurve([[-27, y + 6, 1], [-20, y - 4, 1], [-12, y - 10], [12, y - 10], [20, y - 4, 1], [27, y + 6, 1]]), { f: stimme(s.mauer, 0.2), rund: 5, ao: 0.4, aoR: 4 });
  b.strich([[-20, y - 4, 1.6], [0, y - 2, 1.8], [20, y - 4, 1.6]], stimme(s.zier, 0.3), { glanz: 0.9, ao: 0.4, aoR: 2 });
  kristall(b, { x: 0, y: y - 12, h: 78, b: 15, seed: 5, k: 1.15 });
  for (const [x, dy, h] of [[-32, 58, 12], [31, 66, 10], [-22, 82, 8]] as const) kristall(b, { x, y: y - dy, h, b: 2.4, seed: dy, neig: x / 160 });
  kralle(-1, false);
  kralle(1, false);
  b.licht(0, y - 48, 120, 0.85, 'kristall', [0.4, 0.85, 1]);
}

/** Wachturm des Vorbilds: Steinfuß mit Efeu, hölzerner Wehrgang. */
function wachturm(b: Bau): void {
  schaft(b, { ...STUFEN[2], moosig: 0.62 }, 1, SCHAFT[1], 47);
  efeu(b, { x: 38, y: 2, hoch: 160, breit: 36, zug: -34, n: 300, seed: 6 });
  wehrgang(b, SCHAFT[1] - 2);
}

/** Steinerne Türme der Stufen 2 bis 4: Zinnenkranz mit Wachstube, dazu Reifen, Wimpel und Banner. */
function steinturm(b: Bau, nr: 2 | 3 | 4): void {
  const s = STUFEN[nr], holz = nr === 2, kranz = SCHAFT[nr], halb = holz ? 45 : 47, aussen = halb + 13;
  schaft(b, s, nr, kranz, halb);
  if (holz) efeu(b, { x: -40, y: 2, hoch: 120, breit: 30, zug: 26, n: 170, seed: 8 });
  else {
    for (const y of nr === 3 ? [-98] : [-98, -184]) reif(b, 0, y, halb + (y > -120 ? 1.5 : 0), s);
    for (const q of [-1, 1]) wimpel(b, { x: q * (aussen - 5), y: kranz - 20, h: 50, l: 27, seed: nr + q });
  }
  wachstube(b, s, kranz - 14, holz ? 42 : 46, holz ? 58 : 66);
  kranzVon(b, nr, false);
  dachspitze(b, 0, kranz - 34 - (holz ? 57 : 65), s, 0.8);
  if (!holz) banner(b, { x: -19, y: kranz + 20, w: 12, h: 48, seed: 3 + nr });
}

function zauberturm(b: Bau): void {
  const s = STUFEN[5], kranz = SCHAFT[5], halb = 47;
  schaft(b, s, 5, kranz, halb);
  for (const y of [-98, -184]) reif(b, 0, y, halb + (y > -120 ? 1.5 : 0), s);
  kranzVon(b, 5, true);
  zauberkrone(b, s, kranz - 26);
  druse(b, -52, 5, 17, 40, 5, 31, 0.9);
  druse(b, 55, 5, 12, 26, 4, 37, 0.9);
  banner(b, { x: -19, y: kranz + 20, w: 12, h: 60, seed: 8 });
}

function turm(nr: Nr): Ebenen {
  const b = new Bau(176, HOCH + 4, 10);
  if (nr === 1) wachturm(b);
  else if (nr === 5) zauberturm(b);
  else steinturm(b, nr);
  fussgras(b, -63, 63, 42, 3 + nr);
  return b.fertig();
}

/** Merkpunkte aus denselben Maßen: Fußpunkt der Schützen (`platz`), Scharten im Schaft, Feuerkorb des Wachturms, schwebender Kristall. */
function merkpunkte(nr: Nr): Record<string, [number, number]> {
  const y = SCHAFT[nr], p = (x: number, h: number): [number, number] => [x / MASSSTAB, h / MASSSTAB];
  if (nr === 5) return { platz: p(0, PLATZ[5]), kristall: p(0, y - 74), kristall2: p(14, y + 55), kristall3: p(-10, y + 111) };
  return { platz: p(0, PLATZ[nr]), ...(nr === 1 ? { flamme: p(6, y - 37) } : {}), fenster: p(14, y + 55), fenster2: p(-10, y + 111) };
}

const stand = (nr: Nr) => ({ frames: 1, fps: 1, punkte: () => merkpunkte(nr), male: () => turm(nr) });
const brust = (nr: Nr) => ({ frames: 1, fps: 1, male: () => brustwehr(nr) });

export const wehrturm: Stueck = { id: 'gebaeude-paper/turm', bewegungen: { stand: stand(1), 'stand.s2': stand(2), 'stand.s3': stand(3), 'stand.s4': stand(4), 'stand.s5': stand(5), 'stand+brust': brust(1), 'stand.s2+brust': brust(2), 'stand.s3+brust': brust(3), 'stand.s4+brust': brust(4), 'stand.s5+brust': brust(5) } };
