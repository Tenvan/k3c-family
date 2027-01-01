// Steinwächter (Nil): ersetzt den Höhlentroll, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Die Statue geht aber aufrecht und schwingt einen Hammer aus Tempelstein.
import { glatt, hex, M, MASSSTAB, type Stueck } from '../../core';
import { aufschlag } from '../foes/dust';
import { plus, richtung, type P2 } from '../foes/rig';
import { waffe, type Waffenhaltung } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { sichel } from '../foes-cave/swoosh';
import { trollgerippe, type Trollgerippe } from '../foes-cave/trollBody';
import { lauf, SCHLAG, SCHLAGBILDER, schlaegt, steht, stirbt } from '../foes-cave/trollMoves';
import { HAMMER, kopfkreuz, male, risse } from './stoneBody';
import { AUGEN } from './stoneHead';
import { GLUT, spaltglut } from './stoneSkin';

/** Bildpunkte je Unit: Er ist groß genug, dass man die gröbere Malweise nicht sieht. */
const DICHTE = 27.5;
/** Höhe des Trolls im Stand in Einheiten; daraus der Maßstab. */
const HOCH = 950;
const FAKTOR = ((1.1 * M) / HOCH) * (DICHTE / MASSSTAB);
/** Umlauf 0,95 s bei 2 Units je Sekunde. */
const WEG = 1.9;
const FPS = 14;
const spitze = (h: Waffenhaltung, l = HAMMER): P2 => plus(waffe(h), richtung(h.kwi, l));

const wesen: Wesen<Trollgerippe> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-720, -1340, 860, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x, y + 550];
  },
  leuchte: (l, g, wach) => {
    const K = kopfkreuz(g), win = (g.h.kw * Math.PI) / 180;
    for (const a of AUGEN) l.auge({ ort: K(a.u, a.v), win: win + 0.05, l: a.l, b: a.b, k: wach });
    for (const p of risse(g)) spaltglut(l, p, wach);
    for (const [p, r] of [[g.armN.ellbogen, 90], [g.beinN.knie, 90], [g.armF.ellbogen, 80]] as [P2, number][]) l.schein(p, r, GLUT, 0.14 * wach);
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: kopfkreuz(g)(60, -22) }),
};
/** Die Statue richtet sich auf: Kopf über den Schultern, der ferne Arm hängt frei, statt sich auf die Faust zu stützen. `k` = wie weit. */
function aufrecht(h: Waffenhaltung, k: number): Waffenhaltung {
  const frei = k * (1 - Math.min(1, Math.max(0, h.zwei)));
  return { ...h, bw: h.bw * (1 - 0.35 * k), kx: h.kx - 128 * k - 46 * (1 - k), ky: h.ky - 176 * k - 90 * (1 - k), vx: h.vx + (150 + h.vx * 0.42 - h.vx) * frei, vy: h.vy - 210 * frei };
}
const zu = (h: (i: number) => Waffenhaltung, k: (i: number) => number = () => 1) => (i: number) => trollgerippe(aufrecht(h(i), k(i)));
/** Wie weit er im Schlag aufrecht steht: Beim Aufprall beugt er sich wie der Troll über den Hammer. */
const imSchlag = (i: number) => 1 - 0.7 * glatt(4.5, 7, i) * glatt(13.5, 10, i);
const koerper = (g: Trollgerippe): P2[] => [g.kopf(40, 0), g.brust(-120, -160), g.brust(60, -160), g.brust(140, 60), g.brust(-140, 80), g.becken(0, 0), g.beinN.knie, g.beinF.knie, g.armF.ellbogen, g.armN.ellbogen];

export const steinwaechter: Stueck = {
  id: 'gegner/steinwaechter', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 5, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 16, fps: (16 * 2) / WEG, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * DICHTE) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt, imSchlag), feld: [-980, -1900, 1500, 50],
      danach: (e, l, _g, i) => {
        // Bild 6 zeigt den Ansatz, Bild 7 die ganze Spur in der Breite des Keulenkopfs
        const bahn = (q: number): [P2, P2] => [spitze(schlaegt(i - q), 340), spitze(schlaegt(i - q), HAMMER + 10)];
        if (i === SCHLAG - 1) sichel(e, l, { bahn, lang: 0.5, k: 0.7, glut: 0.4, farbe: hex('#bff4ea') });
        if (i === SCHLAG) sichel(e, l, { bahn, lang: 1, k: 1.1, glut: 0.42, farbe: hex('#bff4ea') });
        aufschlag(e, FAKTOR, spitze(schlaegt(SCHLAG), 480)[0], (i - SCHLAG + 0.6) / FPS, 330);
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt, (i) => 1 - 0.8 * glatt(2, 7, i)), feld: [-900, -1400, 900, 50] }, { treffer: [170, -560], von: 8.4, bis: 15.2, gross: 1000, herz: (g) => g.brust(40, 40), koerper, seed: 51 }),
  },
};
