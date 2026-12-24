// Eisenteile der Schmiedestadt: Nieten, achtkantige Pfeiler mit Bändern und Wappen, Gitterträger, Ketten, Zahnräder, Gießtiegel.
import { fbm, glatt, glied, kurve, mix, mix3, zufall, type Pt, type RGB } from '../../core';
import { STOFF } from './common';
import { fleckig, kiste, quader, ring, sockel, type Farbe, type Wurf } from './masonry';
import type { Blech, P2 } from './sheet';

const { eisen: E, eisenD: ED, rost: RO, stein: ST, steinD: SD, bronze: BR } = STOFF;

/** Niete: kleiner Buckel mit Glanz. */
export const niete = (b: Blech, x: number, y: number, r: number, f: RGB = E): void => {
  b.form(ring(x, y, r, r, 0, 0, 10).slice(0, 11), { f, rund: r * 0.9, ao: 0.5, aoR: r * 0.8, glanz: 1.6, win: 0.5 });
};

export interface Pfeilerform { band?: number; sockel?: boolean; feld?: boolean; niet?: boolean; wappen?: number }
/** Maße eines Pfeilers: Mitte, halbe Breite, Fuß und Kopf, Maßstab, Verjüngung in der Höhe y. */
interface Schaft { x: number; h: number; y0: number; y1: number; s: number; t: (y: number) => number; seed: number }

/** Plattenstöße mit Nietreihen und die senkrechten Kantenleisten. */
function platten(b: Blech, q: Schaft, gross: boolean): void {
  const { x, h, y0, y1, s, t } = q;
  for (let y = y0 - 80 * s; gross && y > y1; y -= 64 * s) {
    const w = h * 0.98 * t(y);
    b.form(kiste(x - w, y - 1.1 * s, x + w, y + 1.1 * s), { f: [0.1, 0.11, 0.13], rund: 1.4 * s, ao: 0, a: 0.75, nur: true });
    b.form(kiste(x - w, y + 1.1 * s, x + w, y + 2.6 * s), { f: E, rund: 1.5, ao: 0, a: 0.5, nur: true, glanz: 0.5 }).neige(0, -0.5, 0.3);
    for (const u of [-0.42, -0.2, 0, 0.2, 0.42]) niete(b, x + u * h * t(y), y - 6 * s, 2.6 * s);
  }
  for (const k of [-0.53, 0.53]) b.form(glied([[x + k * h, y0, 3.4 * s], [x + k * h * t(y1), y1, 3 * s]], 4), { f: E, rund: 2.4 * s, ao: 0.5, aoR: 5 * s, glanz: 0.6, win: 1.57 });
  if (gross) for (const k of [-0.9, -0.62, 0.62, 0.9]) for (let y = y0 - 82 * s; y > y1; y -= 17 * s) niete(b, x + k * h * t(y), y, 2.5 * s);
}

/** Ein Band um den Schaft; jedes dritte ist ein breiter Bronzegurt. */
function band(b: Blech, q: Schaft, y: number, i: number): number {
  const { x, h, s, seed } = q, t = q.t(y), dick = i % 3 === 1, hh = (dick ? 20 : 12) * s, f = fleckig(mix3(E, BR, dick ? 0.5 : 0.12), RO, 0.35, seed + i, 24 * s + 4, 14 * s + 4);
  for (const [a, c, nx] of [[-1.07, -0.54, -0.75], [-0.56, 0.56, 0], [0.54, 1.07, 0.75]]) b.form(kiste(x + a * h * t, y - hh, x + c * h * t, y + hh), { f, rund: 2.6 * s, ao: 0.7, aoR: 8 * s, glanz: 0.35, win: 0.05 }).neige(nx, 0, 0.4);
  for (const v of dick ? [-0.72, 0.72] : []) b.form(kiste(x - h * 1.09 * t, y + v * hh - 2.2 * s, x + h * 1.09 * t, y + v * hh + 2.2 * s), { f: mix3(E, BR, 0.3), rund: 2 * s, ao: 0.6, aoR: 3 * s, glanz: 0.7, win: 0 });
  for (const u of [-0.9, -0.68, -0.42, -0.21, 0, 0.21, 0.42, 0.68, 0.9]) niete(b, x + u * h * t, y, 4.4 * s);
  return hh;
}

/** Achtkantiger Eisenpfeiler: drei Seiten aus Platten, Nietreihen, Bänder, Sockel aus Quadern. br = Breite. */
export function pfeiler(b: Blech, x: number, br: number, [y0, y1]: readonly [number, number], seed: number, o: Pfeilerform = {}): void {
  const r = zufall(seed), h = br / 2, s = br / 100, bd = o.band ?? 150 * s + 40, q: Schaft = { x, h, y0, y1, s, seed, t: (y) => 1 - (0.1 * (y0 - y)) / Math.max(1, y0 - y1) }, baender: number[] = [];
  for (let y = y0 - bd * 0.62; y > y1 + 10; y -= bd * (0.94 + r() * 0.1)) baender.push(y);
  // Unter jedem Band läuft Rost in Fahnen aus
  const fahne = (f: Farbe): Farbe => (X, Y) => {
    let k = 0;
    for (const y of baender) if (Y > y && Y < y + bd * 0.6) k = Math.max(k, (1 - (Y - y) / (bd * 0.6)) * glatt(0.5, 0.72, fbm(X / (4 * s + 1), y, 2, seed + 5)));
    return mix3(f(X, Y), RO, k * 0.55);
  };
  const mitte = fahne(fleckig(E, RO, 0.42, seed, 34 * s + 8, 40 * s + 10)), rand = fahne(fleckig(ED, RO, 0.35, seed + 1, 30 * s + 8, 36 * s + 10)), oben = q.t(y1);
  for (const [a, c, nx, f] of [[-1, -0.52, -0.8, rand], [-0.54, 0.54, 0, mitte], [0.52, 1, 0.8, rand]] as const) {
    b.form([[x + a * h, y0], [x + c * h, y0], [x + c * h * oben, y1], [x + a * h * oben, y1]], { f, rund: 3 * s, ao: 0, win: (X, Y) => 1.57 + (fbm(X / 40, Y / 40, 2, seed) - 0.5) * 0.5 }).neige(nx, 0, 0.4);
  }
  platten(b, q, o.niet ?? br > 60);
  for (const [i, y] of baender.entries()) {
    const hh = band(b, q, y, i), yu = y - hh - 20 * s, yo = y - bd + hh + 20 * s, e = 0.36 * h * q.t(y);
    if (o.feld === false || y - bd <= y1 || yu - yo <= 40 * s) continue;
    b.mulde(kiste(x - e, yo, x + e, yu), 0.9, 2.4 * s, 0.5);
    if (o.wappen === i) wappen(b, x, (yu + yo) / 2, e * 0.92);
  }
  if (o.sockel !== false) sockel(b, x, br, y0, seed);
}

/** Zunftwappen der Schmiede: Schild mit Wulstrand, darauf Hammer über Amboss, geprägt. e = halbe Breite. */
function wappen(b: Blech, x: number, y: number, e: number): void {
  const P = (l: number[][], g = 1): Pt[] => l.map(([u, v, c]) => [x + u * e * g, y + v * e * g, c] as Pt), hell = mix3(BR, [0.8, 0.7, 0.5], 0.4), k = e / 26;
  const schild = [[-1, -1.15, 1], [0, -1.32], [1, -1.15, 1], [0.98, 0.2], [0.55, 1.02], [0, 1.4, 1], [-0.55, 1.02], [-0.98, 0.2]];
  b.form(kurve(P(schild)), { f: fleckig(BR, RO, 0.5, 5, 9, 9), rund: 4.5 * k, ao: 0.9, aoR: 7 * k, glanz: 1.1, win: 1.57 });
  b.form(kurve(P(schild, 0.8)), { f: fleckig(mix3(ED, BR, 0.2), [0.12, 0.12, 0.14], 0.5, 6, 8, 8), rund: 3 * k, ao: 0.8, aoR: 4 * k, flach: -0.8, win: 1.57 });
  const amboss = [[-0.62, 0.28], [-0.3, 0.2, 1], [0.5, 0.2, 1], [0.5, 0.36, 1], [0.2, 0.46], [0.18, 0.6], [0.36, 0.78, 1], [-0.32, 0.78, 1], [-0.14, 0.6], [-0.16, 0.46], [-0.4, 0.42]];
  b.form(kurve(P(amboss)), { f: hell, rund: 3 * k, ao: 0.9, aoR: 4 * k, glanz: 1.3, win: 0 });
  b.form(glied([[x - e * 0.02, y - e * 0.62, e * 0.085], [x + e * 0.03, y + e * 0.14, e * 0.075]], 3), { f: mix3(hell, RO, 0.3), rund: 2 * k, ao: 0.8, aoR: 3 * k, glanz: 1, win: 1.57 });
  b.form(P([[-0.5, -0.92], [0.42, -0.92], [0.5, -0.8], [0.5, -0.52], [0.38, -0.44], [-0.5, -0.44]]).map(([u, v]): P2 => [u, v]), { f: hell, rund: 3.2 * k, ao: 0.9, aoR: 4 * k, glanz: 1.5, win: 0 });
}

/** Eine Strebe des Gitters: gerade, verbogen, gerissen oder gar nicht mehr da. */
function strebe(b: Blech, [ax, ay]: P2, [bx, by]: P2, w: number, br: number, f: Farbe | RGB, r: Wurf): void {
  const q = r(), win = Math.atan2(by - ay, bx - ax), form = { f, rund: br / 20, ao: 0.3, aoR: br / 15, win };
  if (q < 0.16) return;
  if (q > 0.9) {
    b.form(glied([[ax, ay, w], [mix(ax, bx, 0.45), mix(ay, by, 0.4), w], [mix(ax, bx, 0.5), mix(ay, by, 0.2), w * 0.7]], 4), form);
    return;
  }
  const bg = (r() - 0.5) * (q < 0.42 ? br * 0.5 : 2);
  b.form(glied([[ax, ay, w], [(ax + bx) / 2 + bg, (ay + by) / 2 + bg * 0.3, w], [bx, by, w]], 5), form);
}

/** Gitterträger mit Schäden, ungleiche Felder. */
export function gitter(b: Blech, x: number, br: number, [y0, y1]: readonly [number, number], seed: number): void {
  const h = br / 2, s = br / 60, f = fleckig(E, RO, 0.8, seed, 12, 50), r = zufall(seed * 3 + 1), ys = [y0];
  while (ys[ys.length - 1] > y1 + br * 0.5) ys.push(ys[ys.length - 1] - br * (0.72 + r() * 0.85));
  ys[ys.length - 1] = y1;
  for (let i = 0; i + 1 < ys.length; i++) {
    strebe(b, [x - h, ys[i]], [x + h, ys[i + 1]], 3 * s, br, ED, r);
    if (r() < 0.72) strebe(b, [x + h, ys[i]], [x - h, ys[i + 1]], 3.6 * s, br, f, r);
  }
  for (const k of [-1, 1]) b.form(kiste(x + k * h - 6.5 * s, y1, x + k * h + 6.5 * s, y0), { f, rund: 5 * s, ao: 0.4, aoR: 5 * s, glanz: 0.3, win: 1.57 });
  for (const [i, a] of ys.entries()) {
    if (i && r() < 0.14) continue;
    const n = (4.5 + r() * 3) * s, kipp = (r() - 0.5) * 4 * s, w = h + 5 * s;
    b.form([[x - w, a - n + kipp], [x + w, a - n - kipp], [x + w, a + n - kipp], [x - w, a + n + kipp]], { f, rund: 4 * s, ao: 0.4, aoR: 5 * s, win: 0.05 });
    for (const k of [-1, 1]) niete(b, x + k * h, a + kipp * -k, 2.6 * s);
  }
  b.form(quader(x - h * 1.7, y0 - 26 * s, x + h * 1.7, y0 + 4, seed, 5 * s), { f: fleckig(ST, SD, 0.6, seed), rund: 7 * s, win: 0 });
}

/** Stellen im gleichen Abstand entlang einer Kurve. */
function schritte(p: P2[], schritt: number): P2[] {
  const m = kurve(p.map(([x, y]): Pt => [x, y]), false, 24), l: P2[] = [m[0]];
  let rest = 0;
  for (let i = 1; i < m.length; i++) {
    let [ax, ay] = m[i - 1], L = Math.hypot(m[i][0] - ax, m[i][1] - ay);
    while (rest + L >= schritt) {
      const t = (schritt - rest) / L;
      [ax, ay] = [mix(ax, m[i][0], t), mix(ay, m[i][1], t)];
      l.push([ax, ay]);
      L = Math.hypot(m[i][0] - ax, m[i][1] - ay);
      rest = 0;
    }
    rest += L;
  }
  return l;
}

/** Kette entlang einer Kurve: Glieder abwechselnd von vorn und von der Kante; g = halbe Länge eines Glieds. */
export function kette(b: Blech, p: P2[], g: number): void {
  const l = schritte(p, g * 1.42), f = fleckig(E, RO, 0.85, 5, 9, 12);
  for (const teil of [1, 0]) for (let i = teil; i + 1 < l.length; i += 2) {
    const [ax, ay] = l[i], [bx, by] = l[i + 1], w = Math.atan2(by - ay, bx - ax), cx = (ax + bx) / 2, cy = (ay + by) / 2, dx = Math.cos(w) * g * 0.98, dy = Math.sin(w) * g * 0.98;
    if (teil) b.form(glied([[cx - dx, cy - dy, g * 0.2], [cx + dx, cy + dy, g * 0.2]], 3), { f, rund: g * 0.2, ao: 0.5, aoR: g * 0.3, lk: 0.8, glanz: 0.5, win: w });
    else b.form(ring(cx, cy, g, g * 0.6, w, g * 0.3, 20), { f, rund: g * 0.17, ao: 0.5, aoR: g * 0.3, glanz: 0.6, win: w });
  }
}

/** Zahnrad mit sechs Speichen. */
export function zahnrad(b: Blech, x: number, y: number, R: number, zahn: number, dreh: number, seed: number, f: RGB = E): void {
  const o: P2[] = [], n = zahn * 4, ff = fleckig(f, RO, 0.9, seed, 16, 16), auf = (a: number, r: number): P2 => [x + Math.cos(a) * R * r, y + Math.sin(a) * R * r];
  for (let i = 0; i <= n; i++) o.push(auf(dreh + (i / n) * Math.PI * 2, i % 4 < 2 ? 1 : 0.86));
  for (let i = 40; i >= 0; i--) o.push(auf(dreh + (i / 40) * Math.PI * 2, 0.66));
  for (let i = 0; i < 6; i++) {
    const a = dreh + (i / 6) * Math.PI * 2;
    b.form(glied([[...auf(a, 0.16), R * 0.085], [...auf(a, 0.72), R * 0.065]], 3), { f: ff, rund: R * 0.06, ao: 0.4, aoR: R * 0.06, win: a });
  }
  b.form(o, { f: ff, rund: R * 0.06, ao: 0.5, aoR: R * 0.08, glanz: 0.3, win: 0.8 });
  b.form(ring(x, y, R * 0.8, R * 0.8, 0, R * 0.05, 40), { f: ED, rund: 2, ao: 0.4, aoR: 3, win: 0.8 });
  b.form(ring(x, y, R * 0.24, R * 0.24, 0, R * 0.13, 24), { f: ff, rund: R * 0.06, ao: 0.5, aoR: R * 0.06, glanz: 0.5, win: 0.8 });
  for (let i = 0; i < 12; i++) niete(b, ...auf(dreh + ((i + 0.5) / 12) * Math.PI * 2, 0.725), R * 0.03);
}

/** Gießtiegel an Ketten; (x, y) = Mitte des Randes, w = halbe Breite, yk = Höhe des Aufhängers. */
export function tiegel(b: Blech, x: number, y: number, w: number, yk: number): void {
  for (const k of [-0.9, 0.9]) kette(b, [[x + k * w, y - 4], [x + k * w * 0.4, (y + yk) / 2], [x + k * 6, yk]], w * 0.1);
  const bauch: Pt[] = [[x - w, y, 1], [x + w, y, 1], [x + w * 0.94, y + w * 0.5], [x + w * 0.62, y + w * 1.02], [x, y + w * 1.2], [x - w * 0.62, y + w * 1.02], [x - w * 0.94, y + w * 0.5]];
  b.form(kurve(bauch), { f: fleckig(ED, RO, 0.8, 31, 20, 26), rund: w * 0.42, ao: 0.3, win: 0.1 });
  b.form(kiste(x - w * 1.08, y - w * 0.1, x + w * 1.08, y + w * 0.1), { f: fleckig(E, RO, 0.5, 33), rund: w * 0.07, ao: 0.6, aoR: w * 0.1, glanz: 0.4, win: 0 });
  b.form([[x - w * 0.93, y + w * 0.5], [x + w * 0.93, y + w * 0.5], [x + w * 0.86, y + w * 0.68], [x - w * 0.86, y + w * 0.68]], { f: E, rund: w * 0.06, ao: 0.5, aoR: w * 0.08, glanz: 0.3, win: 0 });
  for (let i = -4; i <= 4; i++) niete(b, x + i * w * 0.2, y + w * 0.59, w * 0.035);
  for (const k of [-1, 1]) b.form(ring(x + k * w * 0.98, y - w * 0.02, w * 0.14, w * 0.17, 0, w * 0.06, 18), { f: E, rund: w * 0.03, ao: 0.4, aoR: 4, glanz: 0.5 });
  b.form(kurve([[x + w * 0.9, y - w * 0.1], [x + w * 1.3, y - w * 0.14], [x + w * 1.24, y + w * 0.02], [x + w * 0.96, y + w * 0.14]]), { f: E, rund: w * 0.05, ao: 0.3, aoR: 4, win: 0 });
}
