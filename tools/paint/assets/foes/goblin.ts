// Goblin: 0,52 M, gedrungen und breit, mit einer Keule, die Mauern zertrümmert.
import { M, MASSSTAB, type Stueck } from '../../core';
import { KEULE } from './club';
import { aufschlag, wischer } from './dust';
import { male, MASS } from './goblinBody';
import { AUGEN } from './goblinHead';
import { lauf, schlaegt, SCHLAG, SCHLAGBILDER, steht, stirbt } from './goblinMoves';
import { plus, richtung, type P2 } from './rig';
import { gerippe, waffe, type Gerippe, type Waffenhaltung } from './skeleton';
import { bewegung, tod, type Wesen } from './stage';

type G1 = Gerippe<Waffenhaltung>;
const FAKTOR = (0.52 * M) / 942;
/** Umlauf 0,6 s bei 4 Units je Sekunde. */
const WEG = 2.4;
const FPS = 16;
const spitze = (h: Waffenhaltung, l = KEULE): P2 => plus(waffe(h), richtung(h.kwi, l));

const wesen: Wesen<G1> = {
  faktor: FAKTOR, fein: 4, feld: [-1050, -1250, 720, 60], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 80, y + 605];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: (g.h.kw * Math.PI) / 180 + 0.12, l: a.l, b: 7.5, k: wach });
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(110, -35) }),
};
const zu = (h: (i: number) => Waffenhaltung) => (i: number) => gerippe(h(i), MASS);
const koerper = (g: G1): P2[] => [g.hals, g.brust(0, -60), g.brust(-80, 60), g.brust(90, 60), g.becken(-60, 0), g.becken(80, 10), g.beinN.knie, g.beinF.knie, g.armF.ellbogen];

export const goblin: Stueck = {
  id: 'gegner/goblin',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 16, fps: 26.7, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-1000, -1700, 1500, 60],
      danach: (e, _l, _g, i) => {
        const bahn = (q: number): [P2, P2] => [spitze(schlaegt(i - q), 430), spitze(schlaegt(i - q), KEULE)];
        wischer(e, FAKTOR, bahn, 0.75, i > 3.5 && i <= SCHLAG ? 0.85 : 0);
        aufschlag(e, FAKTOR, spitze(schlaegt(SCHLAG), 560)[0], (i - SCHLAG + 0.6) / FPS, 390);
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-1100, -1250, 760, 60] }, { treffer: [230, -560], von: 6, bis: 14, gross: 950, herz: (g) => g.brust(40, 40), koerper, seed: 12 }),
  },
};
