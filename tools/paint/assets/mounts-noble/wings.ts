// Schwingen aus einzelnen Federn. Jede Feder kennt ihre Lage gefaltet und halb geöffnet; dazwischen wird gemischt, so öffnet sich der Flügel ohne Sprung.
import { fbm, glatt, hex, klemme, kurve, mix, mix3, type Gl, type Pt, type RGB } from '../../core';
import type { Abb, P2 } from '../king/chain';
import type { Figurenblatt } from '../king/sheet';

/** Feder: Ansatz, Winkel (rad, π = nach hinten), Länge, halbe Breite. */
type Lage = [x: number, y: number, w: number, l: number, br: number];
/** Eine Reihe Federn von oben nach unten: erste und letzte Lage gefaltet und offen. */
interface Reihe { n: number; zu: [Lage, Lage]; offen: [Lage, Lage]; dunkel: number; hoch?: number }
export interface Fluegel { reihen: Reihe[]; bug: { zu: Gl[]; offen: Gl[] } }

const WEISS = hex('#fff7fb');
const CREME = hex('#f3e3e4');
const SCHATTEN = hex('#b9aec6');
const SPITZE = hex('#4b4f68');

const misch = (a: Lage, b: Lage, t: number): Lage => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t), mix(a[4], b[4], t)];

/** Eine Feder mit rundem Ende, Kiel und dunkler Spitze. */
function feder(b: Figurenblatt, m: Abb, [x, y, w, l, br]: Lage, dunkel: number, lk: number, nr: number): void {
  const c = Math.cos(w), s = Math.sin(w), biege = 0.07 * l, ort = (t: number, v: number): P2 => {
    const q = v + biege * t * t;
    return m(x + c * l * t - s * -q, y + s * l * t + c * -q);
  };
  const p: Pt[] = [[...ort(0, -br * 0.4)], [...ort(0.3, -br * 0.85)], [...ort(0.72, -br)], [...ort(0.93, -br * 0.66)], [...ort(1, 0.1 * br)], [...ort(0.95, br * 0.6)], [...ort(0.7, br * 0.95)], [...ort(0.3, br * 0.8)], [...ort(0, br * 0.4)]];
  const [ax, ay] = ort(0, 0), [ex, ey] = ort(1, 0), L = Math.hypot(ex - ax, ey - ay) || 1, grund = mix3(CREME, WEISS, 0.55 + 0.45 * Math.sin(nr * 2.4) * 0.5);
  b.form(kurve(p, true, 7), {
    f: (X, Y): RGB => {
      const t = ((X - ax) * (ex - ax) + (Y - ay) * (ey - ay)) / (L * L), v = ((X - ax) * (ey - ay) - (Y - ay) * (ex - ax)) / L;
      const q = mix3(mix3(SCHATTEN, grund, glatt(-0.12, 0.34, t)), WEISS, 0.35 * glatt(0.2, 0.7, t)), streif = (fbm(t * 9 + nr, v / 5, 2, 3) - 0.5) * 0.24;
      return mix3(q, SPITZE, klemme(dunkel * glatt(0.62, 1.02, t) + streif * 0.6));
    }, rund: br * 0.9, lk, ao: 0.18, aoR: 6, win: Math.atan2(ey - ay, ex - ax), flach: 0.8,
  });
  b.strich([[...ort(0.05, 0), 1.7], [...ort(0.5, 0), 1.4], [...ort(0.94, 0), 0.5]], mix3(WEISS, CREME, 0.6), { lk });
}

/** Flügel an der Schulter; `offen` 0..1, `lk` = Lichtanteil (abgewandt dunkler). */
export function fluegel(b: Figurenblatt, m: Abb, f: Fluegel, offen: number, lk: number): void {
  for (const [z, r] of f.reihen.entries()) for (let i = r.n - 1; i >= 0; i--) {
    const t = r.n > 1 ? i / (r.n - 1) : 0, u = t ** 0.92;
    feder(b, m, misch(misch(r.zu[0], r.zu[1], u), misch(r.offen[0], r.offen[1], u), offen), r.dunkel, lk, z * 31 + i);
  }
  const bug = f.bug.zu.map((p, i): Gl => [mix(p[0], f.bug.offen[i][0], offen), mix(p[1], f.bug.offen[i][1], offen), mix(p[2], f.bug.offen[i][2], offen)]);
  for (const [dx, k] of [[-62, 1.1], [-26, 1.1], [0, 1]]) b.glied(bug.map(([x, y, w]): Gl => [x + dx, y - dx * 0.12, w * k]), m, { f: CREME, rund: 24, lk, ao: dx < -50 ? 0.25 : 0, aoR: 10 });
  schuppen(b, m, bug, lk);
}
/** Kleine Deckfedern um das Handgelenk: Schuppen in Reihen, die hinteren liegen schon auf den Armschwingen. */
function schuppen(b: Figurenblatt, m: Abb, bug: Gl[], lk: number): void {
  const n = 10, reihen = 7, linie = bug.map(([x, y]): Pt => [x, y]), kante = kurve(linie, false, 8), breit = Math.max(...bug.map((q) => q[2]));
  for (let z = 0; z < reihen; z++) for (let i = 0; i < n; i++) {
    const q = ((i + (z % 2) * 0.5) / n) * (kante.length - 1), [x, y] = kante[Math.round(q)], tiefe = mix(2.7, -0.55, z / (reihen - 1)) * breit, g = 0.8 + 0.2 * Math.sin(i * 3.1 + z * 1.7), w = Math.PI - 0.14 - 0.3 * (i / n);
    const X = x + Math.cos(w) * tiefe, Y = y + Math.sin(w) * tiefe, c = Math.cos(w), s = Math.sin(w), l = 56 - 3.4 * z;
    b.zug([[X - c * 6, Y - s * 6, 6], [X + c * l * 0.5, Y + s * l * 0.5, 12.5 * g], [X + c * l * 0.85, Y + s * l * 0.85, 10.5 * g], [X + c * l, Y + s * l, 3.5]], m, mix3(CREME, WEISS, 0.25 + 0.75 * g), { lk, rund: 12, ao: 0.3, aoR: 5, win: w, flach: 0.7 });
  }
}

const P = Math.PI;
/** Zugewandte Schwinge: Der Bug sitzt hinter dem Bein des Königs. Gefaltet liegt sie über Flanke und Keule, offen steht sie schräg nach hinten auf und lässt Reiter, Decke und Saum des Umhangs frei. */
export const NAH: Fluegel = {
  reihen: [
    { n: 8, dunkel: 1.3, zu: [[400, 446, P - 0.2, 400, 18], [456, 588, P - 0.34, 270, 17]], offen: [[500, 372, P + 0.42, 470, 21], [560, 500, P - 0.06, 330, 19]] },
    { n: 8, dunkel: 0.35, zu: [[520, 436, P + 0.02, 250, 19], [560, 594, P - 0.24, 210, 18]], offen: [[540, 384, P + 0.36, 280, 20], [586, 506, P - 0.04, 210, 18]] },
    { n: 8, dunkel: 0.12, zu: [[590, 450, P + 0.1, 170, 18], [606, 590, P - 0.16, 150, 16]], offen: [[588, 420, P + 0.3, 180, 18], [612, 510, P, 130, 16]] },
  ],
  bug: { zu: [[596, 454, 18], [628, 498, 30], [624, 548, 32], [600, 590, 22]], offen: [[540, 382, 20], [592, 416, 28], [620, 466, 30], [624, 510, 20]] },
};
/** Abgewandte Schwinge: gefaltet schaut nur ihr Rücken hervor, offen steht sie im selben Winkel etwas höher hinter dem Umhang. */
export const FERN: Fluegel = {
  reihen: [
    { n: 10, dunkel: 1.3, zu: [[380, 440, P - 0.12, 420, 17], [430, 560, P - 0.26, 300, 16]], offen: [[480, 336, P + 0.56, 470, 22], [540, 450, P + 0.1, 350, 20]] },
    { n: 8, dunkel: 0.35, zu: [[520, 440, P + 0.0, 300, 18], [560, 570, P - 0.16, 220, 17]], offen: [[530, 350, P + 0.5, 290, 21], [580, 460, P + 0.1, 220, 19]] },
  ],
  bug: { zu: [[600, 450, 16], [620, 500, 26], [610, 550, 26]], offen: [[620, 480, 18], [580, 400, 26], [510, 344, 24]] },
};
