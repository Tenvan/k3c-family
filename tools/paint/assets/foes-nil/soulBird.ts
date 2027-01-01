// Seelenvogel (Nil): ersetzt die Fledermaus, darum deren Bewegungen, Bildzahlen und Merkpunkte. Er fliegt auf 0,75 M; der Fußpunkt bleibt die Gehlinie, die Höhe steckt im Bild.
import { hex, klemme, M, mix3, type Ebenen, type Stueck } from '../../core';
import { wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import { strecke, type P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, WEISSGLUT } from '../foes/tones';
import { AUFPRALL, beisst, BISS, BISSBILDER, fliegt, schwebt, stirbt } from '../foes-cave/batMoves';
import { fluggerippe, type Fluggerippe, type Flughaltung } from '../foes-cave/batPose';
import { sichel } from '../foes-cave/swoosh';
import { AUGEN, male } from './soulBirdBody';

/** Höhe der Fledermaus in Einheiten; daraus der Maßstab. */
const HOCH = 430;
const FAKTOR = (0.35 * M) / HOCH;
/** Ein Flügelschlag trägt 2,5 Units weit; bei 7 Units je Sekunde sind das 0,36 s. */
const WEG = 2.5;
const TEMPO = 7;

const wesen: Wesen<Fluggerippe> = {
  faktor: FAKTOR, fein: 5, feld: [-680, -1600, 740, 40], male,
  anker: (g) => [g.h.x, g.h.y],
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u * 0.86 + 8, a.v * 0.86 - 4), win: g.kopfW + 0.05, l: a.l, b: 6.5, k: wach });
  },
  merk: (g) => ({ spitze: g.kopf(80, 30), hand: g.fuesse[0], auge: g.kopf(46, -22) }),
};
const zu = (h: (i: number) => Flughaltung) => (i: number) => fluggerippe(h(i));
const koerper = (g: Fluggerippe): P2[] => [g.ort([-120, 0, 0]), g.ort([0, 0, 0]), g.ort([80, 10, 0]), g.kopf(0, 0), g.nah.ellbogen, g.nah.gelenk, g.fern.gelenk, g.nah.fuss];

/** Zuschnappen: Spuren der Fänge schnellen zusammen. */
function biss(l: Glut, g: Fluggerippe, i: number): void {
  const k = i === BISS ? 1 : i === BISS + 1 ? 0.35 : 0;
  if (k > 0) for (const [x, s, L] of [[92, -1, 1], [60, -1, 0.7], [84, 1, 0.8], [54, 1, 0.6]]) {
    const p = (t: number): P2 => g.kopf(x + 16 * t * t, 26 + s * (6 + 92 * L * t));
    l.zug([[...p(1), 1], [...p(0.6), 6], [...p(0.2), 8], [...p(0), 3]], (t, rand) => [mix3(mix3(MAGENTA, hex('#ff8ae6'), 0.3), WEISSGLUT, t), k * (0.3 + 0.7 * t) * (1 - 0.5 * rand)]);
  }
}

/** Flugbahn des Sturzes: vom Kippen (Bild 5) bis zum Biss, Richtung im Bogenmaß. */
const STURZWEG = strecke(fluggerippe(beisst(BISS - 2)).kopf(0, 0), fluggerippe(beisst(BISS)).kopf(0, 0));
/** Zwei schmale Windspuren entlang der Flugbahn, über den Ohren und unter dem Kinn; vorn spitz, der Leib verdeckt sie. */
function sturzspur(e: Ebenen, l: Glut, i: number): void {
  if (i !== BISS && i !== BISS - 1) return;
  const quer: P2 = [-Math.sin(STURZWEG), Math.cos(STURZWEG)];
  for (const [mitte, breit, k] of [[-222, 52, 1.7], [158, 36, 1.4]]) {
    const bahn = (q: number): [P2, P2] => {
      const [x, y] = fluggerippe(beisst(i - q)).kopf(-10, 0), d = breit * (0.15 + 0.85 * Math.sin(klemme(q / 0.9) * 1.57));
      return [[x + quer[0] * (mitte - d), y + quer[1] * (mitte - d)], [x + quer[0] * (mitte + d), y + quer[1] * (mitte + d)]];
    };
    sichel(e, l, { bahn, lang: 1.2 * (i - BISS) + 2.4, k: i === BISS ? k : k * 0.7, glut: 0.5, hinter: true, weich: true });
  }
}

const STAUBLICHT = hex('#b8a88c');
/** Staub des Aufpralls: ein paar flache Ballen, die nach beiden Seiten wegrollen. `t` = Bilder seit dem Aufprall. */
function staub(e: Ebenen, l: Glut, x: number, t: number): void {
  if (t < 0 || t > 4) return;
  for (const [s, r, seed] of [[-1, 74, 3], [-0.5, 58, 7], [0.15, 50, 11], [0.6, 62, 15], [1.05, 78, 19]]) {
    const k = Math.sqrt((t + 0.5) / 4.5), ort: P2 = [x + s * (90 + 210 * k), -30 - 40 * k];
    // Etwas eigenes Licht, sonst geht der Staub im dunklen Boden unter
    l.schein(ort, r * 1.3, STAUBLICHT, 0.3 * (1 - t / 4));
    wolke(e, FAKTOR, { ort, r: r * (0.7 + 0.7 * k), tief: hex('#8d8070'), hell: hex('#efe0c4'), deck: 0.95 * (1 - t / 4) ** 0.9, seed, dreh: s + k });
  }
}

/** Bilder der langen Todesfassung je gemaltem Bild (siehe `tod`). */
const RAFFUNG = 16 / 13;

export const seelenvogel: Stueck = {
  id: 'gegner/seelenvogel',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 22, gerippe: zu((i) => schwebt(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * TEMPO) / WEG, weg: WEG, gerippe: zu((i) => fliegt(i / 14)) }),
    angriff: bewegung(wesen, { frames: BISSBILDER, fps: 16, gerippe: zu(beisst), feld: [-740, -1740, 1000, 40], danach: (e, l, g, i) => {
      sturzspur(e, l, i);
      biss(l, g, i);
    } }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu(stirbt), feld: [-820, -1700, 740, 40], danach: (e, l, g, i) => staub(e, l, g.h.x, i * RAFFUNG - AUFPRALL) }, { treffer: [10, -930], von: 11.2, bis: 15.8, gross: 560, herz: (g) => g.ort([0, 0, 0]), koerper, seed: 41 }),
  },
};
