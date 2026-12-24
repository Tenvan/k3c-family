// Kristallwächter: 1,2 M, langsam und schwer. Alle vier Sekunden rammt er den Speer in den Boden, dann brechen ringsum Kristalle heraus.
import { hex, klemme, M, type Ebenen, type Stueck } from '../../core';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { gerippe } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { blitzstern, splitterflug } from './burst';
import { AUGE, dornrisse, herz, herzort, male, MASS, risse, speerspitze, type Rittergerippe, type Ritterhaltung } from './guardBody';
import { BRICHT, marschiert, SCHLAG, SCHLAGBILDER, schlaegt, SPLITTERT, steht, STERBEBILDER, stirbt } from './guardMoves';
import type { P3 } from './gemHull';
import { bruch, herzglut, rissglut, schlitz, widerschein } from './shine';
import { sichel } from './swipe';

/** Gröber gemalt als die Kleinen: Die Platten sind groß, und der Flächenschlag braucht viel Blatt. */
const MASSSTAB = 33.3;
const FAKTOR = (((1.2 * M) / 1800) * MASSSTAB) / 45.3;
/** Units je Umlauf (zwei Schritte); er läuft 2 Units je Sekunde. */
const WEG = 1.8;
const FPS = 16;

const wesen: Wesen<Rittergerippe> = {
  faktor: FAKTOR, masstab: MASSSTAB, fein: 5, feld: [-800, -2450, 900, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 47, y + 1228];
  },
  leuchte: (l, g, wach) => {
    const k = g.h.glut * wach;
    if (g.h.bruch > 0) return;
    for (const p of risse(g)) rissglut(l, p, 0.85 * k);
    herzglut(l, herz(g), k, g.h.ph, 5);
    widerschein(l, [{ ort: herzort(g), r: 400, k: 0.75 * k }, { ort: g.kopf(90, 20), r: 190, k: 0.25 * k }]);
    schlitz(l, { ort: g.kopf(AUGE.u, AUGE.v), win: (g.h.kw * Math.PI) / 180 + AUGE.w, l: AUGE.l, b: AUGE.b, k: wach });
  },
  merk: (g) => ({ spitze: speerspitze(g.h), hand: g.armN.hand, auge: g.kopf(AUGE.u, AUGE.v) }) as Record<string, P2>,
};
const zu = (h: (i: number) => Ritterhaltung) => (i: number) => gerippe(h(i), MASS);
const koerper = (): P2[] => [[-560, -70], [-330, -90], [-110, -100], [110, -100], [330, -80], [520, -60]];

/** Riss auf der Gehlinie: Er läuft vom Einschlag nach beiden Seiten, vorn und hinter ihm, und verglüht mit den Kristallen. */
function bodenriss(l: Glut, x: number, i: number): void {
  const t = i - SCHLAG + 0.5, k = klemme(1.15 - Math.max(0, t - 2.5) * 0.24);
  if (t < 0 || k <= 0) return;
  for (const [ziel, tempo, seed] of [[-1160, 0.5, 5], [1480, 0.9, 6]] as P3[]) {
    const lang = klemme(t * tempo), punkte = Array.from({ length: 8 }, (_v, q): P2 => [x + ((ziel - x) * lang * q) / 7, -10 - 13 * (q % 2)]);
    rissglut(l, bruch(punkte, 19, seed), k);
  }
}

function treffer(e: Ebenen, l: Glut, i: number): void {
  const bahn = (q: number): [P2, P2] => [speerspitze(schlaegt(i - q), 420), speerspitze(schlaegt(i - q))], spitze = speerspitze(schlaegt(i), schlaegt(i).griff - 170);
  // Die Klinge lädt sich beim Ausholen auf
  const lade = [0, 0, 0, 0.25, 0.5, 0.9, 0.7][i] ?? 0;
  if (lade > 0) l.schein(spitze, 190, [0.5, 0.78, 1], 0.85 * lade).schein(spitze, 80, [0.9, 0.97, 1], 0.7 * lade);
  if (i === SCHLAG - 1) sichel(e, l, { bahn, lang: 0.6, k: 0.6 });
  if (i === SCHLAG) sichel(e, l, { bahn, lang: 1, k: 1.15, glut: 0.5 });
  const x = speerspitze(schlaegt(SCHLAG))[0], ort: P2 = [x, -24], s = (i - SCHLAG + 0.6) / FPS;
  bodenriss(l, x, i);
  if (i === SCHLAG || i === SCHLAG + 1) blitzstern(l, ort, 560, i === SCHLAG ? 1 : 0.4, [0.55, 0.8, 1], 14);
  splitterflug(e, l, { ort, s, gross: 280, zahl: 18, streu: 1.7, seed: 77, staub: 6 });
  splitterflug(e, l, { ort: [-560, -24], s: s - 1.5 / FPS, gross: 210, zahl: 8, streu: 2, seed: 78, staub: 4 });
  // Die Kristalle reißen, ein Bild später zersplittern sie
  if (i === Math.floor(SPLITTERT)) for (const p of dornrisse(schlaegt(i))) rissglut(l, p, 0.9);
  for (const [q, gross] of [[x - 230, 210], [x + 190, 210], [-560, 150], [-880, 120]]) splitterflug(e, l, { ort: [q, -150], s: (i - SPLITTERT) / FPS, gross, zahl: 9, streu: 4.4, seed: Math.round(90 + gross + q / 100), staub: 3 });
}

export const kristallwaechter: Stueck = {
  id: 'gegner/kristallwaechter', masstab: MASSSTAB,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 16, fps: (16 * 2) / WEG, weg: WEG, gerippe: zu((i) => marschiert(i / 16, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, { frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-1240, -2600, 1640, 50], danach: (e, l, _g, i) => treffer(e, l, i) }),
    death: tod(wesen, {
      frames: STERBEBILDER, fps: FPS, gerippe: zu(stirbt), feld: [-1250, -2350, 1250, 50],
      danach: (e, l, _g, i) => splitterflug(e, l, { ort: [40, -760], s: ((i * (STERBEBILDER - 1)) / 13 - BRICHT) / FPS, gross: 420, zahl: 30, streu: 6, seed: 91, staub: 0, farbe: hex('#3a3570') }),
    }, { treffer: [70, -900], von: 12, bis: 18.4, gross: 950, herz: () => [0, -120], koerper, seed: 71 }),
  },
};
