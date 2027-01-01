// Oni (Sengoku, 1,35 M bis zu den Hornspitzen): ersetzt den Höhlentroll, darum dessen Takt, Weg und Treffer. Er geht aufrecht, trägt die Eisenkeule auf der Schulter und zerschlägt den Boden.
import { M, MASSSTAB, mix, type Stueck } from '../../core';
import { aufschlag } from '../foes/dust';
import { gangfuss, welle } from '../foes/keys';
import { plus, richtung, type P2 } from '../foes/rig';
import { bewaffnet, gerippe, schritt, waffe, type Waffenhaltung } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { sichel } from '../foes-cave/swoosh';
import { SCHLAG, SCHLAGBILDER, schlaegt, STAND as TROLL, steht, stirbt } from '../foes-cave/trollMoves';
import { KEULE, male, MASS, type Onigerippe } from './oniBody';
import { AUGEN } from './oniHead';

/** Dichte und Weg des Höhlentrolls; etwas kleiner gezeichnet, weil er aufrecht steht und die Hörner noch dazukommen. */
const DICHTE = 27.5;
const FAKTOR = ((1.04 * M) / 950) * (DICHTE / MASSSTAB);
const WEG = 1.9;
const FPS = 14;
const spitze = (h: Waffenhaltung, l = KEULE): P2 => plus(waffe(h), richtung(h.kwi, l));

const wesen: Wesen<Onigerippe> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-720, -1300, 860, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x, y + 690];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: (g.h.kw * Math.PI) / 180 + 0.3, l: a.l, b: 11, k: wach });
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(AUGEN[0].u, AUGEN[0].v) }),
};

/** Aus dem gebückten Troll wird ein aufrechter Riese: längere Beine, gerader Rücken, die ferne Pranke frei statt am Boden. */
function aufrecht(h: Waffenhaltung): Waffenhaltung {
  const frei = h.keule > 0.5, g = { ...h, hy: h.hy * 1.22, bw: h.bw * 0.86 - (h.bw < 30 ? 3 : 0), kx: 74 + (h.kx - TROLL.kx) * 0.4, ky: -196 + (h.ky - TROLL.ky) * 0.5, vx: frei ? Math.min(h.vx, 400) : h.vx, vy: frei ? mix(Math.min(h.vy, -452), h.vy, h.zwei) : h.vy };
  return frei ? bewaffnet(g, MASS, -96) : g;
}
const zu = (h: (i: number) => Waffenhaltung) => (i: number): Onigerippe => gerippe(aufrecht(h(i)), MASS);

/** Gang: breitbeiniges Stampfen, der freie Arm pendelt, bei jedem Tritt wippen Bauch und Mähne nach. */
function stampft(u: number, weg: number): Waffenhaltung {
  const m = { weg, stand: 0.6, hub: 96 }, n = gangfuss(u, schritt(MASS, { ...m, vorn: 92 })), f = gangfuss(u + 0.5, schritt(MASS, { ...m, vorn: 226 })), k = welle(u, 1, 0.05);
  return {
    ...TROLL, hx: 8 * welle(u, 2, 0.3), hy: -338 + 15 * welle(u, 2, 0.06) + 5 * welle(u, 4, 0.04), pw: 4 * k, bw: 11 + 4 * welle(u, 2, 0.12) - 2.5 * k, dehn: 1 - 0.035 * welle(u, 2, 0.08), tw: -26 * k,
    kx: 232, ky: -100 + 13 * welle(u, 2, 0.17), kw: 3 + 4 * welle(u, 2, 0.22), maul: 0.14 + 0.14 * welle(u, 2, 0.16), ohr: 0, aw: 41 + 6 * k, al: 190, kwi: 221 + 4.5 * welle(u, 2, 0.2) - 3 * k,
    anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, vx: 236 + 130 * k, vy: -470 - 46 * welle(u, 1, 0.1), schw: 3 + 8 * welle(u, 2, 0.28), weh: 8 + 7 * welle(u, 2, 0.3),
  };
}

const koerper = (g: Onigerippe): P2[] => [g.kopf(20, 0), g.brust(-90, -90), g.brust(90, -90), g.brust(110, 80), g.brust(-100, 90), g.becken(0, 0), g.beinN.knie, g.beinF.knie, g.armF.ellbogen, g.armN.ellbogen];

export const oni: Stueck = {
  id: 'gegner/oni', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 5, gerippe: zu((i) => ({ ...steht(i / 12), vx: 356 + 8 * welle(i / 12, 1, 0.3), vy: -478 + 14 * welle(i / 12, 1, 0.5) })) }),
    lauf: bewegung(wesen, { frames: 16, fps: (16 * 2) / WEG, weg: WEG, gerippe: zu((i) => stampft(i / 16, (WEG * DICHTE) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-980, -2020, 1500, 50],
      danach: (e, l, _g, i) => {
        const bahn = (q: number): [P2, P2] => {
          const h = aufrecht(schlaegt(i - q));
          return [spitze(h, 320), spitze(h, KEULE + 8)];
        };
        if (i === SCHLAG - 1) sichel(e, l, { bahn, lang: 0.5, k: 0.7, glut: 0.4 });
        if (i === SCHLAG) sichel(e, l, { bahn, lang: 1, k: 1.1, glut: 0.42 });
        aufschlag(e, FAKTOR, spitze(aufrecht(schlaegt(SCHLAG)), 480)[0], (i - SCHLAG + 0.6) / FPS, 330);
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-980, -1420, 960, 50] }, { treffer: [170, -660], von: 8.4, bis: 15.2, gross: 1050, herz: (g) => g.brust(30, 20), koerper, seed: 51 }),
  },
};
