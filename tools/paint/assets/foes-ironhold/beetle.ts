// Eisenkäfer (0,45 M): vernieteter Panzer auf sechs Beinen, in seinem Leib brennt eine Esse.
import { klemme, M, MASSSTAB, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { kuppel, male } from './beetleBody';
import { auge, zangenspitze } from './beetleHead';
import { beisst, BISS, laeuft, steht, stirbt } from './beetleMoves';
import { gerippe, type Gerippe, type Pose } from './beetlePose';
import { entfache, tropfen } from './ember';

const FAKTOR = (0.45 * M) / 790;
/** Units je Umlauf beider Dreifüße; bei 5 Units je Sekunde 0,4 s. */
const WEG = 2;
const FPS = 16;

const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, fein: 4, feld: [-1050, -950, 1250, 45], male,
  anker: (g) => g.K(0, 0).map((v, i) => v + (i ? 250 : 0)) as P2,
  leuchte: (l, g, wach) => {
    entfache(l.e, klemme(g.o.glut) * (0.2 + 0.8 * wach), 6, 0.6);
    l.auge({ ort: auge(g), win: ((g.o.neig + g.o.kopf) * Math.PI) / 180 + 0.34, l: 28, b: 10, k: wach });
  },
  merk: (g) => ({ spitze: zangenspitze(g), hand: g.kopf(120, 10), auge: auge(g) }),
};
const zu = (h: (i: number) => Pose) => (i: number) => gerippe(h(i));
const koerper = (g: Gerippe): P2[] => [[0.1, 0.4], [0.3, 0.8], [0.5, 0.4], [0.7, 0.8], [0.9, 0.4]].map(([s, v]) => g.K(...kuppel(s, v))).concat([g.K(440, -120), g.kopf(60, 0)]);

/** Zuschnappen: ein heller Funkenstern genau im Bild des Bisses, danach Funken vom Stahl. */
const ZACKEN: [number, number][] = [[-0.08, 230], [0.42, 170], [-0.62, 235], [1.05, 140], [-1.2, 210], [-1.95, 150], [2.6, 120], [1.75, 110]];
function biss(e: Ebenen, l: Glut, g: Gerippe, i: number): void {
  const [x, y] = g.kopf(350, 30), k = i === BISS ? 1 : i === BISS + 1 ? 0.45 : 0, s = (i - BISS) / FPS;
  if (k) {
    l.schein([x, y], 330 * k, [1, 0.55, 0.2], 0.55 * k);
    for (const [w, L] of ZACKEN) l.zug([[x - Math.cos(w) * 12, y - Math.sin(w) * 12, 17 * k], [x + Math.cos(w) * L * 0.35, y + Math.sin(w) * L * 0.35, 8 * k], [x + Math.cos(w) * L * (1.25 - 0.25 * k), y + Math.sin(w) * L * (1.25 - 0.25 * k), 1]], (t, rand) => [mix3([1, 0.95, 0.8], [1, 0.45, 0.12], t), k * (1 - 0.45 * rand)]);
  }
  const [bx, by] = gerippe(beisst(BISS)).kopf(330, 30);
  if (s >= 0) funken(e, [bx, by], s + 0.02);
}

/** Funken: heiße Striche entlang ihrer Flugbahn, die im Fallen abkühlen. */
function funken(e: Ebenen, [x0, y0]: P2, s: number): void {
  const r = zufall(52);
  for (let i = 0; i < 18; i++) {
    const w = -0.75 + (r() - 0.5) * 2.3, v = 1100 + 1300 * r(), dick = 9 + 9 * r(), t = s / (0.16 + 0.12 * r()), x = x0 + Math.cos(w) * v * s, vy = Math.sin(w) * v + 9000 * s, y = y0 + Math.sin(w) * v * s + 4500 * s * s;
    if (t < 1 && y < -6) tropfen(e, FAKTOR, [x, y], Math.atan2(vy, Math.cos(w) * v), [dick + 34 * (1 - t), dick], 0.95 - 0.5 * t, klemme((1 - t) * 3), i);
  }
}

export const eisenkaefer: Stueck = {
  id: 'gegner/eisenkaefer',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 7, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * 5) / WEG, weg: WEG, gerippe: zu((i) => laeuft(i / 14, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, { frames: 14, fps: FPS, gerippe: zu(beisst), feld: [-1100, -1050, 1650, 45], danach: (e, l, g, i) => biss(e, l, g, i) }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu(stirbt), feld: [-1150, -1200, 1350, 45] }, { treffer: [560, -380], von: 6, bis: 14.5, gross: 820, herz: (g) => g.K(-200, -200), koerper, seed: 37 }),
  },
};
