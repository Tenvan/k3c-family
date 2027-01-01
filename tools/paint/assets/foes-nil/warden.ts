// Grabwächter (Nil): ersetzt das Skelett, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Er schlägt mit der Königskeule, am fernen Arm trägt er den hohen Schild.
import { M, MASSSTAB, type Stueck } from '../../core';
import { plus, richtung, type P2 } from '../foes/rig';
import { gerippe, waffe, type Waffenhaltung } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MASS, type Knochengerippe } from '../foes-cave/skeletonBody';
import { AUGEN } from '../foes-cave/skeletonHead';
import { HIEB, HIEBBILDER, lauf, schlaegt, steht, stirbt } from '../foes-cave/skeletonMoves';
import { sichel } from '../foes-cave/swoosh';
import { male } from './wardenBody';
import { KEULE } from './wardenGear';

/** Scheitel im Stand in Einheiten. */
const HOCH = 1040;
const FAKTOR = (0.65 * M) / HOCH;
/** Umlauf 0,6 s bei 3 Units je Sekunde. */
const WEG = 1.8;
const FPS = 16;
const spitze = (h: Waffenhaltung, l = KEULE): P2 => plus(waffe(h), richtung(h.kwi, l));

const wesen: Wesen<Knochengerippe> = {
  faktor: FAKTOR, fein: 5, feld: [-560, -1240, 860, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 60, y + 720];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: 0.1, l: a.l, b: 9, k: wach });
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(70, -20) }),
};
const zu = (h: (i: number) => Waffenhaltung) => (i: number) => gerippe(h(i), MASS);
/** Woraus im Tod Rauch steigt. Der Schädel fällt noch, wenn die ersten Schwaden kommen: Alles liegt darum schon auf Höhe des Haufens. */
const koerper = (g: Knochengerippe): P2[] => [g.kopf(0, 0), g.brust(0, -60), g.brust(0, 40), g.becken(0, 0), g.beinN.knie, g.beinF.knie, g.armF.ellbogen, g.armN.ellbogen].map(([x, y]) => [x, Math.max(y, -170)]);

export const grabwaechter: Stueck = {
  id: 'gegner/grabwaechter',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 7, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 16, fps: 26.7, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: HIEBBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-760, -1600, 1080, 50],
      danach: (e, l, _g, i) => {
        // Bild 5 zeigt nur den Ansatz, Bild 6 zieht die Spur von dort bis zum Treffer durch
        const bahn = (q: number): [P2, P2] => [spitze(schlaegt(i - q), 200), spitze(schlaegt(i - q), KEULE)];
        if (i === HIEB - 1) sichel(e, l, { bahn, lang: 0.5, k: 0.6, glut: 0.4 });
        if (i === HIEB) sichel(e, l, { bahn, lang: 1, k: 1.1, glut: 0.6 });
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: stirbt, feld: [-760, -1300, 860, 50] }, { treffer: [40, -700], von: 8.2, bis: 15, gross: 860, herz: (g) => g.brust(0, 0), koerper, seed: 31 }),
  },
};
