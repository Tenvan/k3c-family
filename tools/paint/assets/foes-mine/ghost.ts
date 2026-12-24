// Grubengeist (0,8 M): ein Bergmann, der nie wieder hochkam. Er schwebt halb durchsichtig, leuchtet schwach und schlägt mit seiner Laterne zu.
import { glatt, hex, klemme, M, mix, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import { widerschein } from '../foes-cave/glimmer';
import type { Glut } from '../foes/glow';
import { plus, richtung, type P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { WEISSGLUT } from '../foes/tones';
import { FLAMME, male } from './ghostBody';
import { AUGEN } from './ghostHead';
import { fliegt, HIEB, HIEBBILDER, schlaegt, schwebt, stirbt } from './ghostMoves';
import { gerippe, type Gerippe, type Pose } from './ghostPose';
import { sichel } from './swoosh';

/** Helmkamm im Schweben in Einheiten, daraus der Maßstab. */
const HOCH = 1160;
const FAKTOR = (0.8 * M) / HOCH;
/** Ein Wellenschlag der Schleppe; bei 4 Units je Sekunde 0,8 s. */
const WEG = 3.2;
const FPS = 16;
/** Licht der Laterne und kühler Eigenschein. */
const LICHT = hex('#ff9ae6');
const KALT = hex('#7fe0dc');

/** Macht den Geist durchscheinend: Die Mitte lässt den Grund durch, Ränder und Falten bleiben dichter und schimmern, die Schleppe verweht. Gesicht und Laterne bleiben lesbar, der Helm löst sich am Rand auf. */
function durchscheinen(e: Ebenen, g: Gerippe, wach: number): void {
  const { farbe, normal, glut, fx, fy } = e, [ox, oy] = g.kopf(0, 0), [ux, uy] = g.kopf(0, 1), [kx, ky] = g.kopf(20, 0), [hx, hy] = g.huefte(0, 60), [lx, ly] = g.laterne(...FLAMME), F = FAKTOR;
  if (!normal || !glut) return;
  for (let y = 0; y < farbe.h; y++) for (let x = 0; x < farbe.w; x++) {
    const i = (y * farbe.w + x) * 4, a = farbe.d[i + 3];
    if (a <= 0) continue;
    const X = (x + 0.5 - fx) / F, Y = (y + 0.5 - fy) / F, nx = (normal.d[i] / a) * 2 - 1, ny = (normal.d[i + 1] / a) * 2 - 1, rand = klemme(nx * nx + ny * ny);
    const fest = Math.max(glatt(230, 130, Math.hypot(X - kx, Y - ky)), glatt(120, 80, Math.hypot(X - lx, Y - ly))), weht = glatt(20, 460, Math.hypot(X - hx, Math.max(0, Y - hy)) * (Y > hy ? 1 : 0));
    // Über der Krempe liegt der Helm: in der Mitte fast dicht, zum Umriss hin durchscheinend
    const helm = fest * glatt(-26, -52, (X - ox) * (ux - ox) + (Y - oy) * (uy - oy)), dicht = mix(0.97, mix(0.88, 0.58, rand ** 1.3), helm);
    const k = mix(mix(0.62, 0.9, rand), dicht, fest) * mix(1, 0.4, weht), schein = wach * k * (0.05 + 0.2 * rand ** 1.5) * mix(1, 0.55, fest);
    for (let c = 0; c < 4; c++) {
      if (c < 3) glut.d[i + c] += schein * KALT[c] * a + wach * 0.1 * farbe.d[i + c] * k;
      farbe.d[i + c] *= k;
      normal.d[i + c] *= k;
    }
  }
}

/** Schwaches Licht der Laterne: Kern, enger Hof und Widerschein auf Hand, Gesicht und Hemd. */
function laternenlicht(l: Glut, g: Gerippe, k: number): void {
  const p = g.laterne(...FLAMME);
  widerschein(l, [{ ort: p, r: 520, k: 0.75 * k, f: LICHT }]);
  l.zug([[...g.laterne(0, 58), 8], [...p, 25], [...g.laterne(0, 112), 14]], (_t, rand) => [mix3(WEISSGLUT, LICHT, rand), 0.62 * k * (1 - 0.6 * rand)]);
  l.schein(p, 175, LICHT, 0.34 * k, 2);
}

const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, fein: 5, feld: [-760, -1330, 760, 40], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x, y + 712];
  },
  leuchte: (l, g, wach) => {
    durchscheinen(l.e, g, wach);
    laternenlicht(l, g, g.o.licht * wach);
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: (g.o.bw * 0.35 + g.o.kw) * 0.017 + 0.16, l: a.l, b: 7, k: 0.6 * wach });
  },
  merk: (g) => ({ spitze: g.laterne(...FLAMME), hand: g.armF.hand, auge: g.kopf(AUGEN[0].u, AUGEN[0].v) }),
};
const zu = (h: (i: number) => Pose) => (i: number) => gerippe(h(i));
/** Woraus im Tod Rauch steigt: Er liegt da schon, der Rauch kriecht breit über den Boden. */
const koerper = (g: Gerippe): P2[] => [g.kopf(0, 0), g.brust(-40, -60), g.brust(50, 0), g.brust(-30, 120), g.huefte(0, 60), g.armN.ellbogen, g.armF.ellbogen].map(([x, y]) => [g.o.x + 1.35 * (x - g.o.x), klemme(y + 60, -300, -40)]);

/** Lichtspur der Laterne vom höchsten Punkt nach vorn. */
function lichtspur(e: Ebenen, l: Glut, i: number): void {
  const bahn = (q: number): [P2, P2] => {
    const g = gerippe(schlaegt(i - q)), p = richtung(g.o.pendel, 1);
    return [plus(g.armF.hand, [p[0] * 40, p[1] * 40]), plus(g.armF.hand, [p[0] * 172, p[1] * 172])];
  };
  if (i === HIEB - 1) sichel(e, l, { bahn, lang: 0.8, k: 0.4, glut: 0.5, farbe: LICHT, hinter: true });
  if (i === HIEB) {
    sichel(e, l, { bahn, lang: 1, k: 0.95, glut: 0.75, farbe: hex('#ffc4f0'), hinter: true });
  }
}

/** Lichtstoß am Ziel: Ballen, ungleiche Strahlen und drei Funken nach vorn; im Bild danach ist er halb so stark, dann fliegen nur noch die Funken. */
function lichtstoss(l: Glut, i: number): void {
  const t = i - HIEB, k = [1, 0.5, 0][t] ?? 0, p = gerippe(schlaegt(HIEB)).laterne(...FLAMME), r = zufall(71);
  if (t < 0 || t > 2) return;
  l.schein(p, 310, LICHT, 0.55 * k, 1.6 + 0.8 * t).schein(p, 110, WEISSGLUT, 0.35 * k * k, 1.5);
  if (k > 0) for (const w0 of [-1.35, -0.72, -0.2, 0.34, 0.95, 2.5]) {
    const w = w0 + (r() - 0.5) * 0.2, L = (120 + 110 * r()) * (0.75 + 0.35 * t), von = 46 + 22 * t, q = (d: number): P2 => [p[0] + Math.cos(w) * d, p[1] + Math.sin(w) * d];
    l.zug([[...q(von), 3], [...q(von + L * 0.3), 10 * k + 2], [...q(von + L), 1]], (u, rand) => [mix3(WEISSGLUT, LICHT, klemme(u + rand * 0.5)), 0.85 * k * (1 - 0.7 * u)]);
  }
  for (const [w, v] of [[-0.5, 150], [-0.12, 185], [0.32, 140]]) {
    const d = 95 + v * t * 0.8;
    l.funke([p[0] + Math.cos(w) * d, p[1] + Math.sin(w) * d + 26 * t * t], w, 13 - 2.5 * t, 0.3 * t, 1 - 0.3 * t, Math.round(v));
  }
}

export const grubengeist: Stueck = {
  id: 'gegner/grubengeist',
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
