// Gierling: der häufigste Gegner, 0,40 M. Schwarzer, zottiger Schatten mit Knochengesicht, der geduckt schleicht und mit beiden Krallen reißt.
import { hex, klemme, M, MASSSTAB, mix, mix3, type Stueck } from '../../core';
import type { Glut } from './glow';
import { male } from './greedBody';
import { AUGEN } from './greedHead';
import { angriff, HIEB, lauer, lauf, stirbt } from './greedMoves';
import { gerippe, kralle, type Arm, type Gerippe, type Haltung } from './greedPose';
import { bewegung, tod, type Wesen } from './stage';
import { MAGENTA, VIOLETT, WEISSGLUT } from './tones';
import type { P2 } from './rig';

const FAKTOR = (0.4 * M) / 660;
/** Umlauf 0,56 s bei 3 Units je Sekunde. */
const WEG = 1.68;
const spitze = (a: Arm): P2 => {
  const k = kralle(a.w, a.spreiz, a.krumm);
  return [a.hand[0] + k[0], a.hand[1] + k[1]];
};

const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, fein: 4, feld: [-560, -1000, 800, 60], male,
  anker: (g) => [g.h.cx - 100, g.h.cy + 490],
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: g.h.kw + a.w, l: a.l, b: 4.8, k: klemme(g.h.auge * wach, 0, 1.4) });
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

export const gierling: Stueck = {
  id: 'gegner/gier',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => lauer(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: 25, weg: WEG, gerippe: zu((i) => lauf(i / 14, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, { frames: 16, fps: 16, gerippe: zu(angriff), feld: [-560, -1100, 900, 60], danach: (_e, l, _g, i) => spur(l, i) }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu(stirbt), feld: [-700, -1040, 800, 60] }, { treffer: [170, -430], von: 5, bis: 14, gross: 660, herz: (g) => g.rumpf.p(0.63, 0.2), koerper: mitte, seed: 11 }),
  },
};
