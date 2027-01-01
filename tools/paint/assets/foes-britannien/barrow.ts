// Hügelgrabkrieger (Britannien): ersetzt das Skelett, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Ein Häuptling, der mit Helm, Halsreif und Blattschwert bestattet wurde.
import { hex, M, MASSSTAB, type Stueck } from '../../core';
import type { Knochengerippe } from '../foes-cave/skeletonBody';
import { AUGEN } from '../foes-cave/skeletonHead';
import { HIEB, HIEBBILDER, lauf, schlaegt, steht, stirbt } from '../foes-cave/skeletonMoves';
import { MASS } from '../foes-cave/skeletonBody';
import { sichel } from '../foes-cave/swoosh';
import { plus, richtung, type P2 } from '../foes/rig';
import { gerippe, waffe, type Waffenhaltung } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { male } from './barrowBody';
import { KLINGE } from './barrowGear';
import { versenkt } from './ground';

/** Maßstab des Skeletts; Helm und Hörner ragen darüber hinaus. */
const FAKTOR = (0.65 * M) / 1040, WEG = 1.8, FPS = 16;
const spitze = (h: Waffenhaltung, l = KLINGE): P2 => plus(waffe(h), richtung(h.kwi, l));

const wesen: Wesen<Knochengerippe> = {
  faktor: FAKTOR, fein: 4, feld: [-660, -1400, 860, 50], male,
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
const koerper = (g: Knochengerippe): P2[] => [g.kopf(0, 0), g.brust(0, -60), g.brust(0, 40), g.becken(0, 0), g.beinN.knie, g.beinF.knie, g.armF.ellbogen, g.armN.ellbogen].map(([x, y]) => [x, Math.max(y, -170)]);

export const huegelgrabkrieger: Stueck = {
  id: 'gegner/huegelgrabkrieger',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 7, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 16, fps: 26.7, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: HIEBBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-800, -1640, 1080, 50],
      danach: (e, l, _g, i) => {
        versenkt(e);
        const farbe = hex('#ffdc9a'), bahn = (q: number): [P2, P2] => [spitze(schlaegt(i - q), 200), spitze(schlaegt(i - q), KLINGE)];
        if (i === HIEB - 1) sichel(e, l, { bahn, lang: 0.5, k: 0.5, glut: 0.35, farbe, hinter: true });
        if (i === HIEB) sichel(e, l, { bahn, lang: 1, k: 1, glut: 0.5, farbe, hinter: true });
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: stirbt, feld: [-860, -1450, 860, 50] }, { treffer: [40, -700], von: 8.2, bis: 15, gross: 900, herz: (g) => g.brust(0, 0), koerper, seed: 65 }),
  },
};
