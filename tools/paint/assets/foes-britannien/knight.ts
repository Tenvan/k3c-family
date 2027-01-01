// Grüner Ritter (Britannien): ersetzt den Höhlentroll, darum dessen Maßstab, Bildzahlen und Merkpunkte. Aus dem Grünen Wald kommt er, sein Panzer wächst zu.
import { hex, klemme, M, MASSSTAB, type Ebenen, type Stueck } from '../../core';
import { sichel } from '../foes-cave/swoosh';
import { aufschlag, tupfer } from '../foes/dust';
import { plus, richtung, type P2 } from '../foes/rig';
import { gerippe, waffe, type Waffenhaltung } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { versenkt } from './ground';
import { male, type Rittergerippe } from './knightBody';
import { AXT, flugblaetter, flugort, laubton } from './knightGear';
import { AUGEN, HELM } from './knightHead';
import { lauf, MASS, schlaegt, SCHLAG, SCHLAGBILDER, steht, stirbt } from './knightMoves';

/** Bildpunkte je Unit wie beim Höhlentroll. */
const DICHTE = 27.5;
/** Mit Geweih 1,3 M, Helmspitze bei 1,1 M. */
const FAKTOR = ((1.1 * M) / 1000) * (DICHTE / MASSSTAB), WEG = 1.9, FPS = 14;
/** Punkt auf der Achse des Schafts. */
const stiel = (h: Waffenhaltung, l: number): P2 => plus(waffe(h), richtung(h.kwi, l));
/** Mitte der Schneide: quer zum Schaft in Schlagrichtung versetzt. */
const schneide = (h: Waffenhaltung, quer = 250): P2 => plus(stiel(h, AXT - 110), richtung(h.kwi - 90, quer));

const wesen: Wesen<Rittergerippe> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 4, feld: [-720, -1480, 520, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x, y + 680];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u * HELM, a.v * HELM), win: (g.h.kw * Math.PI) / 180 - 0.04, l: a.l, b: 9, k: wach });
  },
  merk: (g) => ({ spitze: stiel(g.h, AXT), hand: g.armN.hand, auge: g.kopf(72 * HELM, -12 * HELM) }),
};
const zu = (h: (i: number) => Waffenhaltung) => (i: number) => gerippe(h(i), MASS);
const koerper = (g: Rittergerippe): P2[] => [g.kopf(20, 0), g.brust(-100, -60), g.brust(90, -60), g.brust(0, 80), g.becken(-60, 0), g.becken(80, 0), g.beinN.knie, g.beinF.knie, g.armF.ellbogen, g.armN.ellbogen];

const LOSES_LAUB = flugblaetter(44, 86, 9);
/** Im Tod fällt das Laub von ihm ab und segelt zu Boden; t = Bilder der langen Fassung. */
function laubfall(e: Ebenen, t: number): void {
  for (const [n, f] of LOSES_LAUB.entries()) {
    const s = t - f.los, g = gerippe(stirbt(f.los), MASS);
    if (s <= 0) continue;
    const [x, y] = flugort(f, s, g.brust(0, 60)), liegt = y >= -8;
    tupfer(e, FAKTOR, [x, y], liegt ? 0.1 : f.ph + 0.8 * Math.sin(s * 0.8 + f.ph), [26 + 16 * f.k, liegt ? 8 : 13 + 5 * f.k], laubton(f.k, 0.3), klemme((17.5 - t) / 2.5), n);
  }
}
const RAFFUNG = 16 / 13;

export const gruenerRitter: Stueck = {
  id: 'gegner/gruener-ritter', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 5, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 16, fps: (16 * 2) / WEG, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * DICHTE) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-900, -1900, 1340, 50],
      danach: (e, l, _g, i) => {
        const farbe = hex('#dcf6c8'), bahn = (q: number): [P2, P2] => [stiel(schlaegt(i - q), AXT - 260), stiel(schlaegt(i - q), AXT + 90)];
        if (i === SCHLAG - 1) sichel(e, l, { bahn, lang: 0.5, k: 0.5, glut: 0.3, farbe, hinter: true });
        if (i === SCHLAG) sichel(e, l, { bahn, lang: 1, k: 0.7, glut: 0.28, farbe, hinter: true });
        if (i >= SCHLAG && i < 11) versenkt(e);
        aufschlag(e, FAKTOR, schneide(schlaegt(SCHLAG))[0], (i - SCHLAG + 0.6) / FPS, 340);
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-980, -1480, 760, 50], danach: (e, _l, _g, i) => laubfall(e, i * RAFFUNG) }, { treffer: [170, -660], von: 8, bis: 15, gross: 1060, herz: (g) => g.brust(20, 30), koerper, seed: 67 }),
  },
};
