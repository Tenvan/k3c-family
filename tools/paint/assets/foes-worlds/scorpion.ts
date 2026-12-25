// Skorpion (Nil, 0,45 M): ersetzt den Wolf, darum dessen Bewegungen samt „heulen“, Bildzahlen, Weg und Treffer. Er sticht mit glühendem Stachel über den Kopf hinweg zu.
import { klemme, M, MASSSTAB, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, VIOLETT, WEISSGLUT } from '../foes/tones';
import { sichel } from '../foes-mine/swoosh';
import { male } from './scorpionBody';
import { droht, laeuft, steht, sticht, STICH, stirbt } from './scorpionMoves';
import { gerippe, type Gerippe, type Pose } from './scorpionPose';

/** Stachel im Stand in Einheiten, daraus der Maßstab wie beim Wolf. */
const HOCH = 774;
/** Weg je Umlauf in Einheiten, wie ein Galoppsprung des Wolfs. */
const WEG = 1280;
const FAKTOR = (0.45 * M) / HOCH;
const WEG_UNITS = (WEG * FAKTOR) / MASSSTAB;

const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, fein: 4, feld: [-660, -900, 760, 50], male,
  anker: (g) => [g.o.x, g.o.y],
  leuchte: (l, g, wach) => {
    const k = g.o.glut * wach, w = (g.o.neig * Math.PI) / 180;
    l.auge({ ort: g.K(186, -112), win: w - 0.2, l: 15, b: 8, k: wach });
    l.auge({ ort: g.K(245, -46), win: w + 0.5, l: 11, b: 6, k: 0.8 * wach });
    // Gift glüht in der Blase und an der Spitze
    l.schein(g.stich(66, -10), 105, VIOLETT, 0.5 * k).schein(g.stich(66, -10), 48, MAGENTA, 0.45 * k).schein(g.spitze, 90, MAGENTA, 0.55 * k).schein(g.spitze, 30, WEISSGLUT, 0.7 * k);
  },
  merk: (g) => ({ spitze: g.spitze, hand: g.nah.hand, auge: g.K(186, -112) }),
};
const zu = (h: (i: number) => Pose) => (i: number) => gerippe(h(i));
const koerper = (g: Gerippe): P2[] => [g.K(-200, -40), g.K(-60, -60), g.K(90, -50), g.K(210, -20), g.schweif[1], g.nah.hand, g.fern.hand];

/** Stich: Spur des Schweifs, Lichtstern im Bild des Treffers, danach Gifttropfen im Bogen. */
function stich(e: Ebenen, l: Glut, i: number): void {
  const g = gerippe(sticht(STICH)), [x, y] = g.spitze, k = i === STICH ? 1 : i === STICH + 1 ? 0.4 : 0, s = (i - STICH) / 16;
  const bahn = (q: number): [P2, P2] => {
    const h = gerippe(sticht(i - q));
    return [h.schweif[4], h.spitze];
  };
  if (i === STICH - 1 || i === STICH) sichel(e, l, { bahn, lang: 1, k: i === STICH ? 0.9 : 0.4, glut: 0.7, farbe: mix3(MAGENTA, WEISSGLUT, 0.35), hinter: true });
  if (k) {
    l.schein([x, y], 260 * k, MAGENTA, 0.55 * k).schein([x, y], 90, WEISSGLUT, 0.5 * k);
    for (const [w, L] of [[0.15, 200], [0.85, 150], [1.6, 170], [-0.6, 140], [2.5, 110], [-1.5, 90]]) l.zug([[x + Math.cos(w) * 26, y + Math.sin(w) * 26, 3], [x + Math.cos(w) * L * 0.4, y + Math.sin(w) * L * 0.4, 9 * k], [x + Math.cos(w) * L, y + Math.sin(w) * L, 1]], (t, rand) => [mix3(WEISSGLUT, MAGENTA, t), 0.85 * k * (1 - 0.6 * rand)]);
  }
  if (s < 0 || s > 0.36) return;
  const r = zufall(52);
  for (let j = 0; j < 12; j++) {
    const w = -1.2 + 2.3 * r(), v = 600 + 900 * r(), gr = 8 + 7 * r(), px = x + Math.cos(w) * v * s, py = y + Math.sin(w) * v * s + 4200 * s * s;
    if (py < -6) l.funke([px, py], Math.atan2(Math.sin(w) * v + 8400 * s, Math.cos(w) * v), gr, klemme(s * 3), klemme(1 - s * 2.8), j);
  }
}

export const skorpion: Stueck = {
  id: 'gegner/skorpion',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 5.5, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * 5) / WEG_UNITS, weg: WEG_UNITS, gerippe: zu((i) => laeuft(i / 14, WEG)) }),
    angriff: bewegung(wesen, { frames: 16, fps: 16, gerippe: zu(sticht), feld: [-760, -1010, 1190, 50], danach: (e, l, _g, i) => stich(e, l, i) }),
    heulen: bewegung(wesen, { frames: 16, fps: 5.6, gerippe: zu((i) => droht(i / 16)), feld: [-660, -1120, 760, 50] }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu(stirbt), feld: [-1360, -1090, 780, 50] }, { treffer: [170, -330], von: 6, bis: 14.5, gross: 820, herz: (g) => g.K(60, -40), koerper, seed: 19 }),
  },
};
