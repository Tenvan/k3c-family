// Sachsenkrieger (Britannien): ersetzt den Goblin, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Ein Plünderer mit Nasenhelm, Rundschild und Bartaxt.
import { M, MASSSTAB, type Stueck } from '../../core';
import { aufschlag, wischer } from '../foes/dust';
import { SCHLAG, SCHLAGBILDER } from '../foes/goblinMoves';
import { plus, richtung, type P2 } from '../foes/rig';
import { gerippe, waffe, type Waffenhaltung } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { versenkt } from './ground';
import { male, type Sachsengerippe } from './saxonBody';
import { AUGEN, AXT } from './saxonGear';
import { lauf, MASS, schlaegt, steht, stirbt } from './saxonMoves';

const FAKTOR = (0.6 * M) / 1060;
/** Umlauf 0,6 s bei 4 Units je Sekunde. */
const WEG = 2.4;
const FPS = 16;
const spitze = (h: Waffenhaltung, l = AXT): P2 => plus(waffe(h), richtung(h.kwi, l));

const wesen: Wesen<Sachsengerippe> = {
  faktor: FAKTOR, fein: 4, feld: [-960, -1260, 720, 60], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 60, y + 660];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: (g.h.kw * Math.PI) / 180 + 0.16, l: a.l, b: 7, k: wach });
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(84, -5) }),
};
const zu = (h: (i: number) => Waffenhaltung) => (i: number) => gerippe(h(i), MASS);
const koerper = (g: Sachsengerippe): P2[] => [g.hals, g.brust(0, -60), g.brust(-80, 60), g.brust(90, 60), g.becken(-60, 0), g.becken(80, 10), g.beinN.knie, g.beinF.knie, g.armF.ellbogen];

export const sachsenkrieger: Stueck = {
  id: 'gegner/sachsenkrieger',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 16, fps: 26.7, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-960, -1760, 1460, 60],
      danach: (e, _l, _g, i) => {
        const bahn = (q: number): [P2, P2] => [spitze(schlaegt(i - q), 400), spitze(schlaegt(i - q), AXT + 50)];
        wischer(e, FAKTOR, bahn, 0.75, i > 3.5 && i <= SCHLAG ? 0.85 : 0);
        if (i >= SCHLAG && i < 10) versenkt(e);
        aufschlag(e, FAKTOR, spitze(schlaegt(SCHLAG), 560)[0], (i - SCHLAG + 0.6) / FPS, 340);
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-1100, -1320, 760, 60] }, { treffer: [200, -600], von: 6, bis: 14, gross: 1000, herz: (g) => g.brust(20, 30), koerper, seed: 62 }),
  },
};
