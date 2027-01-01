// Schlachtenrabe (Britannien): ersetzt die Fledermaus, darum deren Flug, Bildzahlen und Merkpunkte. Ein Bote der Morrigan, in den Federn glimmt Violett. Er fliegt: kleiner Schatten.
import { hex, klemme, M, mix, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import { AUFPRALL, beisst, BISS, BISSBILDER, fliegt, schwebt, stirbt } from '../foes-cave/batMoves';
import { fluggerippe, type Fluggerippe, type Flughaltung } from '../foes-cave/batPose';
import { sichel } from '../foes-cave/swoosh';
import { tupfer } from '../foes/dust';
import type { Glut } from '../foes/glow';
import { strecke, TAU, zwischen, type P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, VIOLETT, WEISSGLUT } from '../foes/tones';
import { AUGE, federn, male } from './ravenBody';

/** Ein Zehntel größer als die Fledermaus, aber auf derselben Flughöhe. */
const GROSS = 1.1, FAKTOR = ((0.35 * M) / 430) * GROSS, WEG = 2.5, TEMPO = 7, LIEGT = -78;
const rabe = (h: Flughaltung): Fluggerippe => fluggerippe({ ...h, x: h.x / GROSS, y: (h.y - LIEGT) / GROSS + LIEGT, falt: h.falt * 0.8 });

/** Violette Glut: Sie läuft die Kiele der Handschwingen entlang und glimmt an den Spitzen. */
function federglut(l: Glut, g: Fluggerippe, k: number): void {
  for (const [f, seed, hell] of [[g.fern, 71, 0.5], [g.nah, 72, 1]] as const) for (const [i, o] of federn(f, seed).entries()) {
    if (i % 2 && i < 9) continue;
    const [a, m, e] = o.p, puls = 0.75 + 0.25 * Math.sin(i * 2.1 + TAU * (g.h.arm / 180));
    l.zug([[...zwischen(a, m, 0.5), 2], [...m, 6], [...zwischen(m, e, 0.6), 9], [...e, 2]], (t, rand) => [mix3(VIOLETT, MAGENTA, t * 0.7), (o.finger ? 0.75 : 0.42) * hell * k * puls * t * (1 - rand) ** 1.2]);
    if (o.finger) l.schein(zwischen(m, e, 0.8), 46, VIOLETT, 0.3 * hell * k * puls);
  }
}

const wesen: Wesen<Fluggerippe> = {
  faktor: FAKTOR, fein: 4, feld: [-660, -1380, 640, 40], male,
  anker: (g) => [g.h.x, g.h.y],
  leuchte: (l, g, wach) => {
    federglut(l, g, wach);
    l.auge({ ort: g.kopf(AUGE.u, AUGE.v), win: g.kopfW + 0.25, l: AUGE.l, b: 9, k: wach });
  },
  merk: (g) => ({ spitze: g.kopf(154, 30), hand: g.fuesse[0], auge: g.kopf(AUGE.u, AUGE.v) }),
};
const zu = (h: (i: number) => Flughaltung) => (i: number) => rabe(h(i));
const koerper = (g: Fluggerippe): P2[] => [g.ort([-120, 0, 0]), g.ort([0, 0, 0]), g.ort([80, 10, 0]), g.kopf(0, 0), g.nah.ellbogen, g.nah.gelenk, g.fern.gelenk, g.ort([-300, 0, 0])];

const STURZWEG = strecke(rabe(beisst(BISS - 2)).kopf(0, 0), rabe(beisst(BISS)).kopf(0, 0));
/** Windspuren über und unter dem stürzenden Leib, am Schnabel ein Blitz. */
function hacken(e: Ebenen, l: Glut, g: Fluggerippe, i: number): void {
  const k = i === BISS ? 1 : i === BISS - 1 || i === BISS + 1 ? 0.5 : 0, quer: P2 = [-Math.sin(STURZWEG), Math.cos(STURZWEG)];
  if (!k) return;
  if (i <= BISS) for (const [mitte, breit] of [[-170, 40], [150, 30]]) {
    const bahn = (q: number): [P2, P2] => {
      const [x, y] = rabe(beisst(i - q)).kopf(-10, 0), d = breit * (0.15 + 0.85 * Math.sin(klemme(q / 0.9) * 1.57));
      return [[x + quer[0] * (mitte - d), y + quer[1] * (mitte - d)], [x + quer[0] * (mitte + d), y + quer[1] * (mitte + d)]];
    };
    sichel(e, l, { bahn, lang: 1.2 * (i - BISS) + 2.4, k: 0.42 * k, glut: 0.25, farbe: hex('#b9a4e8'), hinter: true, weich: true });
  }
  if (i < BISS) return;
  const s = g.kopf(154, 30);
  l.schein(s, 110, MAGENTA, 0.6 * k).schein(s, 42, WEISSGLUT, 0.9 * k);
  for (const w of [-0.9, -0.2, 0.5, 1.2]) l.zug([[s[0] + Math.cos(w) * 20, s[1] + Math.sin(w) * 20, 6], [s[0] + Math.cos(w) * 92, s[1] + Math.sin(w) * 92, 1]], (t, rand) => [mix3(WEISSGLUT, MAGENTA, t), 0.8 * k * (1 - t) * (1 - rand)]);
}

/** Im Tod stieben schwarze Federn auf und schaukeln zu Boden; t = Bilder der langen Fassung. */
function federregen(e: Ebenen, t: number): void {
  const r = zufall(73);
  for (let n = 0; n < 26; n++) {
    const [los, vx, vy, ph, k] = [1 + 8 * r(), (r() - 0.5) * 48, -10 - 30 * r(), r() * TAU, r()], s = t - los, stand = rabe(stirbt(los));
    if (s <= 0) continue;
    const y = Math.min(-8, stand.h.y + vy * Math.min(s, 3) + 7 * s * s * (0.5 + k)), liegt = y >= -8, x = stand.h.x + vx * Math.min(s, 7) + (liegt ? 0 : 26 * Math.sin(s * 0.9 + ph));
    tupfer(e, FAKTOR, [x, y], liegt ? 0.1 : ph + 0.7 * Math.sin(s * 0.9 + ph), [34 + 22 * k, 9 + 4 * k], mix3(hex('#14121e'), hex('#4c5490'), k), klemme((17.5 - t) / 2.5) * mix(0.85, 1, k), n);
  }
}
const RAFFUNG = 16 / 13;

export const schlachtenrabe: Stueck = {
  id: 'gegner/schlachtenrabe',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 22, gerippe: zu((i) => schwebt(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * TEMPO) / WEG, weg: WEG, gerippe: zu((i) => fliegt(i / 14)) }),
    angriff: bewegung(wesen, { frames: BISSBILDER, fps: 16, gerippe: zu(beisst), feld: [-700, -1480, 900, 40], danach: (e, l, g, i) => hacken(e, l, g, i) }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu(stirbt), feld: [-760, -1440, 640, 40], danach: (e, _l, _g, i) => federregen(e, i * RAFFUNG) }, { treffer: [10, -800], von: Math.min(11.2, AUFPRALL + 2), bis: 15.8, gross: 560, herz: (g) => g.ort([0, 0, 0]), koerper, seed: 66 }),
  },
};
