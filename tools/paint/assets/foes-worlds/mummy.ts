// Mumie (Nil, 0,7 M): ersetzt den Zombie, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Ein Grabwächter, der seine Bronzeaxt nachschleift und schwer zuschlägt.
import { hex, klemme, M, MASSSTAB, mix, type Ebenen, type Stueck } from '../../core';
import { zwischen, type P2 } from '../foes/rig';
import { gerippe, waffe } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { BLATT } from '../foes-mine/miner';
import { einschlagen } from '../foes-mine/rubble';
import { sichel } from '../foes-mine/swoosh';
import { MASS, spitze, type Zombiehaltung } from '../foes-mine/zombieBody';
import { HIEB, HIEBBILDER, lauf, schlaegt, steht, stirbt } from '../foes-mine/zombieMoves';
import { male, type Mumiengerippe } from './mummyBody';
import { AUGEN } from './mummyHead';

/** Höhe im Stand in Einheiten, wie beim Zombie. */
const HOCH = 990;
const FAKTOR = (0.7 * M) / HOCH;
/** Umlauf 0,85 s bei 2 Units je Sekunde. */
const WEG = 1.7;
const FPS = 16;

const wesen: Wesen<Mumiengerippe> = {
  faktor: FAKTOR, fein: 5, feld: [-620, -1110, 620, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 110, y + 612];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: ((g.h.bw + g.h.kw) * Math.PI) / 180 * 0.5 + 0.05, l: a.l, b: 6, k: wach * 0.7 });
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(76, -8) }),
};
/** `n` = Bilder je Umlauf der wehenden Enden. */
const zu = (h: (i: number) => Zombiehaltung, n: number) => (i: number): Mumiengerippe => ({ ...gerippe(h(i), MASS), ph: i / n });
/** Das Blatt steckt im Boden: Was darunter läge, ist nicht zu sehen. */
function versenkt(e: Ebenen, steckt: number): void {
  if (steckt < 0.5) return;
  const { w, h } = e.farbe;
  for (let y = Math.ceil(e.fy); y < h; y++) for (let i = y * w * 4; i < (y + 1) * w * 4; i++) for (const b of [e.farbe, e.normal]) if (b) b.d[i] *= klemme(1 - (y - e.fy) / 2);
}
/** Woraus im Tod Rauch steigt: Sie kniet da schon, alles liegt darum auf Höhe des Haufens. */
const koerper = (g: Mumiengerippe): P2[] => [g.kopf(0, 0), g.brust(-40, -70), g.brust(40, 0), g.brust(-60, 80), g.becken(0, 0), g.beinN.knie, g.beinF.knie, g.beinN.knoechel, g.armF.ellbogen].map(([x, y]) => [g.h.hx + 1.3 * (x - g.h.hx), Math.max(y, -200)]);

export const mumie: Stueck = {
  id: 'gegner/mumie',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12), 12) }),
    lauf: bewegung(wesen, { frames: 16, fps: (16 * 2) / WEG, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * MASSSTAB) / FAKTOR), 16) }),
    angriff: bewegung(wesen, {
      frames: HIEBBILDER, fps: FPS, gerippe: zu(schlaegt, 16), feld: [-900, -1560, 1060, 50],
      danach: (e, l, g, i) => {
        versenkt(e, g.h.steckt);
        // Der Außenrand der Spur ist die Bahn des Blatts, darum hört sie genau hinter ihm auf. Gedreht wird gleichmäßig von Bild zu Bild.
        const w0 = schlaegt(i - 1).kwi, w1 = schlaegt(i).kwi, bahn = (q: number): [P2, P2] => {
          const h = schlaegt(i - q), s = spitze({ ...h, kwi: mix(w1, w0, q) }, -BLATT * 0.12);
          return [zwischen(s, waffe(h), 0.36), s];
        }, farbe = hex('#ffe2a6');
        if (i === HIEB - 1) sichel(e, l, { bahn, lang: 0.7, k: 0.5, glut: 0.25, farbe, hinter: true });
        if (i === HIEB) sichel(e, l, { bahn, lang: 1, k: 0.95, glut: 0.35, farbe, hinter: true });
        einschlagen(e, l, { x: spitze(schlaegt(HIEB))[0] + 95, s: (i - HIEB + 0.5) / FPS, gross: 230 });
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt, 16), feld: [-900, -1190, 760, 50] }, { treffer: [90, -600], von: 8, bis: 15, gross: 860, herz: (g) => g.brust(20, 0), koerper, seed: 37 }),
  },
};
