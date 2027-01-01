// Schakalkrieger (Nil): ersetzt den Goblin, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Er steht aufrecht und schlägt mit dem Sichelschwert.
import { hex, M, MASSSTAB, type Stueck } from '../../core';
import { aufschlag, wischer } from '../foes/dust';
import { lauf, schlaegt, SCHLAG, SCHLAGBILDER, steht, stirbt } from '../foes/goblinMoves';
import { plus, richtung, type P2 } from '../foes/rig';
import { gerippe, waffe, type Gerippe, type Waffenhaltung } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { AUGEN, KLINGE, MASS, male } from './jackalBody';

type G1 = Gerippe<Waffenhaltung>;
const FAKTOR = (0.52 * M) / 942;
/** Umlauf 0,6 s bei 4 Units je Sekunde. */
const WEG = 2.4;
const FPS = 16;
const spitze = (h: Waffenhaltung, l = KLINGE): P2 => plus(waffe(h), richtung(h.kwi, l));

const wesen: Wesen<G1> = {
  faktor: FAKTOR, fein: 4, feld: [-1050, -1420, 720, 60], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 50, y + 640];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: (g.h.kw * Math.PI) / 180 + 0.1, l: a.l, b: 6.5, k: wach });
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(57, -39) }),
};
/** Der Krieger steht gerade: kaum Buckel, Kopf über den Schultern. Liegt er, bleibt die Lage beim Alten. */
function aufrecht(h: Waffenhaltung): Waffenhaltung {
  return { ...h, bw: h.bw > 0 ? h.bw * 0.62 - 3 : h.bw, kx: h.kx - 92, ky: h.ky - 92, kw: h.kw + 4 };
}
const zu = (h: (i: number) => Waffenhaltung) => (i: number) => gerippe(aufrecht(h(i)), MASS);
const koerper = (g: G1): P2[] => [g.hals, g.brust(0, -60), g.brust(-60, 60), g.brust(70, 60), g.becken(-50, 0), g.becken(60, 10), g.beinN.knie, g.beinF.knie, g.armF.ellbogen];

export const schakalkrieger: Stueck = {
  id: 'gegner/schakalkrieger',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 16, fps: 26.7, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-1000, -1750, 1500, 60],
      danach: (e, _l, _g, i) => {
        const bahn = (q: number): [P2, P2] => [spitze(schlaegt(i - q), 430), spitze(schlaegt(i - q), KLINGE)];
        wischer(e, FAKTOR, bahn, 0.75, i > 3.5 && i <= SCHLAG ? 0.9 : 0, hex('#ffdf9a'));
        aufschlag(e, FAKTOR, spitze(schlaegt(SCHLAG), 560)[0], (i - SCHLAG + 0.6) / FPS, 360);
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-1150, -1420, 860, 60] }, { treffer: [200, -620], von: 6, bis: 14, gross: 950, herz: (g) => g.brust(20, 20), koerper, seed: 12 }),
  },
};
