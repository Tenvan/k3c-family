// Goblin-Anführer (Miniboss): 1,25 M, er überragt den König zu Pferd. Gröber gemalt als die Kleinen, das spart Speicher.
import { hex, M, MASSSTAB, mix3, type Stueck } from '../../core';
import { aufschlag, wischer } from './dust';
import type { Glut } from './glow';
import { AUGEN } from './goblinHead';
import { HOCH, KOPF, male, MASS } from './leaderBody';
import { AXT, axtkreuz, RUNEN } from './leaderGear';
import { HIEB, HIEBBILDER, lauf, schlaegt, steht, stirbt } from './leaderMoves';
import { plus, richtung, type P2 } from './rig';
import { gerippe, waffe, type Gerippe, type Waffenhaltung } from './skeleton';
import { bewegung, tod, type Wesen } from './stage';
import { MAGENTA, WEISSGLUT } from './tones';

type G1 = Gerippe<Waffenhaltung>;
/** Bildpunkte je Unit. */
const DICHTE = 30;
const FAKTOR = ((1.25 * M) / HOCH) * (DICHTE / MASSSTAB);
/** Umlauf 1,1 s bei 3 Units je Sekunde. */
const WEG = 3.3;
const spitze = (h: Waffenhaltung, l = AXT): P2 => plus(waffe(h), richtung(h.kwi, l));

/** Glühende Runen auf dem Axtblatt. */
function runen(l: Glut, h: Waffenhaltung, k: number): void {
  const K = axtkreuz(waffe(h), h.kwi);
  for (const r of RUNEN) {
    const p = r.map(([x, y, b]): [number, number, number] => [...K(x, y), b * 1.5]);
    l.zug(p.map(([x, y, b]) => [x, y, b * 3]), (_t, rand) => [MAGENTA, 0.24 * k * (1 - rand) ** 1.5]).zug(p, (_t, rand) => [mix3(WEISSGLUT, MAGENTA, 0.3 + 0.6 * rand), 0.8 * k]);
  }
}

const wesen: Wesen<G1> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-820, -1560, 820, 60], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 70, y + 850];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u * KOPF, a.v * KOPF), win: (g.h.kw * Math.PI) / 180 + 0.12, l: a.l * 1.15, b: 8.5, k: wach });
    runen(l, g.h, wach);
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(120, -40) }),
};
const zu = (h: (i: number) => Waffenhaltung) => (i: number) => gerippe(h(i), MASS);
const koerper = (g: G1): P2[] => [g.hals, g.brust(0, -90), g.brust(-120, 60), g.brust(130, 60), g.becken(-80, -20), g.becken(110, 0), g.beinN.knie, g.beinF.knie, g.armF.ellbogen];

export const anfuehrer: Stueck = {
  id: 'bosse/goblin-anfuehrer', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: 14, fps: 6, gerippe: zu((i) => steht(i / 14)) }),
    lauf: bewegung(wesen, { frames: 14, fps: 12.7, weg: WEG, gerippe: zu((i) => lauf(i / 14, (WEG * DICHTE) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: HIEBBILDER, fps: 16, gerippe: zu(schlaegt), feld: [-1000, -2150, 1600, 60],
      danach: (e, _l, _g, i) => {
        const bahn = (q: number): [P2, P2] => [spitze(schlaegt(i - q), 480), spitze(schlaegt(i - q), AXT)];
        wischer(e, FAKTOR, bahn, 0.8, i > 3.6 && i <= HIEB ? 0.85 : 0, hex('#efd8f4'));
        aufschlag(e, FAKTOR, spitze(schlaegt(HIEB), 640)[0], (i - HIEB + 0.6) / 16, 400);
      },
    }),
    death: tod(wesen, { frames: 17, fps: 14, gerippe: zu(stirbt), feld: [-960, -1560, 860, 60] }, { treffer: [280, -800], von: 7, bis: 14.5, gross: 1300, herz: (g) => g.brust(60, 60), koerper, seed: 15 }),
  },
};
