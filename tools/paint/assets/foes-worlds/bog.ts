// Moorgeist (Britannien): ersetzt den Grubengeist, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Er schwebt über dem Moor und schlägt mit einem Irrlicht im Wurzelkorb zu.
import { glatt, hex, klemme, M, mix, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import { widerschein } from '../foes-cave/glimmer';
import { tupfer } from '../foes/dust';
import type { Glut } from '../foes/glow';
import { plus, richtung, type P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { fliegt, HIEB, HIEBBILDER, schlaegt, schwebt, stirbt } from '../foes-mine/ghostMoves';
import { gerippe, type Gerippe, type Pose } from '../foes-mine/ghostPose';
import { sichel } from '../foes-mine/swoosh';
import { FLAMME, male } from './bogBody';
import { AUGEN } from './bogHead';
import { IRRKERN, IRRLICHT } from './tones';

/** Scheitel des Mooses im Schweben in Einheiten, daraus der Maßstab wie beim Grubengeist. */
const HOCH = 1160;
const FAKTOR = (0.8 * M) / HOCH;
/** Ein Wellenschlag der Schleppe; bei 4 Units je Sekunde 0,8 s. */
const WEG = 3.2;
const FPS = 16;
/** Kühler Eigenschein der Schleppe. */
const KALT = hex('#5fc8a8');
/** Helles Randlicht: Er soll sich nachts vom Moor abheben. */
const SAUM = hex('#a8ffdc');

/** Löst den Leib nach unten in Nebel auf: Kopf, Rumpf und Arme bleiben fast dicht, der Umriss schimmert, die Schleppe verweht. */
function durchscheinen(e: Ebenen, g: Gerippe, wach: number): void {
  const { farbe, normal, glut, fx, fy } = e, [hx, hy] = g.huefte(0, 40), F = FAKTOR;
  if (!normal || !glut) return;
  for (let y = 0; y < farbe.h; y++) for (let x = 0; x < farbe.w; x++) {
    const i = (y * farbe.w + x) * 4, a = farbe.d[i + 3];
    if (a <= 0) continue;
    const X = (x + 0.5 - fx) / F, Y = (y + 0.5 - fy) / F, nx = (normal.d[i] / a) * 2 - 1, ny = (normal.d[i + 1] / a) * 2 - 1, rand = klemme(nx * nx + ny * ny);
    const tief = Math.hypot(X - hx, Y - hy) * glatt(-90, 130, Y - hy), weht = glatt(30, 480, tief), k = mix(0.96, mix(0.72, 0.9, rand), glatt(0, 140, tief)) * mix(1, 0.38, weht);
    const fern = mix(0.35, 1, glatt(0, 200, tief)), schein = wach * k * (0.09 + 0.1 * rand ** 1.5) * fern, saum = wach * mix(k, 1, 0.5) * 1.15 * rand ** 2.4 * mix(0.7, 1, fern);
    for (let c = 0; c < 4; c++) {
      if (c < 3) glut.d[i + c] += (schein * KALT[c] + saum * SAUM[c]) * a + wach * 0.12 * farbe.d[i + c] * k;
      farbe.d[i + c] *= k;
      normal.d[i + c] *= k;
    }
  }
}

/** Irrlicht: tropfenförmige Flamme mit weißem Kern, enger Hof, Widerschein auf Hand, Gesicht und Moos. */
function irrlicht(l: Glut, g: Gerippe, k: number): void {
  const p = g.laterne(...FLAMME);
  widerschein(l, [{ ort: p, r: 520, k: 0.75 * k, f: IRRLICHT }]);
  l.zug([[...g.laterne(4, 30), 3], [...g.laterne(-3, 58), 13], [...p, 25], [...g.laterne(0, 112), 12]], (_t, rand) => [mix3(IRRKERN, IRRLICHT, rand), 0.62 * k * (1 - 0.6 * rand)]);
  l.schein(p, 175, IRRLICHT, 0.34 * k, 2);
}

const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, fein: 5, feld: [-760, -1330, 760, 40], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x, y + 712];
  },
  leuchte: (l, g, wach) => {
    durchscheinen(l.e, g, wach);
    irrlicht(l, g, g.o.licht * wach);
    // Inneres Leuchten in der Höhlung zwischen den Rippen
    l.schein(g.brust(16, 6), 190, KALT, 0.42 * wach).schein(g.brust(22, 0), 80, SAUM, 0.34 * wach);
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: (g.o.bw * 0.35 + g.o.kw) * 0.017 + 0.16, l: a.l, b: 7, k: 0.6 * wach });
  },
  merk: (g) => ({ spitze: g.laterne(...FLAMME), hand: g.armF.hand, auge: g.kopf(AUGEN[0].u, AUGEN[0].v) }),
};
const zu = (h: (i: number) => Pose) => (i: number) => gerippe(h(i));
/** Woraus im Tod Rauch steigt: Er liegt da schon, der Rauch kriecht breit über den Boden. */
const koerper = (g: Gerippe): P2[] => [g.kopf(0, 0), g.brust(-40, -60), g.brust(50, 0), g.brust(-30, 120), g.huefte(0, 60), g.armN.ellbogen, g.armF.ellbogen].map(([x, y]) => [g.o.x + 1.35 * (x - g.o.x), klemme(y + 60, -300, -40)]);

/** Lichtspur des Irrlichts vom höchsten Punkt nach vorn. */
function lichtspur(e: Ebenen, l: Glut, i: number): void {
  const bahn = (q: number): [P2, P2] => {
    const g = gerippe(schlaegt(i - q)), p = richtung(g.o.pendel, 1);
    return [plus(g.armF.hand, [p[0] * 40, p[1] * 40]), plus(g.armF.hand, [p[0] * 172, p[1] * 172])];
  };
  if (i === HIEB - 1) sichel(e, l, { bahn, lang: 0.8, k: 0.4, glut: 0.5, farbe: IRRLICHT, hinter: true });
  if (i === HIEB) {
    sichel(e, l, { bahn, lang: 1, k: 0.95, glut: 0.75, farbe: hex('#b8ffd8'), hinter: true });
  }
}

/** Moorwasser spritzt vom Schlag nach vorn und oben weg. */
function spritzer(e: Ebenen, i: number): void {
  const t = (i - HIEB) / FPS, p = gerippe(schlaegt(HIEB)).laterne(...FLAMME), r = zufall(77);
  for (let j = 0; j < 22; j++) {
    const w = mix(-1.9, 0.7, r()), v = 1300 + r() * 2200, g = 7 + r() * 11, k = r(), x = p[0] + Math.cos(w) * v * (t + 0.03), y = p[1] + Math.sin(w) * v * (t + 0.03) + 5200 * t * t;
    tupfer(e, FAKTOR, [x, y], w + 2.4 * t, [g * 1.6, g * 0.7], mix3(hex('#1d3a2e'), hex('#6fae7c'), k), klemme(1 - t * 5), j);
  }
}

/** Lichtstoß am Ziel: Ballen, ungleiche Strahlen und drei Funken nach vorn; im Bild danach ist er halb so stark, dann fliegen nur noch die Funken. */
function lichtstoss(e: Ebenen, l: Glut, i: number): void {
  const t = i - HIEB, k = [1, 0.5, 0][t] ?? 0, p = gerippe(schlaegt(HIEB)).laterne(...FLAMME), r = zufall(71);
  if (t < 0 || t > 2) return;
  spritzer(e, i);
  l.schein(p, 310, IRRLICHT, 0.55 * k, 1.6 + 0.8 * t).schein(p, 110, IRRKERN, 0.35 * k * k, 1.5);
  if (k > 0) for (const w0 of [-1.35, -0.72, -0.2, 0.34, 0.95, 2.5]) {
    const w = w0 + (r() - 0.5) * 0.2, L = (120 + 110 * r()) * (0.75 + 0.35 * t), von = 46 + 22 * t, q = (d: number): P2 => [p[0] + Math.cos(w) * d, p[1] + Math.sin(w) * d];
    l.zug([[...q(von), 3], [...q(von + L * 0.3), 10 * k + 2], [...q(von + L), 1]], (u, rand) => [mix3(IRRKERN, IRRLICHT, klemme(u + rand * 0.5)), 0.85 * k * (1 - 0.7 * u)]);
  }
  for (const [w, v] of [[-0.5, 150], [-0.12, 185], [0.32, 140]]) {
    const d = 95 + v * t * 0.8;
    const q: P2 = [p[0] + Math.cos(w) * d, p[1] + Math.sin(w) * d + 26 * t * t], g = 13 - 2.5 * t, h = 1 - 0.3 * t;
    l.schein(q, g * 5, IRRLICHT, 0.35 * h).tupf(q, w, g * 1.6, g * 0.7, mix3(IRRKERN, IRRLICHT, 0.3 * t), h, Math.round(v));
  }
}

export const moorgeist: Stueck = {
  id: 'gegner/moorgeist',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 7, gerippe: zu((i) => schwebt(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * 4) / WEG, weg: WEG, gerippe: zu((i) => fliegt(i / 14)), feld: [-900, -1330, 800, 40] }),
    angriff: bewegung(wesen, { frames: HIEBBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-900, -1720, 1060, 40], danach: (e, l, _g, i) => {
      lichtspur(e, l, i);
      lichtstoss(e, l, i);
    } }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-900, -1450, 760, 40] }, { treffer: [90, -700], von: 8, bis: 15, gross: 860, herz: (g) => g.brust(10, 40), koerper, seed: 53 }),
  },
};
