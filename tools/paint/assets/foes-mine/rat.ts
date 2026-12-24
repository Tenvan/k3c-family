// Ratte des Rattenschwarms (0,2 M): ein einzelnes Tier, das Spiel zeichnet vier versetzt. Struppig, räudig, schnell und dicht am Boden.
import { glatt, hex, klemme, M, MASSSTAB, mix, mix3, zufall, type Ebenen, type Gl, type Stueck } from '../../core';
import { tupfer, wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, WEISSGLUT } from '../foes/tones';
import { huelle } from '../foes/wolfBody';
import { AUGE, male } from './ratBody';
import { AUFPRALL, beisst, BISS, BISSBILDER, lauf, steht, stirbt } from './ratMoves';
import { gerippe, type Gerippe, type Pose } from './ratPose';

/** Ohrspitze im Stand in Einheiten. */
const HOCH = 318;
const FAKTOR = (0.2 * M) / HOCH;
/** Ein Galoppsprung; bei 6 Units je Sekunde 0,43 s. */
const WEG = 2.6;
const FPS = 16;

const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, fein: 7, feld: [-760, -400, 420, 40], male,
  anker: (g) => [g.o.x, g.o.y],
  leuchte: (l, g, wach) => {
    l.auge({ ort: g.kopf(...AUGE), win: g.kopfW + 0.3, l: 13, b: 7, k: wach * 0.8 });
  },
  merk: (g) => ({ spitze: g.kopf(150, 14), hand: g.bein.vn[3], auge: g.kopf(...AUGE) }),
};
const zu = (h: (i: number) => Pose) => (i: number) => gerippe(h(i));
const koerper = (g: Gerippe): P2[] => [0.1, 0.3, 0.5, 0.7, 0.9].map((u, i) => huelle(g.rumpf).haut(u, i % 2 ? -0.4 : 0.4)).concat([g.kopf(80, 0), g.bein.hn[1]]);

/** Zuschnappen: zwei Bissbögen, die im Treffer weit offen um das Ziel stehen und im Bild danach zusammenschlagen. */
function schnapp(l: Glut, g: Gerippe, i: number): void {
  const auf = i === BISS, k = auf ? 1 : i === BISS + 1 ? 0.4 : 0, spalt = auf ? 40 : 5, R = auf ? 72 : 56, hoch = auf ? 34 : 20, breit = auf ? 15 : 8;
  if (k > 0) for (const s of [-1, 1]) {
    // Flacher Bogen über bzw. unter dem Ziel, mitten breit, an den Enden spitz
    const bogen = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((t): Gl => {
      const [x, y] = g.kopf(178 + t * R, 14 + s * (spalt + hoch * (1 - t * t)));
      return [x, Math.min(y, -8), 1.5 + breit * (1 - t * t)];
    });
    l.zug(bogen, (_t, rand) => [mix3(WEISSGLUT, MAGENTA, 0.1 + 0.8 * rand), k * (1 - 0.6 * rand)]);
  }
}

const ERDE = hex('#4b3626');
const ERDE_H = hex('#84705a');
const STAUB = hex('#a58a68');

/** Krumen, die die Hinterläufe hochwerfen: jede mit eigener Größe, Geburt und Wurfbahn, dazu ein Staubhauch am Boden. */
function dreck(e: Ebenen, i: number, frames: number, weg: number): void {
  const r = zufall(67), seit = (geburt: number) => (((i / frames - geburt) % 1) + 1) % 1;
  for (let n = 0; n < 6; n++) {
    const [z1, z2, z3, z4, z5] = [r(), r(), r(), r(), r()], t = seit(0.17 + 0.15 * z1) / (0.24 + 0.24 * z2), gr = 11 + 15 * z3 ** 1.6;
    if (t >= 1) continue;
    // Der Boden zieht unter ihr weg; die Krume fliegt ihm teils nach, teils entgegen
    const x = -160 - 60 * z4 - t * (0.24 + 0.24 * z2) * weg * (0.55 + 0.6 * z5), y = -12 - (46 + 88 * z4) * 4 * t * (1 - t);
    tupfer(e, FAKTOR, [x, y], z5 * 6 + t * 5, [gr, gr * (0.7 + 0.25 * z1)], mix3(ERDE, ERDE_H, z3), 1 - t ** 3, n + 3);
  }
  for (let n = 0; n < 7; n++) {
    const [z1, z2, z3] = [r(), r(), r()], t = seit(0.18 + 0.1 * z1) / 0.32;
    if (t < 1) wolke(e, FAKTOR, { ort: [-150 - 70 * z2 - t * 0.32 * weg * (0.7 + 0.3 * z3), -14 - (18 + 40 * z1) * t], r: 26 + 22 * z3 + 40 * t, tief: mix3(ERDE, STAUB, 0.5), hell: STAUB, deck: 0.5 * (1 - t) ** 1.2 * glatt(0, 0.1, t), seed: 5 + n * 3, dreh: t + n });
  }
}

/** Kleiner Staub, wenn sie im Tod aufschlägt; `t` = Bilder seit dem Aufprall. */
function plumps(e: Ebenen, t: number): void {
  if (t < 0 || t > 5) return;
  for (let n = 0; n < 7; n++) {
    const w = n / 3 - 1, s = klemme((t + 0.6) / (3.6 + (n % 3)));
    wolke(e, FAKTOR, { ort: [-130 + w * mix(150, 300, s ** 0.5), -16 - 34 * s * (1.2 - Math.abs(w))], r: 34 + 50 * s, tief: mix3(ERDE, STAUB, 0.5), hell: STAUB, deck: 0.6 * (1 - s) ** 1.1, seed: n * 3 + 1, dreh: n + s });
  }
}

export const rattenschwarm: Stueck = {
  id: 'gegner/rattenschwarm',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 7, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * 6) / WEG, weg: WEG, gerippe: zu((i) => lauf(i / 14, (WEG * MASSSTAB) / FAKTOR)), danach: (e, _l, _g, i) => dreck(e, i, 14, (WEG * MASSSTAB) / FAKTOR) }),
    angriff: bewegung(wesen, { frames: BISSBILDER, fps: FPS, gerippe: zu(beisst), feld: [-760, -520, 700, 40], danach: (_e, l, g, i) => schnapp(l, g, i) }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-760, -480, 480, 40], danach: (e, _l, _g, i) => plumps(e, i - AUFPRALL) }, { treffer: [70, -200], von: 7, bis: 15, gross: 420, herz: (g) => huelle(g.rumpf).haut(0.55, 0.1), koerper, seed: 41 }),
  },
};
