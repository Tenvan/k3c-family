// Gemauertes Tonnengewölbe mit Eisenrippen in Verkürzung: Rahmen (Bogen mit Pfeilern), dazwischen Joche mit Seitenwand, vorn das Bogenfeld.
import { fbm, glied, klemme, kurve, mix, mix3, rausch, zufall, type Gl, type Pt } from '../../core';
import { getoent, STOFF } from './common';
import { niete, pfeiler } from './iron';
import { fleckig } from './masonry';
import type { Blech, P2 } from './sheet';

const { stein: ST, steinD: SD, eisen: EI, eisenD: ED, rost: RO, bronze: BR } = STOFF;

/** Bogen quer zur Halle: Mitte, halbe Weite, Kämpferhöhe, Stich, Pfeilerbreite, Fußhöhe. */
export interface Rahmen { cx: number; w: number; ys: number; hh: number; p: number; boden: number }
/** Ein Joch: hinterer und vorderer Rahmen, Längsrippen als Winkel, Nummer des ausgebrochenen Felds und der gerissenen Rippe. */
export interface Joch { H: Rahmen; V: Rahmen; seed: number; rippen: readonly number[]; loch?: number; gerissen?: number }

/** Höhe des Fluchtpunkts: Dorthin schrumpft jede Halle. */
const FLUCHT = 480;
/** Hinterer Rahmen zu einem vorderen, um `f` zum Fluchtpunkt verkleinert und um `dx` verschoben. */
export const hinten = (V: Rahmen, f: number, dx: number): Rahmen => {
  const y = (v: number) => FLUCHT + (v - FLUCHT) * f;
  return { cx: V.cx + dx, w: V.w * f, ys: y(V.ys), hh: V.hh * f * 1.08, p: V.p * f, boden: y(V.boden) + 6 };
};

/** Punkt auf dem Bogen; a = 0 links, PI rechts; d = Abstand nach außen. */
const amBogen = (R: Rahmen, a: number, d = 0): P2 => {
  const c = Math.cos(a), s = Math.sin(a), spitz = 1 + 0.09 * (1 - Math.abs(c)) ** 2;
  return [R.cx - (R.w + d) * c, R.ys - (R.hh * spitz + d) * Math.max(0, s) ** 0.94];
};
const lauf = (R: Rahmen, a: number, b: number, d = 0, n = 8): P2[] => Array.from({ length: n + 1 }, (_v, i) => amBogen(R, mix(a, b, i / n), d));
const zwischen = (A: P2, B: P2, t: number): P2 => [mix(A[0], B[0], t), mix(A[1], B[1], t)];

/** Lage zwischen hinterem (0) und vorderem Rahmen (1). */
export function tiefe({ H, V }: Joch, x: number, y: number): number {
  const e = (R: Rahmen) => (y < R.ys ? Math.hypot((x - R.cx) / R.w, (y - R.ys) / R.hh) : Math.abs(x - R.cx) / R.w), a = e(H) - 1, b = 1 - e(V);
  return a <= 0 ? 0 : b <= 0 ? 1 : a / (a + b);
}

/** Quernähte eines Felds: vorn weiter auseinander als hinten. */
function naehte(b: Blech, q: Joch, i: number, [a, c]: P2, r: () => number): void {
  const s = q.H.w / 500;
  for (let u = 0.06 + r() * 0.12; u < 0.97; u += (0.07 + 0.16 * r()) * (0.6 + u)) {
    const p = Array.from({ length: 7 }, (_v, k): Gl => {
      const t = mix(a, c, k / 6), v = zwischen(amBogen(q.H, t), amBogen(q.V, t), u + (rausch(k * 0.8, i, q.seed) - 0.5) * 0.02);
      return [v[0], v[1], (0.5 + 1.1 * u) * s];
    });
    b.form(glied(p, 3), { f: [0.09, 0.09, 0.11], rund: 1.5, ao: 0, a: 0.55, nur: true, lk: 0.4 });
  }
}

/** Ausgebrochenes Feld: dunkler Fels dahinter, zackiger Rand. */
function ausbruch(b: Blech, { H, V, seed }: Joch, [a, c]: P2): void {
  const r = zufall(seed + 5), m = mix(a, c, 0.5), p = Array.from({ length: 16 }, (_v, i): Pt => {
    const w = (i / 16) * 6.283, R = 0.62 + r() * 0.34, t = m + Math.cos(w) * (c - a) * 0.46 * R, q = zwischen(amBogen(H, t), amBogen(V, t), 0.5 + Math.sin(w) * 0.3 * R);
    return [q[0], q[1], r() < 0.6 ? 1 : 0];
  });
  b.form(kurve(p, true, 4), { f: fleckig([0.12, 0.12, 0.14], [0.05, 0.05, 0.07], 0.8, seed, 12, 12), rund: 5, ao: 0.5, aoR: 6, lk: 0.35, win: 0.6 });
}

function laengsrippe(b: Blech, { H, V }: Joch, t: number, seed: number, gerissen: boolean): void {
  const s = H.w / 500, A = amBogen(H, t), B = amBogen(V, t, 3), ende = gerissen ? 0.42 : 1, P = (u: number) => zwischen(A, B, u), bieg = (u: number) => (rausch(u * 3, seed, 4) - 0.5) * 3;
  const p = Array.from({ length: 7 }, (_v, i): Gl => {
    const u = (i / 6) * ende, q = P(u);
    return [q[0], q[1] + bieg(u), (2.4 + 4.6 * u) * s];
  });
  if (gerissen && Math.abs(B[0] - A[0]) > Math.abs(B[1] - A[1])) {
    const q = P(ende), d = B[0] - A[0];
    p.push([q[0] + d * 0.1, q[1] + 16 * s, 4 * s], [q[0] + d * 0.12, q[1] + 44 * s, 2.6 * s]);
  }
  b.form(glied(p, 5), { f: fleckig(EI, RO, 0.8, seed, 14, 14), rund: 4 * s, ao: 0.6, aoR: 8 * s, glanz: 0.6, win: Math.atan2(B[1] - A[1], B[0] - A[0]) }).neige(Math.cos(t) * 0.5, 0.55, 0.45);
  for (let u = 0.1; u < ende; u += 0.13 + 0.05 * u) {
    const q = P(u);
    niete(b, q[0], q[1] + bieg(u), (1.3 + 1.6 * u) * s);
  }
}

/** Seitenwand der Halle in Verkürzung, unten ein Bogen zum Nebengang. */
function seitenwand(b: Blech, { H, V }: Joch, k: 1 | -1, seed: number): void {
  const xh = H.cx + k * (H.w + H.p), xv = V.cx + k * (V.w + 6), n = 30, oben: P2[] = [], unten: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = mix(xh, xv, u), g = mix(H.w, V.w, u), t = klemme((u - 0.05) / 0.9) ** 0.8, st = (1 - Math.abs(2 * t - 1) ** 2.3) ** 0.55, y = mix(H.ys, V.ys, u);
    oben.push([x, y - g * 0.12]);
    unten.push([x, Math.min(mix(H.boden, V.boden, u) - 3, y + g * (0.12 + 0.42 * (1 - st)) + (rausch(i * 0.9, seed, 3) - 0.5) * 3)]);
  }
  const f = fleckig([0.29, 0.32, 0.38], mix3(ED, RO, 0.15), 0.8, seed, 26, 18), saum = unten.map(([x, y], i): Gl => [x, y, 5.4 - (3.4 * (n - i)) / n]);
  b.form([...oben, ...[...unten].reverse()], { f, rund: 7, ao: 0.3, aoR: 10, win: Math.atan2(V.ys - H.ys, xv - xh) }).neige(-k * 0.55, 0.4, 0.6);
  b.form(glied(saum, 3), { f: mix3(ST, BR, 0.25), rund: 4, ao: 0.4, aoR: 6, glanz: 0.2, win: 0.4 * k }).neige(-k * 0.3, 0.75, 0.6);
}

/** Gewölbefläche zwischen zwei Rahmen: ungleiche Felder, Quernähte, Längsrippen, dazu die Seitenwände. */
export function joch(b: Blech, q: Joch): void {
  const { H, V, seed } = q, r = zufall(seed), felder = [0, ...q.rippen, Math.PI], flucht = (x: number, y: number) => Math.atan2(y - FLUCHT, x - H.cx) + (fbm(x / 40, y / 40, 2, seed) - 0.5) * 0.3;
  // Die Seitenwände reichen hinter das Gewölbe, damit am Kämpfer keine Lücke bleibt
  seitenwand(b, q, -1, seed + 40);
  seitenwand(b, q, 1, seed + 43);
  for (let i = 0; i + 1 < felder.length; i++) {
    const a = felder[i], c = felder[i + 1], m = (a + c) / 2, ton = 0.72 + r() * 0.5;
    const f = fleckig(mix3([0.27, 0.31, 0.37], ST, r() * 0.35), mix3([0.2, 0.24, 0.3], RO, r() * 0.2), 0.75, seed + i, 34, 24);
    b.form([...lauf(H, a, c), ...lauf(V, c, a, 4)], { f: getoent(f, ton), rund: (10 * H.w) / 500, ao: 0, win: flucht }).neige(Math.cos(m) * 0.72, Math.sin(m) * 0.72, 0.85);
    naehte(b, q, i, [a, c], r);
    if (q.loch === i) ausbruch(b, q, [a, c]);
  }
  for (const [i, t] of q.rippen.entries()) laengsrippe(b, q, t, seed + i, q.gerissen === i);
}

/** Keilsteine des Bogens, verschieden breit, einzelne fehlen. */
function keilsteine(b: Blech, R: Rahmen, seed: number, dick: number, r: () => number): void {
  const s = R.w / 500, d = dick * s;
  for (let a = 0.01; a < Math.PI - 0.02;) {
    const c = a + Math.min(Math.PI - a, (0.055 + 0.085 * r() ** 1.4) * (r() < 0.12 ? 1.6 : 1)), m = (a + c) / 2, x = r(), v = x < 0.07 ? 9 * s : (r() - 0.5) * 3 * s, da = a;
    a = c;
    if (x > 0.955 && da > 0.3) continue;
    const p = [...lauf(R, da + 0.004, c - 0.004, 3 * s - v * 0.5, 2), ...lauf(R, c - 0.004, da + 0.004, d * (0.88 + r() * 0.24) - v, 2)], f = fleckig(mix3(ST, SD, r() * 0.8), RO, 0.3, seed + ((da * 90) | 0), 12, 12);
    b.form(p, { f: getoent(f, 0.78 + r() * 0.4), rund: 4.5 * s, ao: 0.6, aoR: 7 * s, win: Math.atan2(Math.cos(m), Math.sin(m)) }).neige(Math.cos(m) * 0.45 + (r() - 0.5) * 0.2, Math.sin(m) * 0.45, 0.45);
  }
}

/** Genietetes Eisenband unter dem Bogen, in ungleichen Stücken. */
function eisenband(b: Blech, R: Rahmen, seed: number, r: () => number): void {
  const s = R.w / 500;
  for (let a = 0.02; a < Math.PI - 0.05;) {
    const c = Math.min(Math.PI - 0.01, a + 0.3 + r() * 0.5), m = (a + c) / 2, f = fleckig(EI, RO, 0.75, seed + ((a * 50) | 0), 18, 14);
    b.form([...lauf(R, a, c - 0.012, -7 * s, 8), ...lauf(R, c - 0.012, a, 6 * s, 8)], { f, rund: 4 * s, ao: 0.6, aoR: 6 * s, glanz: 0.7, win: Math.atan2(-Math.cos(m), Math.sin(m)) }).neige(Math.cos(m) * 0.75, Math.sin(m) * 0.75, 0.55);
    for (let t = a + 0.03; t < c - 0.02; t += 0.05 + r() * 0.012) niete(b, ...amBogen(R, t, 0), 2.3 * s);
    a = c;
  }
}

/** Kämpferstein auf einem Pfeiler: q = halbe Breite, ys = Oberkante. */
function kaempfer(b: Blech, X: number, q: number, ys: number, s: number, seed: number): void {
  const p: Pt[] = [[X - q * 1.45, ys - 12 * s, 1], [X + q * 1.45, ys - 12 * s, 1], [X + q * 1.4, ys + 2 * s, 1], [X + q * 1.02, ys + 26 * s], [X - q * 1.02, ys + 26 * s], [X - q * 1.4, ys + 2 * s, 1]];
  b.form(kurve(p), { f: fleckig(ST, SD, 0.6, seed, 14, 10), rund: 7 * s, ao: 0.6, aoR: 9 * s, win: 0 });
}

/** Bogenrahmen: Keilsteine, Eisenband, Pfeiler mit Kämpfer; `pfeiler` sagt, welche Seite einen bekommt. */
export function rahmen(b: Blech, R: Rahmen, seed: number, o: { pfeiler?: readonly [boolean, boolean]; dick?: number } = {}): void {
  const r = zufall(seed), s = R.w / 500;
  keilsteine(b, R, seed, o.dick ?? 40, r);
  eisenband(b, R, seed, r);
  for (const [i, k] of [-1, 1].entries()) {
    if (o.pfeiler?.[i] === false) continue;
    const X = R.cx + k * (R.w + R.p / 2);
    pfeiler(b, X, R.p, [R.boden, R.ys + 6 * s], seed + k, { feld: false, band: 150 * s });
    kaempfer(b, X, R.p * 0.5, R.ys, s, seed + k);
  }
}

/** Mauer über dem Bogen bis zur Decke; reicht `rand` Punkte über die Weite hinaus. */
export function bogenfeld(b: Blech, R: Rahmen, seed: number, rand: number): void {
  const x0 = R.cx - R.w - rand, x1 = R.cx + R.w + rand, hoch = Math.min(-90, R.ys - R.hh * 1.2 - 40);
  b.form([[x0, hoch], [x1, hoch], [x1, R.ys], ...lauf(R, Math.PI, 0, 2, 26), [x0, R.ys]], { f: fleckig(SD, ED, 0.8, seed, 30, 22), rund: 9, ao: 0.4, aoR: 12, win: 0.1 });
}

