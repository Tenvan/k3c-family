// Yurei (Sengoku, 0,80 M, schwebt): ersetzt den Grubengeist, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Totengeist ohne Füße, der mit einem kaltblauen Irrlicht zuschlägt; zwei weitere ziehen neben ihm her.
import { glatt, hex, klemme, M, mix, mix3, type Ebenen, type Stueck } from '../../core';
import { widerschein } from '../foes-cave/glimmer';
import type { Glut } from '../foes/glow';
import { plus, richtung, TAU, type P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { fliegt, HIEB, HIEBBILDER, schlaegt, schwebt, stirbt } from '../foes-mine/ghostMoves';
import { gerippe, type Gerippe, type Pose } from '../foes-mine/ghostPose';
import { sichel } from '../foes-mine/swoosh';
import { GEISTERBLAU, GEISTERKERN } from './tones';
import { FLAMME, male } from './yureiBody';
import { AUGEN } from './yureiHead';

/** Scheitel im Schweben in Einheiten, Maßstab wie beim Grubengeist. */
const FAKTOR = (0.8 * M) / 1160;
/** Ein Wellenschlag des Kimonos; bei 4 Units je Sekunde 0,8 s. */
const WEG = 3.2;
const FPS = 16;
const SCHEIN = hex('#6f9fe0');
const SAUM = hex('#cfe6ff');

/** Löst den Leib nach unten in Nebel auf: Kopf, Rumpf und Ärmel bleiben dicht, wo die Füße wären, ist nichts mehr. */
function durchscheinen(e: Ebenen, g: Gerippe, wach: number): void {
  const { farbe, normal, glut, fx, fy } = e, [hx, hy] = g.huefte(0, 60), F = FAKTOR;
  if (!normal || !glut) return;
  for (let y = 0; y < farbe.h; y++) for (let x = 0; x < farbe.w; x++) {
    const i = (y * farbe.w + x) * 4, a = farbe.d[i + 3];
    if (a <= 0) continue;
    const X = (x + 0.5 - fx) / F, Y = (y + 0.5 - fy) / F, nx = (normal.d[i] / a) * 2 - 1, ny = (normal.d[i + 1] / a) * 2 - 1, rand = klemme(nx * nx + ny * ny);
    const tief = Math.hypot(X - hx, Y - hy) * glatt(-60, 160, Y - hy), weht = glatt(60, 470, tief), k = mix(1, mix(0.8, 0.95, rand), glatt(0, 160, tief)) * mix(1, 0.16, weht), hell = (farbe.d[i] + farbe.d[i + 1] + farbe.d[i + 2]) / (3 * a);
    const schein = wach * k * (0.05 + 0.14 * hell), saum = wach * k * 0.5 * rand ** 2.6 * (0.3 + hell);
    for (let c = 0; c < 4; c++) {
      if (c < 3) glut.d[i + c] += (schein * SCHEIN[c] + saum * SAUM[c]) * a;
      farbe.d[i + c] *= k;
      normal.d[i + c] *= k;
    }
  }
}

/** Irrlicht (Hitodama): runder Kern, dessen Schweif in Richtung `w` verweht; eine Welle je Umlauf. */
function irrlicht(l: Glut, p: P2, r: number, w: number, ph: number, k: number): void {
  const c = Math.cos(w), s = Math.sin(w), q = (t: number): P2 => {
    const a = r * 4.4 * t, b = r * 0.95 * t * Math.sin(TAU * (ph - t * 0.8));
    return [p[0] + c * a - s * b, p[1] + s * a + c * b];
  };
  l.schein(p, r * 4.6, GEISTERBLAU, 0.36 * k, 1.8);
  l.zug([0, 0.2, 0.45, 0.7, 1].map((t) => [...q(t), r * [0.95, 1, 0.7, 0.38, 0.05][Math.round(t * 4)]]), (t, rand) => [mix3(mix3(GEISTERKERN, GEISTERBLAU, klemme(rand * 0.9 + t * 0.7)), hex('#3a4cff'), t * 0.6), k * (0.95 - 0.6 * t) * (1 - 0.55 * rand)]);
  l.schein(p, r * 0.9, GEISTERKERN, 0.8 * k, 1.4);
}
/** Zwei Irrlichter ziehen auf kleinen Kreisen hinter Kopf und Hüfte mit. */
function begleiter(l: Glut, g: Gerippe, k: number): void {
  const { ph, zug } = g.o, weht = Math.PI * (1.5 - 0.42 * klemme(zug, 0, 1.1));
  for (const [x, y, r, v] of [[-236, -228, 30, 0.1], [-268, 128, 24, 0.55]]) {
    const q = g.brust(x, y), w = TAU * (ph + v);
    irrlicht(l, [q[0] + 30 * Math.cos(w), Math.min(-60, q[1] + 24 * Math.sin(w))], r, weht, ph + v, k * 0.9);
  }
}

const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, fein: 5, feld: [-760, -1330, 760, 40], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x, y + 712];
  },
  leuchte: (l, g, wach) => {
    durchscheinen(l.e, g, wach);
    const p = g.laterne(...FLAMME), k = g.o.licht * wach;
    widerschein(l, [{ ort: p, r: 480, k: 0.6 * k, f: GEISTERBLAU }]);
    irrlicht(l, p, 40, Math.PI * (1.5 - 0.36 * klemme(g.o.zug, 0, 1.1)), g.o.ph, k);
    begleiter(l, g, Math.min(1, g.o.licht) * wach);
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: (g.o.bw * 0.35 + g.o.kw) * 0.017 + 0.1, l: a.l, b: 7, k: a.k * wach });
  },
  merk: (g) => ({ spitze: g.laterne(...FLAMME), hand: g.armF.hand, auge: g.kopf(AUGEN[0].u, AUGEN[0].v) }),
};
const zu = (h: (i: number) => Pose) => (i: number) => gerippe(h(i));
/** Woraus im Tod Rauch steigt: Der leere Kimono liegt da schon. */
const koerper = (g: Gerippe): P2[] => [g.kopf(0, 0), g.brust(-40, -60), g.brust(50, 0), g.brust(-30, 120), g.huefte(0, 60), g.armN.ellbogen, g.armF.ellbogen].map(([x, y]) => [g.o.x + 1.35 * (x - g.o.x), klemme(y + 60, -300, -40)]);

/** Lichtspur des Irrlichts vom höchsten Punkt nach vorn. */
function lichtspur(e: Ebenen, l: Glut, i: number): void {
  const bahn = (q: number): [P2, P2] => {
    const g = gerippe(schlaegt(i - q)), p = richtung(g.o.pendel, 1);
    return [plus(g.armF.hand, [p[0] * 50, p[1] * 50]), plus(g.armF.hand, [p[0] * 168, p[1] * 168])];
  };
  if (i === HIEB - 1) sichel(e, l, { bahn, lang: 0.8, k: 0.4, glut: 0.5, farbe: GEISTERBLAU, hinter: true });
  if (i === HIEB) sichel(e, l, { bahn, lang: 1, k: 0.95, glut: 0.75, farbe: hex('#b4dcff'), hinter: true });
}

/** Kalter Stoß am Ziel: Ballen und Strahlen aus Licht, dazu drei kleine Irrlichter, die nach vorn davonschießen. */
function lichtstoss(l: Glut, i: number): void {
  const t = i - HIEB, k = [1, 0.5, 0][t] ?? 0, p = gerippe(schlaegt(HIEB)).laterne(...FLAMME);
  if (t < 0 || t > 2) return;
  l.schein(p, 310, GEISTERBLAU, 0.6 * k, 1.6 + 0.8 * t).schein(p, 110, GEISTERKERN, 0.4 * k * k, 1.5);
  if (k > 0) for (const [w, L] of [[-1.4, 150], [-0.76, 210], [-0.16, 180], [0.4, 220], [1, 150], [2.4, 130]]) {
    const von = 46 + 22 * t, q = (d: number): P2 => [p[0] + Math.cos(w) * d, p[1] + Math.sin(w) * d];
    l.zug([[...q(von), 3], [...q(von + L * 0.3), 10 * k + 2], [...q(von + L), 1]], (u, rand) => [mix3(GEISTERKERN, GEISTERBLAU, klemme(u + rand * 0.5)), 0.85 * k * (1 - 0.7 * u)]);
  }
  for (const [w, v] of [[-0.55, 150], [-0.08, 190], [0.36, 140]]) {
    const d = 95 + v * t * 0.8;
    irrlicht(l, [p[0] + Math.cos(w) * d, p[1] + Math.sin(w) * d], 15 - 2.5 * t, w + Math.PI, t * 0.3, 1 - 0.32 * t);
  }
}

export const yurei: Stueck = {
  id: 'gegner/yurei',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 7, gerippe: zu((i) => schwebt(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * 4) / WEG, weg: WEG, gerippe: zu((i) => fliegt(i / 14)), feld: [-900, -1330, 800, 40] }),
    angriff: bewegung(wesen, { frames: HIEBBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-900, -1720, 1060, 40], danach: (e, l, _g, i) => {
      lichtspur(e, l, i);
      lichtstoss(l, i);
    } }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-900, -1450, 760, 40] }, { treffer: [90, -700], von: 8, bis: 15, gross: 860, herz: (g) => g.brust(10, 40), koerper, seed: 53 }),
  },
};
