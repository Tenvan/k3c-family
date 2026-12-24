// Lava-Golem (Miniboss des Eisenstollens): 1,45 M. Wo er geht, bleibt Feuer am Boden.
import { klemme, M, MASSSTAB, type Ebenen, type Stueck } from '../../core';
import type { Glut } from '../foes/glow';
import { strecke, type P2 } from '../foes/rig';
import { einschlag, flamme, funkenflug } from './bossFire';
import { bewegung, tod, type Boss } from './bossStage';
import { glutwischer } from './bossSwipe';
import { spritzer } from './ember';
import { golem, HOCH, male, SCHLOT, type Golem, type Golemhaltung } from './golemBody';
import { AUGEN, KOPF } from './golemHead';
import { FEUER_AB, lauf, RUFBILDER, ruft, schlaegt, SCHLAG, steht, stirbt, STURZ, TRITT } from './golemMoves';

/** Punkte je Unit: gröber als bei den Gegnern, sonst sprengen fünf Bewegungen mit drei Blättern die 25 MiB. */
const DICHTE = 20.4;
const FAKTOR = ((1.45 * M) / HOCH) * (DICHTE / MASSSTAB);
const FPS = 14;
/** Weg eines Umlaufs in Einheiten. */
const WEG = 760;

const flammhoehe = (feuer: number) => 150 + 430 * feuer;

const boss: Boss<Golem> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-820, -1960, 1000, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 94, y + 895];
  },
  schein: (g) => {
    const k = g.h.glut;
    return [{ ort: g.brust(...SCHLOT), z: 60, r: 170, k: 1.9 * g.h.feuer }, { ort: g.kopf(110, 120), z: 90, r: 130, k: 1.1 * k }, { ort: g.brust(60, 120), z: 170, r: 190, k: 0.6 * k }, { ort: [g.h.hx, 0], z: 120, r: 200, k: 0.6 * k }];
  },
  leuchte: (l: Glut, g, wach, u) => {
    const s = g.brust(...SCHLOT), { feuer, weh } = g.h, k = wach * klemme(feuer * 1.6);
    flamme(l, { ort: [s[0], s[1] + 30], b: 120 + 45 * feuer, h: flammhoehe(feuer), phase: u, takte: 2, seed: 7, neig: -0.12 - weh, k, mulde: 0.3 });
    funkenflug(l, { ort: s, b: 90, h: flammhoehe(feuer) * 0.95, n: 9, phase: u, gross: 13, seed: 12, neig: -0.15 - weh, k });
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u * KOPF, a.v * KOPF), win: (g.h.kw * Math.PI) / 180 + 0.35, l: a.l, b: 11, k: wach });
  },
  merk: (g) => ({ schlot: g.brust(...SCHLOT), hand: g.armN.hand, faust: g.armF.hand, auge: g.kopf(80, -30), maul: g.kopf(120, 110) }),
};
const zu = (h: (i: number) => Golemhaltung) => (i: number) => golem(h(i));

/** Feuerspur: Unter der Sohle glimmt es erst, die Flamme schlägt hoch, sobald der Fuß abhebt. Sie bleibt am Boden stehen, während der Golem weitergeht. */
function spur(l: Glut, u: number): void {
  for (const [seite, vorn] of [[0, TRITT.nah], [0.5, TRITT.fern]]) for (const zurueck of [0, 1]) {
    const alter = ((u + seite) % 1) + zurueck, k = (0.22 * klemme(alter / 0.1) + 0.78 * klemme((alter - 0.54) / 0.2)) * klemme((1.25 - alter) / 0.45) ** 0.8;
    if (alter < 1.25) flamme(l, { ort: [vorn - 30 - alter * WEG, 10], b: 150, h: 250, phase: u, takte: 2, seed: 21 + seite * 8, neig: -0.25, k });
  }
}

/** Zwei glühende Wischer in Faustbreite, von der Höhe über dem Kopf bis zum Aufschlag; im Bild darauf verglühen sie. */
function faustbahn(l: Glut, i: number): void {
  if (i !== SCHLAG && i !== SCHLAG + 1) return;
  const faust = (q: number, nah: boolean): P2 => {
    const g = golem(schlaegt(i - q));
    return nah ? g.armN.hand : g.armF.hand;
  };
  const bahn = (nah: boolean) => (q: number): [P2, P2] => {
    const m = faust(q, nah), w = strecke(faust(q + 0.06, nah), faust(q - 0.06, nah)) - Math.PI / 2, x = Math.cos(w) * 120, y = Math.sin(w) * 120;
    return [[m[0] - x, m[1] - y], [m[0] + x, m[1] + y]];
  };
  for (const nah of [false, true]) glutwischer(l, i === SCHLAG ? { bahn: bahn(nah), ab: 0.1, bis: 0.95, k: nah ? 0.6 : 1 } : { bahn: bahn(nah), ab: 1.15, bis: 1.8, k: 0.35 });
}

/** Faustschlag: Staub und Splitter vom Boden, Lava spritzt aus der Einschlagstelle; ab dem Bild danach schlägt neben den Fäusten Feuer hoch, die Fäuste selbst bleiben frei. */
function treffer(e: Ebenen, l: Glut, i: number): void {
  const s = (i - SCHLAG + 0.7) / FPS, x = 1210, brand = s - 1 / FPS;
  faustbahn(l, i);
  if (s <= 0) return;
  einschlag(e, FAKTOR, x, s, 330, 91);
  l.schein([x, 0], 380, [1, 0.5, 0.16], 0.5 * klemme(1 - s / 0.32) ** 2);
  for (const [n, d] of [-400, -290, 250, 330].entries()) if (brand > 0) flamme(l, { ort: [x + d, 10], b: 82, h: 220 + 90 * ((n * 2) % 3), phase: i / 14 + n * 0.3, takte: 3, seed: 31 + n, neig: d / 2400, k: klemme(brand * 14) * klemme((0.48 - brand) / 0.34) });
  for (const [d, vor, seed] of [[-240, -0.12, 17], [250, 0.12, 18]]) spritzer(e, FAKTOR, { ort: [x + d, -30], s: brand, breit: 90, weit: 360, n: 14, vor, seed });
}

/** Feuerring des Rufs: zwei Feuerwände laufen vom Golem weg nach außen. */
function ring(l: Glut, i: number): void {
  const t = (i - FEUER_AB + 0.6) / (RUFBILDER - FEUER_AB);
  if (t <= 0) return;
  for (const s of [-1, 1]) for (let n = 0; n < 4; n++) {
    const x = s * (150 + (120 + 340 * t ** 0.6) * ((n + 1) / 4)), k = klemme(t * 5 - n * 0.25) * klemme((1 - t) / 0.5);
    flamme(l, { ort: [x, 10], b: 78 + 14 * (n % 3), h: 250 + 90 * ((n * 2 + (s > 0 ? 1 : 0)) % 4), phase: i / RUFBILDER + n * 0.31, takte: 3, seed: 40 + s * 8 + n, neig: s * 0.12, k });
  }
}

const koerper = (g: Golem): P2[] => [g.hals, g.kopf(100, 20), g.brust(0, -180), g.brust(-240, 0), g.brust(200, 40), g.brust(0, 200), g.becken(-140, 0), g.becken(150, 0), g.beinN.knie, g.beinF.knie, g.armF.ellbogen, g.armN.ellbogen];

export const lavagolem: Stueck = {
  id: 'bosse/lava-golem', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(boss, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(boss, { frames: 14, fps: 12, weg: (WEG * FAKTOR) / DICHTE, gerippe: zu((i) => lauf(i / 14, WEG)), danach: (_e, l, _g, i) => spur(l, i / 14) }),
    angriff: bewegung(boss, { frames: 14, fps: FPS, gerippe: zu(schlaegt), feld: [-680, -2080, 1580, 60], danach: (e, l, _g, i) => treffer(e, l, i) }),
    ruf: bewegung(boss, {
      frames: RUFBILDER, fps: 12, gerippe: zu(ruft), feld: [-1040, -2150, 1100, 50],
      danach: (_e, l, _g, i) => ring(l, i),
    }),
    death: tod(boss, {
      frames: 14, fps: 11, gerippe: zu(stirbt), feld: [-880, -1950, 920, 60],
      danach: (e, _l, g, i) => einschlag(e, FAKTOR, g.h.hx + 40, (i - STURZ + 0.4) / 11, 380, 95),
    }, { treffer: [250, -760], von: 6.2, bis: 12.2, gross: 1400, herz: (g) => g.brust(60, 60), koerper, seed: 26, glut: () => 1 }),
  },
};
