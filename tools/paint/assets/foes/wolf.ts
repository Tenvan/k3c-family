// Wolf (0,45 M) und Alpha-Wolf (0,62 M): der Jäger der Nacht und sein Leittier mit Silbermähne, eingerissenem Ohr und glühenden Narben.
import { hex, M, MASSSTAB, mix3, type Ebenen, type Stueck } from '../../core';
import { wolke } from './dust';
import type { Glut } from './glow';
import { TAU, type P2 } from './rig';
import { bewegung, tod, type Wesen } from './stage';
import { MAGENTA, VIOLETT, WEISSGLUT } from './tones';
import { huelle, maler } from './wolfBody';
import { ALPHA, WOLF, type Wolfsart } from './wolfCoat';
import { beisst, BISS, heult, lauf, steht, stirbt } from './wolfMoves';
import { gerippe, type Gerippe, type Pose } from './wolfPose';

/** Ohrspitzen im Stand in Einheiten, daraus der Maßstab nach Größentafel. */
const HOCH = 774;
/** Weg je Galoppsprung in Einheiten; beim einfachen Wolf 2,83 Units in 0,57 s bei 5 Units je Sekunde. */
const WEG = 1280;

/** Drei Krallennarben quer über die Schulter. */
function narben(l: Glut, g: Gerippe, k: number): void {
  const h = huelle(g.rumpf);
  for (const [n, u] of [0.57, 0.61, 0.65].entries()) {
    const p = [[u + 0.034, -0.6 + n * 0.1, 1], [u + 0.01, -0.28, 5], [u - 0.004, 0, 6.5], [u - 0.03, 0.3 - n * 0.12, 1]].map(([a, v, b]): [number, number, number] => [...h.haut(a, v - n * 0.06), b]);
    l.zug(p.map(([x, y, b]) => [x, y, b * 3.4]), (_t, rand) => [MAGENTA, 0.28 * k * (1 - rand) ** 1.4]).zug(p, (t, rand) => [mix3(WEISSGLUT, MAGENTA, 0.35 + 0.6 * rand), 0.62 * k * (0.55 + 0.45 * Math.sin(9 * t + n * 2) ** 2)]);
  }
}

/** Violetter Dunst, der vom Rücken weht; eine Welle je Umlauf. */
function dunst(l: Glut, g: Gerippe, k: number): void {
  const h = huelle(g.rumpf);
  for (let i = 0; i < 6; i++) {
    const u = 0.1 + i * 0.15, [x, y] = h.haut(u, -0.95), s = Math.sin(TAU * (g.o.wph + i * 0.37)), L = 130 + 50 * s;
    l.zug([[x, y + 14, 8], [x - L * 0.4, y - 16 - 12 * s, 17], [x - L * 0.75, y - 26 + 14 * s, 13], [x - L, y - 48, 2]], (t, rand) => [mix3(MAGENTA, VIOLETT, t), 0.26 * k * (1 - rand) * (1 - t) * (0.65 + 0.35 * s)]);
  }
}

const wesen = (a: Wolfsart, hoehe: number, dichte: number): Wesen<Gerippe> => ({
  faktor: ((hoehe * M) / HOCH) * (dichte / MASSSTAB), masstab: dichte, fein: 4, feld: [-1050, -960, 640, 60], male: maler(a),
  anker: (g) => [g.o.x, g.o.y],
  leuchte: (l, g, wach) => {
    l.auge({ ort: g.kopf(95, -28), win: g.kopfW + 0.42, l: 22, b: 8.5, k: wach });
    if (a.narben) narben(l, g, wach);
    dunst(l, g, wach);
  },
  merk: (g) => ({ spitze: g.kopf(212, 26), hand: g.bein.vn[4], auge: g.kopf(95, -28) }),
});

/** Dampfender Atem beim Heulen: Ballen steigen aus dem Rachen und vergehen. */
function atem(e: Ebenen, f: number, p: number): void {
  for (let i = 0; i < 9; i++) {
    const geburt = 0.24 + i * 0.055, t = (p - geburt) / 0.2;
    if (t <= 0 || t >= 1) continue;
    const g = gerippe(heult(geburt)), [x, y] = g.kopf(215, 20), w = g.kopfW + 0.2 + (i % 3) * 0.12;
    wolke(e, f, { ort: [x + Math.cos(w) * 120 * t, y + Math.sin(w) * 120 * t], r: 22 + 46 * t, tief: hex('#8fa3b4'), hell: hex('#dfeaf2'), deck: 0.42 * (1 - t), seed: i + 1, dreh: i });
  }
}

/** Zuschnappen: Die Spuren der Fänge schnellen zusammen. */
function biss(l: Glut, g: Gerippe, i: number): void {
  const k = i === BISS ? 1 : i === BISS + 1 ? 0.35 : 0;
  if (k > 0) for (const [x, s, L] of [[222, -1, 1], [184, -1, 0.7], [208, 1, 0.8], [172, 1, 0.6]]) {
    const y = 14 + s * 8, p = (t: number): P2 => g.kopf(x + 16 * t * t, y + s * 96 * L * t);
    l.zug([[...p(1), 1], [...p(0.6), 5], [...p(0.2), 7], [...p(0), 3]], (t, rand) => [mix3(MAGENTA, WEISSGLUT, t), k * (0.3 + 0.7 * t) * (1 - 0.5 * rand)]);
  }
}

const koerper = (g: Gerippe): P2[] => [0.08, 0.25, 0.42, 0.6, 0.78, 0.95].map((u, i) => huelle(g.rumpf).haut(u, i % 2 ? -0.4 : 0.4)).concat([g.kopf(120, 0), g.bein.hn[1]]);

function wolfstueck(id: string, a: Wolfsart, hoehe: number, dichte: number): Stueck {
  const w = wesen(a, hoehe, dichte), zu = (h: (i: number) => Pose) => (i: number) => gerippe(h(i)), weg = (WEG * w.faktor) / dichte;
  return {
    id, masstab: dichte,
    bewegungen: {
      idle: bewegung(w, { frames: 12, fps: 5.5, gerippe: zu((i) => steht(i / 12)) }),
      lauf: bewegung(w, { frames: 14, fps: (14 * 5) / weg, weg, gerippe: zu((i) => lauf(i / 14, WEG)) }),
      angriff: bewegung(w, { frames: 16, fps: 16, gerippe: zu(beisst), feld: [-1050, -1050, 960, 60], danach: (_e, l, g, i) => biss(l, g, i) }),
      heulen: bewegung(w, { frames: 16, fps: 5.6, gerippe: zu((i) => heult(i / 16)), feld: [-1050, -1150, 640, 60], danach: (e, _l, _g, i) => atem(e, w.faktor, i / 16) }),
      death: tod(w, { frames: 17, fps: 16, gerippe: zu(stirbt), feld: [-1050, -1000, 760, 60] }, { treffer: [290, -560], von: 6, bis: 14.5, gross: 860, herz: (g) => huelle(g.rumpf).haut(0.6, 0.2), koerper, seed: 14 }),
    },
  };
}

export const wolf = wolfstueck('gegner/wolf', WOLF, 0.45, MASSSTAB);
export const alphawolf = wolfstueck('gegner/alphawolf', ALPHA, 0.62, 36);
