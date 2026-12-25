// Andenken einer abgeschlossenen Insel: Kristallsplitter, Samuraimaske, Skarabäus und Kriegshorn, jedes auf einem Sockel mit Goldband.
// 64 Einheiten sind eine Unit, der Fußpunkt liegt in der Mitte der Standfläche. Das Licht (von links oben) steckt in der Farbe.
import { backe, Bild, Blatt, fbm, glied, hex, klemme, kurve, mix3, reihe, weich, type Ebenen, type Gl, type Pt, type RGB } from '../../core';
import type { P2 } from './stage';

const EINHEIT = 64, DICHTE = 3;
export const TROPHAE_MASSSTAB = EINHEIT * DICHTE;
const R = (s: string) => s.split(' ').map(hex);
const GOLD = R('#5c300e #a8691c #e8ae3e #ffe08a #fff6cc'), STEIN = R('#14121c #2a2736 #464458 #6c6a80'), LACK = R('#3a0810 #8a1418 #d0302a #ff7a58'), LAPIS = R('#081c4c #10409a #2a78d8 #80c8f8'), KNOCHEN = R('#5a3a22 #a87c4a #e4c890 #fff4d4');
const EIS = R('#0c4c80 #1c8cc8 #5cd0f4 #c4f6ff #ffffff'), NACHT = R('#0c0e18 #1e2436 #3c4660 #8894b0');

const lauf = (f: RGB[], oben: number, unten: number) => (_x: number, y: number): RGB => reihe(f, 0.92 - 0.75 * klemme((y - oben) / (unten - oben)));
const relief = { rund: 2.4, ao: 0.7, aoR: 2.4, glanz: 1 };
/** Spiegelt einen Umriss an der Mittelachse. */
const spiegel = (p: Pt[]): Pt[] => p.map(([x, y, e]) => [-x, y, e] as Pt);
const oval = (x: number, y: number, rx: number, ry: number, n = 32): P2[] => Array.from({ length: n }, (_v, i) => [x + Math.cos((i / n) * 6.2832) * rx, y + Math.sin((i / n) * 6.2832) * ry]);

/** Sockel: zwei Stufen aus dunklem Stein, dazwischen ein Goldband mit Edelstein. */
function sockel(b: Blatt, edel: RGB[]): void {
  const stein = (x: number, y: number) => reihe(STEIN, 0.5 + (fbm(x / 5 + 9, y / 2.4, 3, 4) - 0.5) * 0.9 - klemme(y + 9, 0, 9) * 0.02);
  b.form([[-24, 0], [-24, -5], [-22.6, -6.4], [22.6, -6.4], [24, -5], [24, 0]], { f: stein, rund: 2, ao: 0, glanz: 0.5, win: 0 });
  b.form([[-18.4, -5.6], [-17.6, -13], [17.6, -13], [18.4, -5.6]], { f: stein, rund: 2.6, ao: 0.6, aoR: 2, glanz: 0.6, win: 0 });
  b.form([[-20, -12], [-20, -15.4], [20, -15.4], [20, -12]], { f: lauf(GOLD, -15.4, -11.6), rund: 1.3, ao: 0.6, aoR: 2, glanz: 1, win: 0 });
  b.form([[-23.6, -5.4], [-23.6, -7.4], [23.6, -7.4], [23.6, -5.4]], { f: lauf(GOLD, -7.6, -5), rund: 0.9, ao: 0.4, aoR: 1.4, glanz: 1, win: 0 });
  b.form(oval(0, -9.6, 4.2, 3.1), { f: lauf(GOLD, -13, -6), rund: 1.2, ao: 0.6, aoR: 1.4, glanz: 1 });
  b.form(oval(0, -9.6, 2.7, 1.9), { f: (x, y) => reihe(edel, klemme(0.6 - x * 0.12 - (y + 9.6) * 0.2)), rund: 1.4, ao: 0.4, aoR: 0.8, glanz: 1 });
}

/** Eine Kristallfläche. */
function facette(b: Blatt, p: P2[], ton: number): void {
  b.form(p, { f: (x, y) => reihe(EIS, klemme(ton + (fbm(x / 3 + 5, y / 11, 3, 3) - 0.5) * 0.5)), rund: 0.8, ao: 0, glanz: 0.9, flach: 0.5, win: 1.57 });
}

/** Prisma mit Spitze: Fuß (x, y), Höhe, halbe Breite, Neigung. */
function splitter(b: Blatt, x: number, y: number, h: number, w: number, n: number): void {
  const p = (u: number, v: number): P2 => [x + u * w * Math.cos(n) + v * h * Math.sin(n), y + u * w * Math.sin(n) - v * h * Math.cos(n)];
  facette(b, [p(-0.72, 0), p(-1, 0.55), p(-0.2, 0.62), p(-0.16, 0)], 0.66);
  facette(b, [p(-0.16, 0), p(-0.2, 0.62), p(0.52, 0.58), p(0.42, 0)], 0.42);
  facette(b, [p(0.42, 0), p(0.52, 0.58), p(1, 0.5), p(0.72, 0)], 0.2);
  facette(b, [p(-1, 0.55), p(0.06, 1), p(-0.2, 0.62)], 0.92);
  facette(b, [p(-0.2, 0.62), p(0.06, 1), p(0.52, 0.58)], 0.66);
  facette(b, [p(0.52, 0.58), p(0.06, 1), p(1, 0.5)], 0.36);
  for (const [q, r] of [[p(-0.2, 0.62), p(-0.16, 0.04)], [p(-0.2, 0.62), p(0.06, 1)], [p(-1, 0.55), p(-0.2, 0.62)], [p(-0.2, 0.62), p(0.52, 0.58)], [p(0.52, 0.58), p(0.06, 1)]]) b.strich([[...q, 0.32], [...r, 0.18]] as Gl[], [1, 1, 1], { a: 0.8, glanz: 1 });
}

function kristall(b: Blatt): void {
  sockel(b, EIS);
  splitter(b, -9, -15, 25, 5, -0.42);
  splitter(b, 9.6, -15, 22, 4.8, 0.46);
  splitter(b, 0, -14, 49, 9.4, 0.03);
  splitter(b, -4.6, -14, 15, 3.2, -0.2);
  splitter(b, 6, -14, 12, 2.8, 0.22);
  // Goldene Klauen halten den Splitter
  for (const p of [[[-13, -14, 2.4], [-13.4, -21, 1.9], [-8, -25.5, 0.7]], [[13, -14, 2.4], [13.4, -21, 1.9], [8, -25, 0.7]], [[0, -13.6, 2.6], [0.4, -19, 1.9], [-0.4, -24, 0.7]]] as Gl[][]) b.form(glied(p), { f: lauf(GOLD, -27, -13), ...relief, rund: 1.4 });
}

function maske(b: Blatt): void {
  sockel(b, LACK);
  b.form([[-3, -13], [-3, -24], [3, -24], [3, -13]], { f: lauf(GOLD, -24, -12), ...relief });
  // Nackenschutz hinter dem Gesicht
  for (const [i, y] of [[0, -23], [1, -28], [2, -33]]) for (const s of [-1, 1]) { const p: Pt[] = [[8, y - 6], [21 - i * 1.6, y - 3], [24 - i * 2, y + 3.4, 1], [15, y + 1], [8, y]]; b.form(kurve(s > 0 ? p : spiegel(p)), { f: (_x, Y) => reihe(NACHT, 0.7 - (Y - y + 6) * 0.06), rund: 1.6, ao: 0.6, aoR: 2, glanz: 0.8 }); b.strich([[s * 23 * (1 - i * 0.07), y + 2.6, 0.5], [s * 9, y, 0.4]], GOLD[2], { glanz: 1 }); }
  const helm: Pt[] = [[-17, -36, 1], [-17, -44], [-12, -53], [0, -57], [12, -53], [17, -44], [17, -36, 1], [0, -40]];
  const gesicht: Pt[] = [[-13.4, -40, 1], [-14, -31], [-10.4, -23], [-5, -18.4], [0, -17.4], [5, -18.4], [10.4, -23], [14, -31], [13.4, -40, 1]];
  b.form(kurve(gesicht), { f: (x, y) => reihe(LACK, 0.62 - (y + 38) * 0.018 + (fbm(x / 4, y / 5, 3, 5) - 0.5) * 0.3), rund: 6, ao: 0.6, aoR: 3, glanz: 1 });
  gesichtszuege(b);
  b.form(kurve(helm), { f: (x, y) => reihe(NACHT, 0.5 - (y + 52) * 0.012 + (Math.abs(((x / (0.4 + (y + 58) * 0.036)) / 5.4) % 1) < 0.14 ? 0.24 : 0)), rund: 6, ao: 0.8, aoR: 3, glanz: 1 });
  b.form(kurve([[-19, -34.6, 1], [-17, -39.6], [0, -43.6], [17, -39.6], [19, -34.6, 1], [0, -38.6]]), { f: lauf(LACK, -44, -34), ...relief });
  b.strich([[-18.6, -35, 0.6], [0, -39, 0.8], [18.6, -35, 0.6]], GOLD[2], { glanz: 1 });
  // Goldene Mondsichel als Helmzier
  const horn: Pt[] = [[-2.4, -43, 1], [-10, -46.4], [-17.6, -54], [-19.6, -65.4, 1], [-13, -56.6], [-6, -51.4], [0, -50.4], [6, -51.4], [13, -56.6], [19.6, -65.4, 1], [17.6, -54], [10, -46.4], [2.4, -43, 1]];
  b.form(kurve(horn), { f: lauf(GOLD, -66, -42), ...relief, rund: 2 });
  b.form(oval(0, -46, 4, 4), { f: lauf(GOLD, -51, -41), ...relief });
  b.form(oval(0, -46, 2.2, 2.2), { f: LACK[2], rund: 1.4, ao: 0.5, aoR: 1, glanz: 1 });
}

/** Zornige Brauen, Augenhöhlen, Nase, Bart und Reißzähne. */
function gesichtszuege(b: Blatt): void {
  for (const s of [-1, 1]) {
    const m = (p: Pt[]) => kurve(s > 0 ? p : spiegel(p));
    b.form(m([[2.6, -31.6], [9.6, -35, 1], [10.4, -31.6], [6, -29.6]]), { f: hex('#0a0408'), rund: 1.4, flach: -1, ao: 0 });
    b.form(oval(s * 6.4, -31.8, 1.5, 1.1), { f: GOLD[3], rund: 0.8, ao: 0, glanz: 1 });
    b.form(m([[1.4, -32.4, 1], [5.6, -36], [12, -38.4, 1], [11.4, -35.4], [6, -33.4]]), { f: lauf(GOLD, -39, -32), ...relief, rund: 1.2 });
    b.form(m([[0.8, -26.6], [6, -28.4], [11.6, -25.4], [13, -21, 1], [8.6, -23.4], [3, -23.6]]), { f: lauf(KNOCHEN, -29, -20), rund: 1.6, ao: 0.6, aoR: 1.6, glanz: 0.3, win: s * 0.4 });
    b.wulst(kurve(s > 0 ? [[9, -31], [13, -29], [10, -25], [7, -27]] : spiegel([[9, -31], [13, -29], [10, -25], [7, -27]])), 0.8, 2, 0.1);
  }
  b.form(kurve([[-1.4, -33], [1.4, -33], [3.4, -27.4], [0, -26], [-3.4, -27.4]]), { f: LACK[2], rund: 1.8, ao: 0.6, aoR: 1.6, glanz: 1 });
  b.form(kurve([[-6.4, -23.6, 1], [0, -22.6], [6.4, -23.6, 1], [4.6, -20], [0, -19.2], [-4.6, -20]]), { f: hex('#12050a'), rund: 1.2, flach: -1, ao: 0 });
  for (const x of [-4.8, -1.7, 1.7, 4.8]) b.form([[x - 1.2, -23.2], [x + 1.2, -23.2], [x, Math.abs(x) > 3 ? -19.4 : -21.2]], { f: KNOCHEN[3], rund: 0.6, ao: 0, glanz: 0.6 });
}

function skarabaeus(b: Blatt): void {
  sockel(b, LAPIS);
  b.form([[-2.6, -13], [-2.2, -23], [2.2, -23], [2.6, -13]], { f: lauf(GOLD, -23, -12), ...relief });
  // Schwingen aus drei Federreihen, abwechselnd Gold, Lapis und Türkis
  const farben = [LAPIS, GOLD, R('#0c4c54 #1a9a90 #6ce8cc #d8fff0')];
  for (const s of [-1, 1]) for (let reihe0 = 0; reihe0 < 3; reihe0++) for (let i = 8 - reihe0; i >= 0; i--) {
    const w = -0.24 - (i / 8) * 1.18, l = [29, 21, 13][reihe0] * (0.86 + 0.18 * Math.sin((i / 8) * 3)), x = s * 5, y = -30, e: P2 = [x + s * Math.cos(w) * l, y + Math.sin(w) * l];
    b.form(glied([[x, y, 0.9], [x + s * Math.cos(w + 0.06) * l * 0.6, y + Math.sin(w + 0.06) * l * 0.6, 1.9], [...e, 1.5]]), { f: (X, Y) => reihe(farben[(reihe0 + i) % 3], 0.8 - (0.5 * Math.hypot(X - x, Y - y)) / l + (i % 2) * 0.1), rund: 1.2, ao: 0.5, aoR: 1.2, glanz: 0.9, win: s * w });
  }
  for (const s of [-1, 1]) b.form(glied([[s * 5, -33, 2.4], [s * 14, -45, 2.2], [s * 22, -56, 1]]), { f: lauf(GOLD, -58, -30), ...relief, rund: 1.4 });
  for (const s of [-1, 1]) for (const p of [[[7, -27, 1.2], [13, -26, 1], [15, -20, 0.8]], [[6, -23, 1.2], [10, -19.6, 1], [9.4, -15.4, 0.8]], [[6, -36, 1.2], [9.6, -41, 1.1], [7.6, -47.4, 0.8]]]) b.form(glied(p.map(([x, y, w]): Gl => [s * x, y, w])), { f: lauf(GOLD, -47, -15), ...relief, rund: 1 });
  // Leib: Flügeldecken, Halsschild, Kopf
  b.form(oval(0, -26, 9, 11), { f: (x, y) => reihe(LAPIS, 0.66 - x * 0.03 - (y + 32) * 0.02 + (fbm(x / 3, y / 5, 3, 4) - 0.5) * 0.3), rund: 6, ao: 0.8, aoR: 3, glanz: 1 });
  for (const s of [-1, 1]) for (const d of [3.4, 6.2]) b.strich([[s * d * 0.6, -33.4, 0.3], [s * d * 1.05, -26, 0.4], [s * d * 0.6, -17.6, 0.25]], LAPIS[0], { a: 0.7 });
  b.strich([[0, -34, 0.7], [0, -15.6, 0.5]], GOLD[2], { glanz: 1 });
  b.form(kurve([[-8.4, -32], [-6.6, -38], [0, -39.6], [6.6, -38], [8.4, -32], [0, -33.4]]), { f: lauf(LAPIS, -40, -30), rund: 3, ao: 0.7, aoR: 2, glanz: 1 });
  b.strich([[-8.4, -32, 0.8], [0, -33.6, 0.9], [8.4, -32, 0.8]], GOLD[2], { glanz: 1 });
  b.form(kurve([[-4.4, -38.6], [-4, -43], [-1.6, -42, 1], [0, -44], [1.6, -42, 1], [4, -43], [4.4, -38.6]]), { f: lauf(GOLD, -45, -37), ...relief, rund: 1.6 });
  // Sonnenscheibe zwischen den Vorderbeinen
  b.form(oval(0, -54, 9, 9), { f: lauf(GOLD, -64, -44), ...relief, rund: 2 });
  b.form(oval(0, -54, 6.8, 6.8), { f: (x, y) => mix3(hex('#ff8a3c'), hex('#b01c18'), klemme((x + y + 58) / 12)), rund: 5, ao: 0.4, aoR: 1.2, glanz: 1 });
}

function horn(b: Blatt): void {
  sockel(b, R('#0c3a1c #1c8040 #58d078 #d0ffd0'));
  // Gabel, auf der das Horn liegt
  for (const s of [-1, 1]) b.form(glied([[s * 2, -13, 2.2], [s * 8, -21, 1.9], [s * 10.6, -30, 1.7], [s * 13, -34, 1]]), { f: lauf(GOLD, -35, -12), ...relief, rund: 1.4 });
  const mitte: Gl[] = [[-24, -57, 1.6], [-22, -47, 2.8], [-15, -37.6, 4.6], [-3, -33.4, 6.4], [9, -37, 8.2], [17.6, -45.6, 10.4]];
  // Riemen hinter dem Horn
  b.form(glied([[-15, -37, 1.1], [-10, -23, 1.2], [2, -19, 1.2], [12, -26, 1.2], [14, -39, 1.1]]), { f: (x, y) => reihe(LACK, 0.5 + (fbm(x, y, 2, 3) - 0.5) * 0.4), rund: 1, ao: 0.4, aoR: 1.4, glanz: 0.4 });
  b.form(glied(mitte), { f: (x, y) => { const t = klemme((x + 24) / 44); return reihe(KNOCHEN, 0.24 + 0.5 * glattes(t) + (fbm(x / 9 + 3, y / 2.2 + x / 6, 4, 6) - 0.5) * 0.55); }, rund: 5, ao: 0.7, aoR: 3, glanz: 0.8, win: (x) => (x < -14 ? 1 : 0.1 - x * 0.03) });
  // Schalltrichter: Rand und dunkle Öffnung
  const schraeg = (rx: number, ry: number, w: number): P2[] => oval(0, 0, rx, ry).map(([u, v]) => [22.4 + u * Math.cos(w) - v * Math.sin(w), -51.6 + u * Math.sin(w) + v * Math.cos(w)]);
  b.form(schraeg(12.4, 6.4, 0.78), { f: lauf(GOLD, -62, -42), ...relief, rund: 2 });
  b.form(schraeg(9.8, 4.5, 0.78), { f: (x, y) => mix3(hex('#0c0608'), hex('#6a4424'), klemme((x - y - 70) / 14)), rund: 2, flach: -1, ao: 0.5, aoR: 1 });
  band(b, [-14.6, -37.4], 0.78, 5.6, 2.1);
  band(b, [-2, -33.3], 0.05, 7.2, 2.6);
  band(b, [10.2, -37.8], -0.6, 9.2, 2.8);
  b.form(glied([[-23.8, -53, 2.5], [-24.4, -59, 2.1], [-24, -62.4, 3]]), { f: lauf(GOLD, -64, -52), ...relief, rund: 1.6 });
  for (const [x, y] of [[-2, -33.3], [10.2, -37.8]]) { b.form(oval(x, y, 2, 2), { f: hex('#1c8040'), rund: 1.4, ao: 0.6, aoR: 1, glanz: 1 }); }
}
const glattes = (t: number) => t * t * (3 - 2 * t);

/** Goldreif quer über das Horn, Richtung `w` der Mittellinie. */
function band(b: Blatt, [x, y]: P2, w: number, h: number, dick: number): void {
  const c = Math.cos(w), s = Math.sin(w), p = (u: number, v: number): Pt => [x + u * c - v * s, y + u * s + v * c];
  b.form(kurve([p(-dick, -h), p(dick, -h), p(dick * 1.5, 0), p(dick, h), p(-dick, h), p(-dick * 0.4, 0)]), { f: (X, Y) => reihe(GOLD, klemme(0.62 - ((X - x) * -s + (Y - y) * c) / h / 2.4)), rund: 1.6, ao: 0.6, aoR: 1.8, glanz: 1, win: w + 1.57 });
  for (const u of [-1, 1]) b.strich([[...p(u * dick * 0.75 + 0.6, -h * 0.94).slice(0, 2), 0.3], [...p(u * dick * 0.75 + 0.9, 0).slice(0, 2), 0.35], [...p(u * dick * 0.75 + 0.6, h * 0.94).slice(0, 2), 0.3]] as Gl[], GOLD[0], { a: 0.7 });
}

const einheit = (v: number[]) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
const LICHT = einheit([-0.55, -0.72, 0.62]), HALB = einheit([LICHT[0], LICHT[1], LICHT[2] + 1]), WIDER = einheit([0.7, 0.5, 0.3]);

/** Rechnet das Licht aus den Normalen in die Farbe: Hauptlicht links oben, Glanz, kühler Widerschein rechts. */
function belichte(b: Blatt): void {
  const punkt = (n: number[], l: number[]) => Math.max(0, n[0] * l[0] + n[1] * l[1] + n[2] * l[2]);
  for (let i = 0; i < b.a.length; i++) {
    const a = b.a[i];
    if (a <= 0) continue;
    const nx = b.nx[i] / a, ny = b.ny[i] / a, n = [nx, ny, Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny))], lk = b.lk[i];
    const licht = 0.36 + 1.1 * punkt(n, LICHT) * lk, wider = 0.34 * punkt(n, WIDER) ** 2, h = punkt(n, HALB), glanz = ((0.95 * h ** 28 + 0.16 * h ** 6) * b.gl[i] * lk) / a;
    [1, 0.98, 0.95].forEach((t, c) => { b.alb[i * 3 + c] = Math.min(a, b.alb[i * 3 + c] * (licht * t + wider * [0.6, 0.85, 1.3][c]) + [1, 0.95, 0.82][c] * glanz * a); });
  }
}

/** Dunkler weicher Saum: hebt das Stück von Karte und Pergament ab. */
function saum(q: Bild): Bild {
  const s = weich(q, 3), o = new Bild(q.w, q.h);
  for (let i = 0; i < q.d.length; i += 4) {
    const a = q.d[i + 3], d = Math.min(1, s.d[i + 3] * 1.5) * 0.55 * (1 - a);
    for (let c = 0; c < 3; c++) o.d[i + c] = q.d[i + c] + [0.035, 0.03, 0.06][c] * d;
    o.d[i + 3] = a + d;
  }
  return o;
}

const FORMEN = { standard: kristall, sengoku: maske, nil: skarabaeus, britannien: horn };
export type Welt = keyof typeof FORMEN;
export const TROPHAEE_WELTEN = Object.keys(FORMEN) as Welt[];

/** Malt die Trophäe einer Welt. */
export function trophaee(welt: Welt): Ebenen {
  const b = new Blatt(80, 78, 9, -40, -72);
  FORMEN[welt](b);
  belichte(b);
  const e = backe(b, DICHTE, [0, 0]);
  return { farbe: saum(e.farbe), fx: e.fx, fy: e.fy };
}
