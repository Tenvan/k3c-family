// Feuergeist (0,9 M): eine leere schwarze Rüstung, getragen von einer Flamme. Er schwebt und wirft Feuer.
import { glatt, hash2, klemme, M, MASSSTAB, mix, type Ebenen, type Gl, type Stueck } from '../../core';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { entfache, tropfen } from './ember';
import { fackel, flammen, lodere, schweife, type Schweif, type Zug } from './flame';
import { male } from './spiritArmor';
import { AUGEN } from './spiritHead';
import { schwebt, stirbt, TODFPS, wirft, WURF, zieht } from './spiritMoves';
import { gerippe, type Gerippe, type Pose } from './spiritPose';

/** Bildpunkte je Unit: gröber gemalt, der Leib ist groß und besteht zur Hälfte aus Feuer. */
const DICHTE = 36;
const FAKTOR = ((0.9 * M) / 1590) * (DICHTE / MASSSTAB);
/** Units je Umlauf; bei 3 Units je Sekunde 0,8 s. */
const WEG = 2.4;
const FPS = 16;

/** Die Flamme hinter der Rüstung: Leib vom Zipfel über dem Boden bis zum Schopf, dazu die Arme. Am heißesten ist sie auf Brusthöhe, darüber und darunter nur orange. */
function leibflamme(g: Gerippe, k: number): Zug[] {
  const { o, brust: B, huefte: H, kopf: K } = g, z = o.zug, d = Math.sqrt(Math.max(0.02, k)), s = o.schopf, [hx, hy] = H(20, 120), wach = (p: P2, w: number, zurueck = 0): Gl => [p[0] - zurueck * z, p[1], w * d];
  const boden = Math.min(-24, hy + 440), leib: Gl[] = [wach([hx - 10, boden], 26, 330), wach([hx + 20, mix(boden, hy, 0.4)], 120, 170), wach([hx, hy], 196, 40), wach(B(30, 60), 230), wach(B(20, -130), 256), wach(K(-10, -20), 180, 40)], schopf: Gl[] = [wach(K(10, -60), 170, 30), wach(K(-40, -90 - 130 * k * s), 60 + 50 * s, 120), wach(K(-90, -120 - 270 * k * s), 26, 260)];
  const arm = (a: Gerippe['armV'], w: number): Gl[] => [wach(a.schulter, w), wach(a.ellbogen, w * 0.84, 20), wach(a.hand, w * 0.5, 40)];
  return [{ p: leib, hell: 0.62 }, { p: schopf, hell: 0.5 + 0.22 * s }, { p: [wach(B(70, 90), 60), wach(B(76, -30), 92), wach(B(70, -120), 40)], hell: 0.86, rau: 0.8 }, { p: arm(g.armV, 108), hell: 0.66 }, { p: arm(g.armN, 118), hell: 0.66 }];
}

/** Funken, die aus der Flamme steigen; jeder läuft je Umlauf einmal hoch. */
function funken(e: Ebenen, g: Gerippe): void {
  const { o } = g;
  for (let i = 0; i < 16; i++) {
    const t = (o.ph + hash2(i, 1, 5)) % 1, seite = hash2(i, 2, 5) - 0.5, [x, y] = g.brust(seite * 620, 260 - hash2(i, 3, 5) * 600), hoch = 460 + 260 * hash2(i, 4, 5), k = Math.sin(Math.PI * t) * klemme(o.feuer);
    if (k > 0.08) tropfen(e, FAKTOR, [x - o.zug * 380 * t + 40 * Math.sin(t * 9 + i), y - hoch * t], -1.57 - o.zug * 0.6, [15, 9], 0.9 - 0.45 * t, k, i);
  }
}

/** Halbmesser der Kugel bei Größe 1: 0,35 Units Durchmesser im Kern, der Saum darum ist kühler. */
const KUGEL = 92;
type Spur = (g: Gerippe) => Schweif[];
function brenne(e: Ebenen, g: Gerippe, wach: number, spur: Spur): void {
  const lodert = g.o.feuer * wach, k = klemme(lodert), r = KUGEL * g.o.kugel, hinten = spur(g);
  entfache(e, 0.15 + 0.85 * k, 4, 0.5);
  if (k > 0.03) lodere(e, flammen(e, FAKTOR, leibflamme(g, lodert), g.o.ph), false, glatt(0, 0.6, k));
  if (hinten.length) lodere(e, schweife(e, FAKTOR, hinten), true, 1, 9);
  if (r > 10) lodere(e, fackel(e, FAKTOR, g.kugel, r, g.o.ph * 2, g.o.zug * 0.8, hinten.length ? 0 : 1), true, 1, 11);
  funken(e, g);
}

const wesen = (spur: Spur): Wesen<Gerippe> => ({
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-900, -2100, 1050, 40], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x, y + 740];
  },
  leuchte: (l, g, wach) => {
    brenne(l.e, g, wach, spur);
    // Nach dem Bersten fällt der Helm: Die Augen verlöschen vorher
    const k = wach * klemme(1 - g.o.bersten * 9);
    for (const a of AUGEN) l.auge({ ort: g.kopf(...a.ort), win: ((g.o.bw * 0.4 + g.o.kw) * Math.PI) / 180 + a.win, l: a.l, b: 12, k: k * 0.9 });
  },
  merk: (g) => ({ spitze: g.kugel, hand: g.armV.hand, auge: g.kopf(...AUGEN[0].ort) }),
});
const zu = (h: (i: number) => Pose) => (i: number) => gerippe(h(i));
const koerper = (g: Gerippe): P2[] => [g.brust(-120, -80), g.brust(140, -60), g.brust(0, 120), g.huefte(-100, 180), g.huefte(120, 200), g.kopf(0, 0), g.armV.ellbogen, g.armN.ellbogen];

/** Bogen der Kugel vom Ausholen zum Loslassen, von der Hand rückwärts: dicht über den Hörnern hinweg, denn dazwischen liegt nur ein Bild. */
function wurfbogen(): P2[] {
  const a = gerippe(wirft(WURF - 1)).kugel, b = gerippe(wirft(WURF)).kugel, gipfel: P2 = [560, -1850];
  return Array.from({ length: 19 }, (_v, i): P2 => {
    const t = 1 - (0.92 * i) / 18, an = (k: 0 | 1) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * gipfel[k] + t * t * b[k];
    return [an(0), an(1)];
  });
}

/** Im Wurf zieht die Kugel eine Sichel hinter sich her; im Bild darauf verlöschen davon noch drei Fetzen. */
const wurfspur: Spur = (g) => {
  const t = g.o.ph * 16 - WURF, bahn = wurfbogen(), r = KUGEL * 1.85 * 0.92;
  if (t < -0.01 || t > 1.5) return [];
  if (t < 0.5) return [{ bahn, r }];
  const treibt = bahn.map(([x, y]): P2 => [x + 20, y - 40]);
  return [[0.16, 0.36, 0.34], [0.44, 0.58, 0.26], [0.68, 0.78, 0.18]].map(([von, bis, q]) => ({ bahn: treibt, r: r * q, von, bis, kalt: 0.32 + 0.25 * von }));
};
const keine: Spur = () => [];

export const feuergeist: Stueck = {
  id: 'gegner/feuergeist', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen(keine), { frames: 12, fps: 8, gerippe: zu((i) => schwebt(i / 12)) }),
    lauf: bewegung(wesen(keine), { frames: 14, fps: (14 * 3) / WEG, weg: WEG, gerippe: zu((i) => zieht(i / 14)), feld: [-1250, -1950, 950, 40] }),
    angriff: bewegung(wesen(wurfspur), {
      frames: 16, fps: FPS, gerippe: zu(wirft), feld: [-950, -2150, 1350, 40],
    }),
    death: tod(wesen(keine), { frames: 17, fps: TODFPS, gerippe: zu(stirbt), feld: [-1150, -2250, 1150, 40] }, { treffer: [180, -800], von: 7.5, bis: 15, gross: 1250, herz: (g) => g.brust(0, 200), koerper, seed: 43 }),
  },
};
