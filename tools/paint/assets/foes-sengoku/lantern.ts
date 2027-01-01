// Laternengeist (Chochin-obake, Sengoku, 0,40 M, schwebt auf 0,75 M): ersetzt die Höhlenfledermaus, darum deren Flugbahn, Bildzahlen und Biss. Der Fußpunkt bleibt die Gehlinie, die Höhe steckt im Bild.
import { hex, klemme, M, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import { strecke, type P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, WEISSGLUT } from '../foes/tones';
import { AUFPRALL, beisst, BISS, BISSBILDER, fliegt, schwebt, stirbt } from '../foes-cave/batMoves';
import type { Flughaltung } from '../foes-cave/batPose';
import { sichel } from '../foes-cave/swoosh';
import { AUGE, laterne, male, type Laterne } from './lanternBody';

const FAKTOR = (0.35 * M) / 430;
/** Ein Flattern trägt 2,5 Units weit; bei 7 Units je Sekunde sind das 0,36 s. */
const WEG = 2.5;
const TEMPO = 7;
const GLUT: RGB = hex('#ff8a2a');
const KERN: RGB = hex('#ffe08a');

const wesen: Wesen<Laterne> = {
  faktor: FAKTOR, fein: 5, feld: [-620, -1560, 700, 40], male,
  anker: (g) => [g.h.x, g.h.y],
  leuchte: (l, g, wach) => {
    const flackern = 0.9 + 0.1 * Math.sin(g.ph * 6.283 * 2) + 0.06 * Math.sin(g.ph * 6.283 * 5);
    l.schein(g.L(10, 20), 380, GLUT, 0.42 * wach * flackern).schein(g.L(14, -40), 170, mix3(GLUT, KERN, 0.3), 0.5 * wach * flackern);
    // Im Rachen brennt die Kerze
    l.schein(g.L(10, 100 + g.auf), 130, mix3(GLUT, KERN, 0.4), 0.55 * wach * flackern).schein(g.L(40, 50 + g.auf), 30 + g.auf * 0.5, KERN, (0.3 + 0.003 * g.auf) * wach * flackern);
    l.auge({ ort: g.L(AUGE.u + 8, AUGE.v), win: g.w, l: 17, b: 17, k: wach * 0.8 });
  },
  merk: (g) => ({ spitze: g.L(120, 50), hand: g.L(0, 210 + g.auf), auge: g.L(AUGE.u, AUGE.v) }),
};
/** `n` = Bilder je Flackern und Wehen. */
const zu = (h: (i: number) => Flughaltung, n: number) => (i: number) => laterne(h(i), i / n);
const koerper = (g: Laterne): P2[] => [g.L(0, -120), g.L(-60, -40), g.L(60, -40), g.L(0, 20), g.L(-50, 90), g.L(50, 90), g.L(0, 150), g.L(-160, 0)];

const STURZWEG = strecke([beisst(BISS - 2).x, beisst(BISS - 2).y], [beisst(BISS).x, beisst(BISS).y]);
/** Feuerschweif entlang der Flugbahn, vorn spitz, der Leib verdeckt ihn. */
function schweif(e: Ebenen, l: Glut, i: number): void {
  if (i !== BISS && i !== BISS - 1) return;
  const quer: P2 = [-Math.sin(STURZWEG), Math.cos(STURZWEG)];
  for (const [mitte, breit, k] of [[-150, 46, 1.4], [0, 70, 1], [140, 40, 1.3]]) {
    const bahn = (q: number): [P2, P2] => {
      const { x, y } = beisst(i - q), d = breit * (0.15 + 0.85 * Math.sin(klemme(q / 0.9) * 1.57));
      return [[x + quer[0] * (mitte - d), y + quer[1] * (mitte - d)], [x + quer[0] * (mitte + d), y + quer[1] * (mitte + d)]];
    };
    sichel(e, l, { bahn, lang: 1.2 * (i - BISS) + 2.4, k: i === BISS ? k : k * 0.7, glut: 0.7, farbe: mix3(GLUT, KERN, 0.5), hinter: true, weich: true });
  }
}

/** Zuschnappen: Spuren der Papierzähne schnellen zusammen. */
function biss(l: Glut, g: Laterne, i: number): void {
  const k = i === BISS ? 1 : i === BISS + 1 ? 0.35 : 0;
  if (k > 0) for (const [x, s, L] of [[118, -1, 1], [78, -1, 0.7], [108, 1, 0.8], [66, 1, 0.6]]) {
    const p = (t: number): P2 => g.L(x + 16 * t * t, 44 + s * (6 + 100 * L * t));
    l.zug([[...p(1), 1], [...p(0.6), 6], [...p(0.2), 8], [...p(0), 3]], (t, rand) => [mix3(mix3(GLUT, MAGENTA, 0.35), WEISSGLUT, t), k * (0.3 + 0.7 * t) * (1 - 0.5 * rand)]);
  }
}

/** Beim Aufprall stieben Glutfunken und Asche auseinander. `t` = Bilder seit dem Aufprall. */
function asche(e: Ebenen, l: Glut, x: number, t: number): void {
  if (t < 0 || t > 4) return;
  const k = Math.sqrt((t + 0.5) / 4.5);
  for (const [s, r, seed] of [[-1, 70, 3], [-0.4, 54, 7], [0.5, 60, 11], [1.05, 74, 15]]) wolke(e, FAKTOR, { ort: [x + s * (90 + 200 * k), -30 - 46 * k], r: r * (0.7 + 0.7 * k), tief: hex('#5a4c48'), hell: hex('#cdb8a0'), deck: 0.85 * (1 - t / 4) ** 0.9, seed, dreh: s + k });
  for (let j = 0; j < 12; j++) {
    const w = -0.3 - j * 0.24, v = 120 + 60 * ((j * 5) % 4);
    l.funke([x + Math.cos(w) * v * (0.4 + k), Math.min(-10, -50 + Math.sin(w) * v * (0.5 + k) + 90 * k * k)], w, 9, 1.5, (1 - t / 4) * 0.9, j);
  }
}

/** Bilder der langen Todesfassung je gemaltem Bild (siehe `tod`). */
const RAFFUNG = 16 / 13;

export const laternengeist: Stueck = {
  id: 'gegner/laternengeist',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 22, gerippe: zu((i) => schwebt(i / 12), 12) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * TEMPO) / WEG, weg: WEG, gerippe: zu((i) => fliegt(i / 14), 14) }),
    angriff: bewegung(wesen, { frames: BISSBILDER, fps: 16, gerippe: zu(beisst, BISSBILDER / 2), feld: [-700, -1700, 980, 40], danach: (e, l, g, i) => {
      schweif(e, l, i);
      biss(l, g, i);
    } }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu(stirbt, 8), feld: [-760, -1640, 700, 40], danach: (e, l, g, i) => asche(e, l, g.h.x, i * RAFFUNG - AUFPRALL) }, { treffer: [10, -930], von: 11.2, bis: 15.8, gross: 560, herz: (g) => g.L(0, 0), koerper, seed: 41 }),
  },
};
