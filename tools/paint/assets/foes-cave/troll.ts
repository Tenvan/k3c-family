// Höhlentroll: 1,1 M, der Brecher der Höhle. Langsam, aber wo seine Keule niedergeht, bleibt nichts stehen.
import { M, MASSSTAB, type Stueck } from '../../core';
import { aufschlag } from '../foes/dust';
import { plus, richtung, type P2 } from '../foes/rig';
import { waffe, type Waffenhaltung } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { sichel } from './swoosh';
import { male, trollgerippe, type Trollgerippe } from './trollBody';
import { KEULE } from './trollGear';
import { augen } from './trollHead';
import { lauf, SCHLAG, SCHLAGBILDER, schlaegt, steht, stirbt } from './trollMoves';

/** Bildpunkte je Unit: Er ist groß genug, dass man die gröbere Malweise nicht sieht. */
const DICHTE = 27.5;
/** Spitzen der Zapfen im Stand in Einheiten. */
const HOCH = 950;
const FAKTOR = ((1.1 * M) / HOCH) * (DICHTE / MASSSTAB);
/** Umlauf 0,95 s bei 2 Units je Sekunde. */
const WEG = 1.9;
const FPS = 14;
const spitze = (h: Waffenhaltung, l = KEULE): P2 => plus(waffe(h), richtung(h.kwi, l));

const wesen: Wesen<Trollgerippe> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-720, -1260, 860, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x, y + 550];
  },
  leuchte: (l, g, wach) => augen(l, g.kopf, wach),
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(100, -42) }),
};
const zu = (h: (i: number) => Waffenhaltung) => (i: number) => trollgerippe(h(i));
const koerper = (g: Trollgerippe): P2[] => [g.kopf(40, 0), g.brust(-120, -160), g.brust(60, -160), g.brust(140, 60), g.brust(-140, 80), g.becken(0, 0), g.beinN.knie, g.beinF.knie, g.armF.ellbogen, g.armN.ellbogen];

export const hoehlentroll: Stueck = {
  id: 'gegner/hoehlentroll', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 5, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 16, fps: (16 * 2) / WEG, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * DICHTE) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-980, -1900, 1500, 50],
      danach: (e, l, _g, i) => {
        // Bild 6 zeigt den Ansatz, Bild 7 die ganze Spur in der Breite des Keulenkopfs
        const bahn = (q: number): [P2, P2] => [spitze(schlaegt(i - q), 340), spitze(schlaegt(i - q), KEULE + 10)];
        if (i === SCHLAG - 1) sichel(e, l, { bahn, lang: 0.5, k: 0.7, glut: 0.4 });
        if (i === SCHLAG) sichel(e, l, { bahn, lang: 1, k: 1.1, glut: 0.42 });
        aufschlag(e, FAKTOR, spitze(schlaegt(SCHLAG), 480)[0], (i - SCHLAG + 0.6) / FPS, 330);
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-900, -1300, 900, 50] }, { treffer: [170, -560], von: 8.4, bis: 15.2, gross: 1000, herz: (g) => g.brust(40, 40), koerper, seed: 51 }),
  },
};
