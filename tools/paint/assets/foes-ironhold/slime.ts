// Lavaschleim (0,5 M): zähe Glut unter einem Panzer aus erkalteten Schollen.
import { M, MASSSTAB, type Stueck } from '../../core';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { entfache } from './ember';
import { male } from './slimeBody';
import { augen, lippen } from './slimeHead';
import { klatscht, kriecht, SCHLAG, steht, stirbt } from './slimeMoves';
import { leib, type Leib, type Pose } from './slimePose';
import { platsch } from './slimeSplash';

const FAKTOR = (0.5 * M) / 830;
/** Units je Umlauf; bei 3 Units je Sekunde 0,5 s. */
const WEG = 1.5;
const FPS = 16, SCHRITTE = 15;

const wesen: Wesen<Leib> = {
  faktor: FAKTOR, fein: 4, feld: [-1300, -1100, 1100, 45], male,
  anker: (g) => {
    const [x, y] = g.haut(0.5, 0.5);
    return [x - 50, y + 390];
  },
  leuchte: (l, g, wach) => {
    entfache(l.e, g.o.glut * (0.25 + 0.75 * wach), 6, 0.45);
    for (const [i, ort] of augen(g).entries()) l.auge({ ort, win: i ? -0.12 : 0.3, l: i ? 27 : 33, b: 11, k: wach });
  },
  merk: (g) => ({ spitze: lippen(g).unten(0.9), hand: lippen(g).unten(0.5), auge: augen(g)[0] }),
};
const zu = (h: (i: number) => Pose) => (i: number) => leib(h(i));
const koerper = (g: Leib): P2[] => [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 0.96].map((u, i) => g.haut(u, i % 2 ? 0.75 : 0.4));

export const lavaschleim: Stueck = {
  id: 'gegner/lavaschleim',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: SCHRITTE, fps: (SCHRITTE * 3) / WEG, weg: WEG, gerippe: zu((i) => kriecht(i / SCHRITTE, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: 14, fps: FPS, gerippe: zu(klatscht), feld: [-1000, -1500, 1720, 45],
      danach: (e, _l, _g, i) => platsch(e, FAKTOR, leib(klatscht(SCHLAG)).haut(1, 0)[0], (i - SCHLAG) / FPS),
    }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu(stirbt), feld: [-1150, -1300, 1250, 45] }, { treffer: [450, -430], von: 6.6, bis: 14.5, gross: 900, herz: (g) => g.haut(0.5, 0.4), koerper, seed: 34 }),
  },
};
