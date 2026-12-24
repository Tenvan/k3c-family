// Zombie (0,7 M): ein verschütteter Bergmann. Er schlurft, zieht ein Bein und die Hacke nach und schlägt langsam, aber schwer zu.
import { hex, M, MASSSTAB, mix, type Stueck } from '../../core';
import { zwischen, type P2 } from '../foes/rig';
import { gerippe, waffe } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { BLATT } from './miner';
import { einschlagen } from './rubble';
import { sichel } from './swoosh';
import { male, MASS, spitze, type Zombiegerippe, type Zombiehaltung } from './zombieBody';
import { AUGEN } from './zombieHead';
import { HIEB, HIEBBILDER, lauf, schlaegt, steht, stirbt } from './zombieMoves';

/** Helmkamm im Stand in Einheiten. */
const HOCH = 990;
const FAKTOR = (0.7 * M) / HOCH;
/** Umlauf 0,85 s bei 2 Units je Sekunde. */
const WEG = 1.7;
const FPS = 16;

const wesen: Wesen<Zombiegerippe> = {
  faktor: FAKTOR, fein: 5, feld: [-620, -1080, 620, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 110, y + 612];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: ((g.h.bw + g.h.kw) * Math.PI) / 180 * 0.5 + 0.05, l: a.l, b: 6, k: wach * 0.62 });
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(76, -8) }),
};
const zu = (h: (i: number) => Zombiehaltung) => (i: number) => gerippe(h(i), MASS);
/** Woraus im Tod Rauch steigt: Er kniet da schon, alles liegt darum auf Höhe des Haufens. */
const koerper = (g: Zombiegerippe): P2[] => [g.kopf(0, 0), g.brust(-40, -70), g.brust(40, 0), g.brust(-60, 80), g.becken(0, 0), g.beinN.knie, g.beinF.knie, g.beinN.knoechel, g.armF.ellbogen].map(([x, y]) => [g.h.hx + 1.3 * (x - g.h.hx), Math.max(y, -200)]);

export const zombie: Stueck = {
  id: 'gegner/zombie',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 16, fps: (16 * 2) / WEG, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: HIEBBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-900, -1560, 1060, 50],
      danach: (e, l, _g, i) => {
        // Der Außenrand der Spur ist die Bahn des Blatts, darum hört sie genau hinter ihm auf. Gedreht wird gleichmäßig von Bild zu Bild.
        const w0 = schlaegt(i - 1).kwi, w1 = schlaegt(i).kwi, bahn = (q: number): [P2, P2] => {
          const h = schlaegt(i - q), s = spitze({ ...h, kwi: mix(w1, w0, q) }, -BLATT * 0.12);
          return [zwischen(s, waffe(h), 0.36), s];
        }, farbe = hex('#f4e6d2');
        if (i === HIEB - 1) sichel(e, l, { bahn, lang: 0.7, k: 0.5, glut: 0.25, farbe, hinter: true });
        if (i === HIEB) sichel(e, l, { bahn, lang: 1, k: 0.95, glut: 0.35, farbe, hinter: true });
        einschlagen(e, l, { x: spitze(schlaegt(HIEB))[0] + 95, s: (i - HIEB + 0.5) / FPS, gross: 230 });
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-900, -1160, 760, 50] }, { treffer: [90, -600], von: 8, bis: 15, gross: 860, herz: (g) => g.brust(20, 0), koerper, seed: 37 }),
  },
};
