// Schmelz-Titan (Endboss des Eisenstollens): 2,2 M bis zu den Kronenspitzen. Er rührt sich nicht vom Fleck, darum gibt es keinen Lauf.
import { klemme, M, MASSSTAB, type Ebenen, type Stueck } from '../../core';
import type { Glut } from '../foes/glow';
import { plus, richtung, type P2 } from '../foes/rig';
import { einschlag, flamme, funkenflug } from './bossFire';
import { bewegung, tod, type Boss } from './bossStage';
import { glutwischer } from './bossSwipe';
import { spritzer } from './ember';
import { hammerkopf, HOCH, male, schulterteil, titan, type Titan, type Titanhaltung } from './titanBody';
import { SCHLOT } from './titanGear';
import { KOPF } from './titanHammer';
import { AUGEN, DREH, TIEGEL } from './titanHead';
import { KNIET, LIEGT, ruft, schlaegt, SCHLAG, steht, stirbt, STOSS } from './titanMoves';

/** Punkte je Unit: gröber als bei den Gegnern, sonst sprengt die Größe die 35 MiB. */
const DICHTE = 19;
const FAKTOR = ((2.2 * M) / HOCH) * (DICHTE / MASSSTAB);

const boss: Boss<Titan> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-940, -2420, 1620, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 20, y + 1220];
  },
  schein: (g) => {
    const { feuer, krone } = g.h;
    return [{ ort: g.brust(62, 60), z: 130, r: 300, k: 1.7 * feuer }, { ort: g.kopf(...TIEGEL), z: 70, r: 200, k: 1.5 * krone }, { ort: schulterteil(g, -1).hin(...SCHLOT), z: 60, r: 130, k: 1.2 * krone }, { ort: [g.h.hx, 40], z: 160, r: 330, k: 0.7 }];
  },
  leuchte: (l: Glut, g, wach, u) => {
    const { krone, weh } = g.h, k = wach * klemme(krone * 1.6), t = g.kopf(...TIEGEL), s = schulterteil(g, -1).hin(...SCHLOT);
    flamme(l, { ort: [t[0], t[1] + 50], b: 215, h: 130 + 430 * krone, phase: u, takte: 2, seed: 7, neig: -0.05 - weh, k, mulde: 0.12 });
    flamme(l, { ort: [s[0], s[1] + 10], b: 70, h: 80 + 260 * krone, phase: u + 0.4, takte: 2, seed: 9, neig: -0.1 - weh, k, mulde: 0.1 });
    funkenflug(l, { ort: t, b: 170, h: 100 + 300 * krone, n: 10, phase: u, gross: 16, seed: 12, neig: -0.1 - weh, k });
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u - DREH * g.h.blick, a.v), win: (g.h.kw * Math.PI) / 180 + (a.u < 100 ? 0.22 : -0.12), l: a.l, b: 13, k: wach * klemme(g.h.glut * 3) });
  },
  merk: (g) => ({ hammer: hammerkopf(g.h), hand: g.armF.hand, esse: g.brust(62, -20), auge: g.kopf(120, -34) }),
};
const zu = (h: (i: number) => Titanhaltung) => (i: number) => titan(h(i));

const FPS = 14;
/** Hammerschlag: glühender Wischer, dann bersten Boden und Lava. */
function treffer(e: Ebenen, l: Glut, i: number): void {
  const bahn = (q: number): [P2, P2] => {
    const h = schlaegt(i - q), m = hammerkopf(h);
    return [plus(m, richtung(h.kwi, -KOPF.h)), plus(m, richtung(h.kwi, KOPF.h))];
  };
  // Der Bogen beginnt hinter dem Kopf und verglüht im Bild darauf
  if (i === SCHLAG) glutwischer(l, { bahn, ab: 0.16, bis: 1.25, k: 1 });
  if (i === SCHLAG + 1) glutwischer(l, { bahn, ab: 1.3, bis: 1.9, k: 0.4 });
  const s = (i - SCHLAG + 0.7) / FPS, [x] = hammerkopf(schlaegt(SCHLAG));
  if (s <= 0) return;
  einschlag(e, FAKTOR, x, s, 420, 92);
  l.schein([x, -60], 460, [1, 0.5, 0.16], 0.8 * klemme(1 - s / 0.32) ** 2);
  for (const [n, d] of [-310, -110, 110, 230].entries()) flamme(l, { ort: [x + d, 12], b: 112, h: 330 + 120 * ((n * 2) % 3), phase: i / 14 + n * 0.3, takte: 3, seed: 31 + n, neig: d / 2400, k: klemme(s * 12) * klemme((0.55 - s) / 0.36) });
  spritzer(e, FAKTOR, { ort: [x, -30], s, weit: 480, n: 30, vor: -0.05, seed: 17 });
}

/** Stoß des Stiels: Funken am Boden, Feuerzungen zu beiden Seiten der Stiefel. */
function stoss(e: Ebenen, l: Glut, i: number): void {
  const x = ruft(STOSS).vx + 20, s = (i - STOSS + 0.6) / 12, t = (i - STOSS + 0.6) / (14 - STOSS);
  if (s <= 0) return;
  einschlag(e, FAKTOR, x, s, 260, 93);
  l.schein([x, -30], 300, [1, 0.5, 0.16], 0.7 * klemme(1 - s / 0.35) ** 2);
  for (const [n, fx] of [-640, -470, 20, 560, x + 130].entries()) flamme(l, { ort: [fx, 12], b: 105, h: 300 + 130 * ((n * 2) % 3), phase: i / 14 + n * 0.3, takte: 3, seed: 51 + n, k: klemme(t * 6 - 0.2 * n) * klemme((1 - t) / 0.5) });
}

/** Zusammenbruch: Staub unter jedem Knie, wenn es aufschlägt, und unter dem Hammerkopf. */
function sturz(e: Ebenen, g: Titan, i: number): void {
  einschlag(e, FAKTOR, g.beinF.knie[0] + 60, (i - KNIET[0] + 0.5) / 10, 300, 96);
  einschlag(e, FAKTOR, g.beinN.knie[0] - 60, (i - KNIET[1] + 0.5) / 10, 380, 97);
  einschlag(e, FAKTOR, hammerkopf(stirbt(LIEGT))[0], (i - LIEGT + 0.3) / 10, 240, 98);
}

const koerper = (g: Titan): P2[] => [g.hals, g.kopf(0, -60), g.brust(0, -200), g.brust(-420, 0), g.brust(420, 40), g.brust(0, 300), g.becken(-260, 0), g.becken(260, 0), g.beinN.knie, g.beinF.knie, g.armF.ellbogen, g.armN.ellbogen, hammerkopf(g.h)];

export const schmelztitan: Stueck = {
  id: 'bosse/schmelz-titan', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(boss, { frames: 12, fps: 5, gerippe: zu((i) => steht(i / 12)) }),
    angriff: bewegung(boss, { frames: 14, fps: FPS, gerippe: zu(schlaegt), feld: [-1030, -2700, 1690, 50], danach: (e, l, _g, i) => treffer(e, l, i) }),
    ruf: bewegung(boss, { frames: 14, fps: 12, gerippe: zu(ruft), feld: [-1150, -2600, 1620, 50], danach: (e, l, _g, i) => stoss(e, l, i) }),
    death: tod(boss, {
      frames: 14, fps: 10, gerippe: zu(stirbt), feld: [-1010, -2400, 1600, 50],
      danach: (e, _l, g, i) => sturz(e, g, i),
    }, { treffer: [150, -1240], von: 6.6, bis: 12.4, gross: 2000, herz: (g) => g.brust(62, -20), koerper, seed: 36, glut: () => 1 }),
  },
};
