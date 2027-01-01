// Königsskorpion (Nil): ersetzt den Alphawolf, darum dessen Bewegungen samt „heulen“, Bildzahlen, Weg und Treffer. Haltung und Stich teilt er mit dem Skorpion, er führt aber zwei Schweife.
import { klemme, M, MASSSTAB, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, VIOLETT, WEISSGLUT } from '../foes/tones';
import { sichel } from '../foes-mine/swoosh';
import { droht, laeuft, steht, sticht, STICH, stirbt } from '../foes-worlds/scorpionMoves';
import { gerippe, type Gerippe, type Pose } from '../foes-worlds/scorpionPose';
import { male, type Koenig } from './kingScorpionBody';

/** Gröber gemalt wie der Alphawolf: Punkte je Unit. */
const DICHTE = 36;
const HOCH = 774;
/** Weg je Umlauf in Einheiten, wie ein Galoppsprung des Wolfs. */
const WEG = 1280;
const FAKTOR = ((0.62 * M) / HOCH) * (DICHTE / MASSSTAB);
const WEG_UNITS = (WEG * FAKTOR) / DICHTE;

/** Der zweite Schweif setzt weiter vorn an, steht im Stand steiler und folgt dem ersten beim Stich dicht darüber. */
function koenig(o: Pose): Koenig {
  const g = gerippe(o), steil = klemme((o.sw - 50) / 80), zwei = gerippe({ ...o, sw: o.sw - 36 * steil + 10 * (1 - steil), kr: o.kr - 4 * steil + 1 * (1 - steil) });
  return { ...g, zwei };
}
const wesen: Wesen<Koenig> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 4, feld: [-680, -960, 900, 50], male,
  anker: (g) => [g.o.x, g.o.y],
  leuchte: (l, g, wach) => {
    const k = g.o.glut * wach, w = (g.o.neig * Math.PI) / 180;
    l.auge({ ort: g.K(191, -92), win: w + 0.25, l: 17, b: 9, k: wach });
    l.auge({ ort: g.K(247, -42), win: w + 0.5, l: 11, b: 6, k: 0.8 * wach });
    for (const [q, s] of [[g, 1], [g.zwei, 0.7]] as [Gerippe, number][]) l.schein(q.stich(66, -10), 105, VIOLETT, 0.5 * k * s).schein(q.stich(66, -10), 48, MAGENTA, 0.5 * k * s).schein(q.spitze, 90, MAGENTA, 0.55 * k * s).schein(q.spitze, 30, WEISSGLUT, 0.7 * k * s);
  },
  merk: (g) => ({ spitze: g.spitze, hand: g.nah.hand, auge: g.K(191, -92) }),
};
const zu = (h: (i: number) => Pose) => (i: number) => koenig(h(i));
const koerper = (g: Gerippe): P2[] => [g.K(-200, -40), g.K(-60, -60), g.K(90, -50), g.K(210, -20), g.schweif[1], g.schweif[3], g.nah.hand, g.fern.hand];

/** Stich: Spur des Schweifs, Lichtstern im Bild des Treffers, danach Gifttropfen im Bogen. */
function stich(e: Ebenen, l: Glut, i: number): void {
  const [x, y] = gerippe(sticht(STICH)).spitze, k = i === STICH ? 1 : i === STICH + 1 ? 0.4 : 0, s = (i - STICH) / 16;
  const bahn = (q: number): [P2, P2] => {
    const h = gerippe(sticht(i - q));
    return [h.schweif[4], h.spitze];
  };
  if (i === STICH - 1 || i === STICH) sichel(e, l, { bahn, lang: 1, k: i === STICH ? 0.9 : 0.4, glut: 0.7, farbe: mix3(MAGENTA, WEISSGLUT, 0.35), hinter: true });
  if (k) {
    l.schein([x, y], 300 * k, MAGENTA, 0.6 * k).schein([x, y], 100, WEISSGLUT, 0.5 * k);
    for (const [w, L] of [[0.15, 220], [0.85, 170], [1.6, 190], [-0.6, 160], [2.5, 120], [-1.5, 110]]) l.zug([[x + Math.cos(w) * 26, y + Math.sin(w) * 26, 3], [x + Math.cos(w) * L * 0.4, y + Math.sin(w) * L * 0.4, 10 * k], [x + Math.cos(w) * L, y + Math.sin(w) * L, 1]], (t, r) => [mix3(WEISSGLUT, MAGENTA, t), 0.85 * k * (1 - 0.6 * r)]);
  }
  if (s < 0 || s > 0.36) return;
  const r = zufall(57);
  for (let j = 0; j < 16; j++) {
    const w = -1.2 + 2.3 * r(), v = 600 + 900 * r(), gr = 9 + 8 * r(), px = x + Math.cos(w) * v * s, py = y + Math.sin(w) * v * s + 4200 * s * s;
    if (py < -6) l.funke([px, py], Math.atan2(Math.sin(w) * v + 8400 * s, Math.cos(w) * v), gr, klemme(s * 3), klemme(1 - s * 2.8), j);
  }
}

export const koenigsskorpion: Stueck = {
  id: 'gegner/koenigsskorpion', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 5.5, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * 5) / WEG_UNITS, weg: WEG_UNITS, gerippe: zu((i) => laeuft(i / 14, WEG)) }),
    angriff: bewegung(wesen, { frames: 16, fps: 16, gerippe: zu(sticht), feld: [-800, -1090, 1230, 50], danach: (e, l, _g, i) => stich(e, l, i) }),
    heulen: bewegung(wesen, { frames: 16, fps: 5.6, gerippe: zu((i) => droht(i / 16)), feld: [-700, -1200, 800, 50] }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu(stirbt), feld: [-1400, -1150, 820, 50] }, { treffer: [170, -330], von: 6, bis: 14.5, gross: 860, herz: (g) => g.K(60, -40), koerper, seed: 19 }),
  },
};
