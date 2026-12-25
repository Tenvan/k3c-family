// Stein-Ader der Höhle: ein kleiner Steinbruch. Heller Kalk liegt in behauenen Stufen im dunklen Fels, am Dreibein hängt der nächste Block.
import { fbm, hash2, klemme, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { haufen, toene, type Klotz } from '../depths/common';
import { balken, bund, seil } from '../mine/timber';
import { Bau, type Zug } from '../shared/build/sheet';
import { stueck } from '../things/common';
import { riss } from '../things/rock';
import { entlang, hacke, kerben, ruhig, schutt, type Ladung, type Ort } from '../veins/kit';
import { markierung } from '../veins/mark';

const FELS = toene('#4c5a58', '#232c2e', '#7f918a'), KALK = toene('#cbbd9c', '#84755b', '#fff1cf'), LICHT: RGB = [1, 0.9, 0.66];

/** Kante mit Abplatzern: Punkte von a nach c, leicht versetzt. */
function kante(a: Ort, c: Ort, seed: number, k: number): Zug {
  const n = Math.max(2, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 7));
  return Array.from({ length: n }, (_v, i): [number, number] => { const t = i / n, d = i ? (hash2(i, seed) - 0.5) * k * (hash2(i, seed + 1) < 0.2 ? 3 : 1) : 0; return [a[0] + (c[0] - a[0]) * t + d, a[1] + (c[1] - a[1]) * t + d]; });
}

/** Behauener Quader: Vorderseite, Oberseite, rechte Seite; (x, y) = links unten, `t` = Tiefe. */
function quader(b: Bau, x: number, y: number, w: number, h: number, t: number, seed: number): void {
  const j = (k: number) => (hash2(k, seed) - 0.5) * 5, ton = 0.84 + 0.3 * hash2(9, seed), schicht = (X: number, Y: number): RGB => {
    const n = fbm(X / 19 + seed, Y / 5.5, 3, seed), g = fbm(X / 3, Y / 3, 2, seed + 4);
    return mix3(mix3(KALK[1], KALK[0], klemme(n * 1.7 - 0.1)), KALK[2], 0.34 * g).map((c) => c * ton) as RGB;
  };
  const p: Ort[] = [[x + j(1), y], [x + w + j(2), y], [x + w + j(3), y - h + j(4)], [x + j(5), y - h + j(6)]], th = t * 0.5;
  const vorn = p.flatMap((q, i) => kante(q, p[(i + 1) % 4], seed + i * 7, 1.6)), o: Ort[] = [p[3], p[2], [p[2][0] + t, p[2][1] - th], [p[3][0] + t * 0.8, p[3][1] - th]];
  b.form([[...p[1]], [p[1][0] + t, p[1][1] - th], [p[2][0] + t, p[2][1] - th], [...p[2]]], { f: (X, Y) => schicht(X, Y).map((c) => c * 0.55) as RGB, rund: 1.6, ao: 0.6, aoR: 5, win: 1.4 }).neige(0.7, 0.05);
  b.form(o.flatMap((q, i) => kante(q, o[(i + 1) % 4], seed + 40 + i, 1.2)), { f: (X, Y) => mix3(schicht(X, Y), KALK[2], 0.5), rund: 1.4, ao: 0.4, aoR: 3, win: entlang(o, 0) }).neige(0, -0.75);
  b.form(vorn, { f: schicht, rund: 3, ao: 0.6, aoR: 6, win: entlang(p, 0.05) });
  b.jeder((i, a, X, Y) => { b.ny[i] += (fbm(X / 16, Y / 3.4, 3, seed + 7) - 0.5) * 0.9 * a; b.nx[i] += (fbm(X / 9, Y / 9, 2, seed + 8) - 0.5) * 0.5 * a; });
  kerben(b, [x + 4, y - h + 5, x + w - 8, y - 8], Math.round((w * h) / 170), seed * 3, KALK[1]);
  b.strich([[p[3][0] + 2, p[3][1] + 0.6, 0.4], [x + w * 0.5, (p[3][1] + p[2][1]) / 2 + 0.6, 1], [p[2][0] - 2, p[2][1] + 0.6, 0.4]], KALK[2], { nur: true, a: 0.8 });
}

const brocken: Ladung = (b, x, y, s, seed) => quader(b, x - s * 0.6, y + s * 0.5, s * 1.25, s * 0.8, s * 0.35, seed);

/** Lücke, aus der ein Block gebrochen ist: dunkel, mit Keillöchern am Rand. */
function luecke(b: Bau, x: number, y: number, w: number, h: number): void {
  b.form([[x, y], [x + w, y], [x + w - 1, y - h], [x + 1, y - h]], { f: [0.13, 0.14, 0.13], rund: 4, flach: -0.8, ao: 0.4, aoR: 4, lk: 0.45 });
  for (let u = x + 6; u < x + w - 3; u += 9) b.strich([[u, y - h - 1, 1.3], [u, y - h + 7, 1]], [0.2, 0.18, 0.14], { nur: true, lk: 0.4 });
}

/** Dreibein mit Seilzug und dem Block, der gerade gehoben wird. */
function dreibein(b: Bau): void {
  balken(b, [84, 2], [66, -184], 3.4, { seed: 21, rund: 0.8, lk: 0.7 });
  seil(b, [66, -172], [66, -100], 0, 1.3);
  balken(b, [22, 6], [68, -188], 4.2, { seed: 22, rund: 0.8 });
  balken(b, [116, 6], [63, -188], 4.2, { seed: 23, rund: 0.8 });
  bund(b, [66, -176], 7, 3, 24);
  quader(b, 46, -58, 38, 30, 10, 25);
  for (const x of [54, 77]) b.strich([[66, -104, 1.2], [x, -88, 1.2], [x + 0.5, -58, 1.3]], [0.42, 0.31, 0.2], { ao: 0.5, aoR: 3 });
}

type Quader = [x: number, y: number, breit: number, hoch: number, tief: number, seed: number];
/** Stufen des Bruchs, hinten oben zuerst: x, y, Breite, Höhe, Tiefe, Seed. */
const STUFEN: Quader[] = [[-72, -132, 74, 40, 10, 41], [-94, -86, 40, 50, 12, 43], [-52, -84, 66, 52, 14, 44], [18, -78, 46, 40, 14, 45], [-104, -36, 52, 52, 14, 46], [28, -34, 58, 46, 16, 48]];
const DAVOR: Quader[] = [[-108, 6, 62, 45, 18, 49], [-44, 7, 40, 28, 14, 50], [12, 8, 34, 24, 13, 51]];

function steinader(): { e: Ebenen; punkte: Record<string, [number, number]> } {
  const b = new Bau(250, 204, 14, 3);
  haufen(b, [[-34, 2, 176, 200, 24, 301], [58, 4, 128, 140, 20, 307], [-104, 5, 54, 96, 15, 311], [108, 6, 44, 62, 14, 313]] as Klotz[], FELS, { rauh: 0.9 });
  for (const q of STUFEN) quader(b, ...q);
  luecke(b, -50, -34, 76, 46);
  for (const q of DAVOR) quader(b, ...q);
  riss(b, [[-14, -132], [-19, -118], [-10, -104], [-16, -93]], 1.7);
  riss(b, [[-20, -84], [-12, -68], [-20, -56], [-16, -40]], 1.7);
  dreibein(b);
  hacke(b, -70, -62, 0.3, 1.1);
  schutt(b, -112, 112, 9, 330, FELS, brocken);
  b.licht(-40, -110, 210, 0.95, undefined, LICHT);
  return { e: b.fertig(), punkte: b.punkte };
}

const markiert = () => markierung({ mast: [-96, 6], hoch: 236, nach: -1, kreuz: [-34, -152], gross: 34, seil: [[-58, -34], [112, -34]] }, 320, 250);

export const stuecke: Stueck[] = [stueck('objekte/ader-stein', { idle: ruhig(steinader), 'idle+markiert': ruhig(markiert) })];
