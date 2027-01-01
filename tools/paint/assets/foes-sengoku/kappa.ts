// Kappa (Sengoku, 0,40 M): ersetzt den Gierling, darum dessen Haltungen, Bildzahlen und Treffer. Flusswesen mit Panzer, Schnabel und Wasserschale, das mit langen Schwimmhänden nach Gold greift.
import { klemme, M, MASSSTAB, mix, mix3, type Ebenen, type Stueck } from '../../core';
import { tupfer } from '../foes/dust';
import type { Glut } from '../foes/glow';
import { angriff, HIEB, lauer, lauf, stirbt } from '../foes/greedMoves';
import { gerippe, kralle, type Arm, type Gerippe, type Haltung } from '../foes/greedPose';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, WEISSGLUT } from '../foes/tones';
import { male, rumpfmitte } from './kappaBody';
import { AUGEN, SCHALE } from './kappaHead';
import { GEISTERBLAU, GEISTERKERN } from './tones';

const FAKTOR = (0.4 * M) / 660;
/** Umlauf 0,56 s bei 3 Units je Sekunde, wie beim Gierling. */
const WEG = 1.68;
const spitze = (a: Arm): P2 => {
  const k = kralle(a.w, a.spreiz, a.krumm);
  return [a.hand[0] + k[0], a.hand[1] + k[1]];
};

const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, fein: 4, feld: [-560, -1000, 800, 60], male,
  anker: (g) => [g.h.cx - 100, g.h.cy + 490],
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: g.h.kw + 0.2, l: a.l, b: 7, k: klemme(g.h.auge * wach, 0, 1.3) });
    l.schein(g.kopf(SCHALE[0], SCHALE[1]), 90, GEISTERBLAU, 0.22 * wach);
  },
  merk: (g) => ({ spitze: spitze(g.armN), hand: g.armN.hand, auge: g.kopf(AUGEN[0].u, AUGEN[0].v) }),
};
const zu = (h: (i: number) => Haltung) => (i: number) => gerippe(h(i));

/** Griffspur: vier nasse Züge durch die letzten Lagen der nahen Hand, dazu Wassertropfen. */
function spur(e: Ebenen, l: Glut, i: number): void {
  const k = i < HIEB - 0.6 || i > HIEB + 1.2 ? 0 : i > HIEB ? 0.5 : 1;
  if (k) {
    const lagen = Array.from({ length: 9 }, (_q, n) => gerippe(angriff(mix(i - 1.1, i, n / 8))).armN);
    for (const [n, v] of [-44, -14, 16, 46].entries()) {
      const L = [96, 130, 124, 100][n];
      l.zug(lagen.map((a, q) => {
        const c = Math.cos(a.w), s = Math.sin(a.w);
        return [a.hand[0] + L * c - v * s, a.hand[1] + L * s + v * c, 10 * Math.sin((Math.PI * (q + 0.6)) / 9.4) ** 0.8];
      }), (t, rand) => [mix3(mix3(GEISTERBLAU, MAGENTA, 0.45 * (1 - t)), mix3(GEISTERKERN, WEISSGLUT, 0.5), klemme(t * 1.6 - 0.6)), k * (0.2 + 0.65 * t) * (1 - 0.6 * rand)]);
    }
  }
  const t = (i - HIEB) / 16;
  if (t < 0 || t > 0.26) return;
  const a = spitze(gerippe(angriff(HIEB)).armN);
  for (let j = 0; j < 11; j++) {
    const w = -2.5 + j * 0.24 + 0.3 * Math.sin(j * 5), v = 700 + 110 * ((j * 7) % 5), x = a[0] + Math.cos(w) * v * t, y = a[1] + Math.sin(w) * v * t + 3600 * t * t;
    if (y < -8) tupfer(e, FAKTOR, [x, y], w, [13 - (j % 4) * 2, 7], mix3([0.3, 0.62, 0.78], [0.86, 0.97, 1], (j % 3) / 2), klemme(1.5 - t * 6), j);
  }
}

const mitte = (g: Gerippe): P2[] => [rumpfmitte(g), g.rumpf.p(0.1, 0), g.rumpf.p(0.35, -0.9), g.rumpf.p(0.6, 0.3), g.rumpf.p(0.85, -0.6), g.armN.ellbogen, g.beinN.huefte, g.kopf(0, 0)];

export const kappa: Stueck = {
  id: 'gegner/kappa',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => lauer(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: 25, weg: WEG, gerippe: zu((i) => lauf(i / 14, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, { frames: 16, fps: 16, gerippe: zu(angriff), feld: [-560, -1100, 900, 60], danach: (e, l, _g, i) => spur(e, l, i) }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu(stirbt), feld: [-700, -1040, 800, 60] }, { treffer: [170, -430], von: 5, bis: 14, gross: 660, herz: (g) => g.rumpf.p(0.55, -0.1), koerper: mitte, seed: 11 }),
  },
};
