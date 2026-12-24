// Splitterwicht: 0,4 M. Das Spiel zeichnet vier von ihnen versetzt; hüpfend, frech und nach dem Treffer nur noch Scherben.
import { hex, klemme, M, MASSSTAB, mix3, type Ebenen, type Stueck } from '../../core';
import type { Glut } from '../foes/glow';
import { plus, richtung, type P2 } from '../foes/rig';
import { gerippe } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA } from '../foes/tones';
import { blitzstern, faecher, splitterflug } from './burst';
import { AUGEN, grinsen, herz, herzort, KLINGE, male, MASS, riss, type Wichtgerippe, type Wichthaltung } from './impBody';
import { BRICHT, HIEB, HIEBBILDER, huepft, schlaegt, steht, stirbt } from './impMoves';
import { herzglut, rissglut, schlitz, widerschein } from './shine';
import { sichel } from './swipe';

const FAKTOR = (0.4 * M) / 1060;
/** Units je Hüpfer; bei 6 Units je Sekunde drei Hüpfer in der Sekunde. */
const WEG = 2;
const FPS = 16;
const spitze = (h: Wichthaltung, l = KLINGE): P2 => plus([h.nx, h.ny], richtung(h.kwi, l));

const wesen: Wesen<Wichtgerippe> = {
  faktor: FAKTOR, fein: 6, feld: [-560, -1350, 760, 45], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 45, y + 477];
  },
  leuchte: (l, g, wach) => {
    const k = g.h.glut * wach, an = klemme(1 - g.h.bruch * 12) * wach;
    if (g.h.bruch < 0.02) {
      rissglut(l, riss(g), 0.8 * k);
      herzglut(l, herz(g), k, g.h.ph, 7);
      widerschein(l, [{ ort: herzort(g), r: 210, k: 0.55 * k }]);
      l.zug(grinsen(g), (t, rand) => [mix3([1, 0.86, 0.97], MAGENTA, klemme(0.2 + 0.45 * rand + 0.5 * t ** 2)), 0.95 * wach]);
    }
    for (const a of AUGEN) schlitz(l, { ort: g.kopf(a.u, a.v), win: (g.h.kw * Math.PI) / 180 + a.w, l: a.l, b: a.b, k: an });
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(AUGEN[0].u, AUGEN[0].v) }),
};
const zu = (h: (i: number) => Wichthaltung) => (i: number) => gerippe(h(i), MASS);
const koerper = (): P2[] => [[-480, -60], [-320, -80], [-170, -80], [-30, -60], [120, -50]];

function treffer(e: Ebenen, l: Glut, i: number): void {
  const bahn = (q: number): [P2, P2] => [spitze(schlaegt(i - q), 110), spitze(schlaegt(i - q))];
  if (i === HIEB - 1) sichel(e, l, { bahn, lang: 0.5, k: 0.6 });
  if (i === HIEB) sichel(e, l, { bahn, lang: 1, k: 1.1, glut: 0.55 });
  const ort = spitze(schlaegt(HIEB), KLINGE * 0.95), s = (i - HIEB + 0.7) / FPS;
  if (i === HIEB || i === HIEB + 1) blitzstern(l, ort, 210, i === HIEB ? 0.9 : 0.35, [0.5, 0.8, 1], 4);
  faecher(e, l, { ort: [ort[0], -50], s, zahl: 7, seed: 33 });
}

export const splitterling: Stueck = {
  id: 'gegner/splitterling',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 9, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * 6) / WEG, weg: WEG, gerippe: zu((i) => huepft(i / 14, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, { frames: HIEBBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-700, -1550, 1450, 45], danach: (e, l, _g, i) => treffer(e, l, i) }),
    death: tod(wesen, {
      frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-950, -1500, 760, 45],
      danach: (e, l, _g, i) => splitterflug(e, l, { ort: [-200, -560], s: ((i * 16) / 13 - BRICHT) / FPS, gross: 470, zahl: 26, streu: 6, seed: 57, farbe: hex('#3a3570') }),
    }, { treffer: [60, -430], von: 11.6, bis: 15.6, gross: 720, herz: () => [-180, -80], koerper, seed: 61 }),
  },
};
