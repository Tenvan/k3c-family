// Waldhäuptling (Endboss der Oberwelt): 1,8 M, die größte Gestalt im Wald. Er rührt sich nicht vom Fleck, darum gibt es keinen Lauf.
import { hex, M, MASSSTAB, mix3, type Stueck } from '../../core';
import { HOCH, male, MASS, RISSE } from './chiefBody';
import { RUNEN, STAMM, stammkreuz } from './chiefGear';
import { AUGEN } from './chiefHead';
import { SCHLAG, SCHLAGBILDER, schlaegt, steht, stirbt } from './chiefMoves';
import { aufschlag, wischer } from './dust';
import type { Glut } from './glow';
import { G, plus, richtung, type P2 } from './rig';
import { gerippe, waffe, type Gerippe, type Waffenhaltung } from './skeleton';
import { bewegung, tod, type Wesen } from './stage';
import { MAGENTA, WEISSGLUT } from './tones';

type G1 = Gerippe<Waffenhaltung>;
/** Bildpunkte je Unit. */
const DICHTE = 30;
const FAKTOR = ((1.8 * M) / HOCH) * (DICHTE / MASSSTAB);
const FPS = 14;
const spitze = (h: Waffenhaltung, l = STAMM): P2 => plus(waffe(h), richtung(h.kwi, l));

const wesen: Wesen<G1> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-1300, -2150, 900, 60], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 140, y + 1082];
  },
  leuchte: (l: Glut, g, wach) => {
    // Glut in der Brust: Sie glimmt mit dem Atem, im Schlag lodert sie auf
    const k = wach * (0.62 + 0.5 * g.h.maul), herz = g.brust(196, -10);
    l.schein(herz, 420, MAGENTA, 0.34 * k);
    for (const r of RISSE) l.zug(G(r, g.brust), (_t, rand) => [mix3(WEISSGLUT, MAGENTA, 0.25 + 0.7 * rand), 0.85 * k]);
    const K = stammkreuz(waffe(g.h), g.h.kwi);
    for (const r of RUNEN) l.zug(G(r.map(([x, y, b]) => [x, y, b * 3]), K), (_t, rand) => [MAGENTA, 0.22 * wach * (1 - rand) ** 1.5]).zug(G(r, K), (_t, rand) => [mix3(WEISSGLUT, MAGENTA, 0.4 + 0.6 * rand), 0.7 * wach]);
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: (g.h.kw * Math.PI) / 180 + 0.3, l: a.l, b: 11, k: wach });
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(120, -36) }),
};
const zu = (h: (i: number) => Waffenhaltung) => (i: number) => gerippe(h(i), MASS);
const koerper = (g: G1): P2[] => [g.hals, g.kopf(160, 20), g.brust(0, -180), g.brust(-240, 0), g.brust(230, 40), g.brust(0, 200), g.becken(-160, 0), g.becken(180, 0), g.beinN.knie, g.beinF.knie, g.armF.ellbogen, g.armN.ellbogen];

export const haeuptling: Stueck = {
  id: 'bosse/wald-haeuptling', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: 10, fps: 4, gerippe: zu((i) => steht(i / 10)) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-1500, -2900, 2100, 60],
      danach: (e, _l, _g, i) => {
        const bahn = (q: number): [P2, P2] => [spitze(schlaegt(i - q), 480), spitze(schlaegt(i - q), STAMM + 60)];
        wischer(e, FAKTOR, bahn, 0.8, i > 3.6 && i <= SCHLAG ? 0.7 : 0, hex('#efd8f4'));
        aufschlag(e, FAKTOR, spitze(schlaegt(SCHLAG), 760)[0], (i - SCHLAG + 0.6) / FPS, 480);
      },
    }),
    death: tod(wesen, { frames: 14, fps: 12, gerippe: zu(stirbt), feld: [-1450, -2200, 1000, 60] }, { treffer: [330, -1080], von: 5.4, bis: 11.6, gross: 1800, herz: (g) => g.brust(196, -10), koerper, seed: 16 }, 12),
  },
};
