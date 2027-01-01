// Grabräuber (Nil): ersetzt den Gierling, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Er läuft aber als Mensch auf zwei Beinen und greift mit beiden Händen zu.
import { glatt, hex, klemme, M, MASSSTAB, mix, mix3, type Stueck } from '../../core';
import type { Glut } from '../foes/glow';
import { angriff as reisst, HIEB, lauer, lauf, stirbt } from '../foes/greedMoves';
import { gerippe, kralle, type Arm, type Gerippe, type Haltung } from '../foes/greedPose';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, VIOLETT, WEISSGLUT } from '../foes/tones';
import { AUGEN, male } from './robberBody';

const FAKTOR = (0.4 * M) / 660;
/** Umlauf 0,56 s bei 3 Units je Sekunde. */
const WEG = 1.68;
const spitze = (a: Arm): P2 => {
  const k = kralle(a.w, a.spreiz, a.krumm);
  return [a.hand[0] + k[0], a.hand[1] + k[1]];
};

/** Vom Schatten auf allen vieren zum geduckten Menschen: Leib und Kopf höher, Hände vom Boden weg, Fersen tiefer. `k` = wie weit. */
function mensch(h: Haltung, k: number): Haltung {
  const fuss = (w: number) => mix(w, 0.04 + 0.78 * (w - 0.74), 0.55 + 0.45 * k), hand = (y: number) => mix(y, Math.min(-250, y * 0.62 - 210), k);
  return {
    ...h, by: h.by - 44 * k, bx: h.bx + 10 * k, cx: h.cx - 26 * k, cy: h.cy - 76 * k, kx: h.kx - 72 * k, ky: h.ky - 112 * k, lw: fuss(h.lw), rw: fuss(h.rw),
    nx: mix(h.nx, h.nx * 0.72 + 84, k), ny: hand(h.ny), nw: mix(h.nw, h.nw * 0.55 - 0.2, k), fx: mix(h.fx, h.fx * 0.72 + 84, k), fy: hand(h.fy), fw: mix(h.fw, h.fw * 0.55 - 0.3, k),
  };
}
/** Im Hieb greift er so weit aus wie der Gierling, davor und danach steht er wie ein Mensch. */
const angriff = (i: number) => mensch(reisst(i), 1 - glatt(1, 3.6, i) * glatt(14.5, 9.5, i));

const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, fein: 4, feld: [-560, -1000, 800, 60], male,
  anker: (g) => [g.h.cx - 100, g.h.cy + 490],
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: g.h.kw + 0.1, l: a.l, b: 5.6, k: klemme(g.h.auge * wach, 0, 1.4) });
  },
  merk: (g) => ({ spitze: spitze(g.armN), hand: g.armN.hand, auge: g.kopf(4, 2) }),
};
const zu = (h: (i: number) => Haltung) => (i: number) => gerippe(h(i));

/** Krallenspur: vier leuchtende Züge durch die letzten Lagen der nahen Hand. */
function spur(l: Glut, i: number): void {
  const k = i < HIEB - 0.6 || i > HIEB + 1.2 ? 0 : i > HIEB ? 0.55 : 1;
  if (!k) return;
  const lagen = Array.from({ length: 9 }, (_q, n) => gerippe(angriff(mix(i - 1.1, i, n / 8))).armN);
  for (const [n, v] of [-44, -14, 16, 46].entries()) {
    const L = [96, 130, 124, 100][n];
    l.zug(lagen.map((a, q) => {
      const c = Math.cos(a.w), s = Math.sin(a.w);
      return [a.hand[0] + L * c - v * s, a.hand[1] + L * s + v * c, 10 * Math.sin((Math.PI * (q + 0.6)) / 9.4) ** 0.8];
    }), (t, rand) => [mix3(mix3(VIOLETT, MAGENTA, t), mix3(hex('#ff8ae6'), WEISSGLUT, 0.5), klemme(t * 1.6 - 0.6)), k * (0.25 + 0.75 * t) * (1 - 0.6 * rand)]);
  }
}

const mitte = (g: Gerippe): P2[] => [g.rumpf.p(0.1, 0), g.rumpf.p(0.35, -0.3), g.rumpf.p(0.6, 0.3), g.rumpf.p(0.85, -0.2), g.armN.ellbogen, g.beinN.huefte, g.kopf(-20, 0)];

export const grabraeuber: Stueck = {
  id: 'gegner/grabraeuber',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => mensch(lauer(i / 12), 1)) }),
    lauf: bewegung(wesen, { frames: 14, fps: 25, weg: WEG, gerippe: zu((i) => mensch(lauf(i / 14, (WEG * MASSSTAB) / FAKTOR), 1)) }),
    angriff: bewegung(wesen, { frames: 16, fps: 16, gerippe: zu(angriff), feld: [-560, -1100, 900, 60], danach: (_e, l, _g, i) => spur(l, i) }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu((i) => mensch(stirbt(i), 1 - glatt(3, 9, i) * 0.8)), feld: [-700, -1040, 800, 60] }, { treffer: [170, -430], von: 5, bis: 14, gross: 660, herz: (g) => g.rumpf.p(0.63, 0.2), koerper: mitte, seed: 11 }),
  },
};
