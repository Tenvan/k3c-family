// Knochensamurai (Sengoku, 0,70 M): ersetzt das Skelett der Tiefe, darum dessen Bewegungen, Bildzahlen und Treffer. Ein Gefallener in zerfallener Rüstung, der seine Schwertlanze (Naginata) noch immer führt.
import { M, MASSSTAB, mix, type Stueck } from '../../core';
import { plus, richtung, type P2 } from '../foes/rig';
import { bewaffnet, gerippe, waffe, type Waffenhaltung } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MASS } from '../foes-cave/skeletonBody';
import { AUGEN } from '../foes-cave/skeletonHead';
import { HIEB, HIEBBILDER, lauf, schlaegt, steht, stirbt } from '../foes-cave/skeletonMoves';
import { sichel } from '../foes-cave/swoosh';
import { LANZE, male, type Samuraigerippe } from './bonesBody';

/** Maßstab und Weg des Skeletts: Seine Schritte sitzen damit am Boden. */
const FAKTOR = (0.65 * M) / 1040;
const WEG = 1.8;
const FPS = 16;
const spitze = (h: Waffenhaltung, l = LANZE): P2 => plus(waffe(h), richtung(h.kwi, l));

/** Hebt die Spitze an, wenn sie in den Boden führe. */
function ueberBoden(h: Waffenhaltung): Waffenhaltung {
  const c = (-20 - waffe(h)[1]) / LANZE, w = (h.kwi * Math.PI) / 180;
  return Math.cos(w) <= c ? h : { ...h, kwi: (Math.sign(Math.sin(w)) * Math.acos(Math.max(-1, c)) * 180) / Math.PI };
}
/** Beide Hände an den Schaft: die ferne greift so weit vorn, wie sie reicht. */
function zweihaendig(roh: Waffenhaltung): Waffenhaltung {
  const h = ueberBoden(roh), g = gerippe(h, MASS), reich = MASS.arm[0] + MASS.arm[1] - 14;
  for (let d = 176; d > -190; d -= 4) {
    const [x, y] = plus(waffe(h), richtung(h.kwi, d)), [sx, sy] = g.armF.schulter;
    if (Math.abs(d) > 46 && Math.hypot(x - sx, y - sy) < reich) return { ...h, zwei: 1, vx: x, vy: y };
  }
  return bewaffnet({ ...h, zwei: 1 }, MASS, 50);
}

const wesen: Wesen<Samuraigerippe> = {
  faktor: FAKTOR, fein: 5, feld: [-620, -1300, 960, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 60, y + 720];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: 0.1, l: a.l, b: 9, k: wach });
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(70, -20) }),
};
const zu = (h: (i: number) => Waffenhaltung, n: number) => (i: number): Samuraigerippe => ({ ...gerippe(zweihaendig(h(i)), MASS), ph: i / n });
const faellt = (i: number): Samuraigerippe => {
  const g = stirbt(i);
  return { ...g, h: ueberBoden(g.h), ph: mix(0, 1, i / 16) };
};
/** Woraus im Tod Rauch steigt; der Schädel fällt noch, wenn die ersten Schwaden kommen. */
const koerper = (g: Samuraigerippe): P2[] => [g.kopf(0, 0), g.brust(0, -60), g.brust(0, 40), g.becken(0, 0), g.beinN.knie, g.beinF.knie, g.armF.ellbogen, g.armN.ellbogen].map(([x, y]) => [x, Math.max(y, -170)]);

export const knochensamurai: Stueck = {
  id: 'gegner/knochensamurai',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 7, gerippe: zu((i) => steht(i / 12), 12) }),
    lauf: bewegung(wesen, { frames: 16, fps: 26.7, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * MASSSTAB) / FAKTOR), 16) }),
    angriff: bewegung(wesen, {
      frames: HIEBBILDER, fps: FPS, gerippe: zu(schlaegt, HIEBBILDER), feld: [-960, -1680, 1260, 50],
      danach: (e, l, _g, i) => {
        const bahn = (q: number): [P2, P2] => {
          const h = ueberBoden(schlaegt(i - q));
          return [spitze(h, LANZE - 250), spitze(h)];
        };
        if (i === HIEB - 1) sichel(e, l, { bahn, lang: 0.5, k: 0.6, glut: 0.4 });
        if (i === HIEB) sichel(e, l, { bahn, lang: 1, k: 1.1, glut: 0.6 });
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: faellt, feld: [-960, -1400, 960, 50] }, { treffer: [40, -700], von: 8.2, bis: 15, gross: 860, herz: (g) => g.brust(0, 0), koerper, seed: 31 }),
  },
};
