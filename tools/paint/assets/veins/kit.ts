// Gemeinsames der Abbauorte: behauener Fels mit Gängen, Spuren von Arbeit (Bühne, Leiter, Hacke, Lore, Schienen) und die Maße.
// Einheit = ein Bildpunkt (45,3 je Unit), Gehlinie y = 0, nach oben negativ, Mitte des Abbauorts x = 0. Der König zu Pferd ist 172 hoch.
import { fbm, glied, hash2, klemme, mix, reihe, zufall, type Bewegung, type Ebenen, type Gl, type RGB } from '../../core';
import { haufen, korn, type Klotz, type Toene } from '../depths/common';
import { EISEN, HOLZ } from '../mine/common';
import { balken, bund, leiter, reif } from '../mine/timber';
import type { Bau } from '../shared/build/sheet';
import { brocken } from '../things/rock';

export type Ort = readonly [number, number];
type Zug = [number, number][];

/** Kreis als Umriss. */
export const kreis = (x: number, y: number, r: number, n = 20): Zug => Array.from({ length: n }, (_v, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r]);

/** Strichrichtung für kantige Flächen: nahe einer Kante läuft der Pinsel an ihr entlang, sonst in Richtung `win`; so fransen Kanten nicht aus. */
export function entlang(p: readonly Ort[], win: number, nah = 2.6): (x: number, y: number) => number {
  const K = p.map((a, i) => { const c = p[(i + 1) % p.length], dx = c[0] - a[0], dy = c[1] - a[1]; return { a, dx, dy, l: dx * dx + dy * dy || 1, w: Math.atan2(dy, dx) }; });
  return (x, y) => {
    let d = nah, w = win;
    for (const k of K) {
      const t = klemme(((x - k.a[0]) * k.dx + (y - k.a[1]) * k.dy) / k.l), e = Math.hypot(x - k.a[0] - t * k.dx, y - k.a[1] - t * k.dy);
      if (e < d) [d, w] = [e, k.w];
    }
    return w;
  };
}

/** Ruhendes Bild samt den Merkpunkten, die der Bau beim Malen gesammelt hat. */
export function ruhig(male: () => { e: Ebenen; punkte: Record<string, [number, number]> }): Bewegung {
  let merk: ReturnType<typeof male> | undefined;
  const hole = () => (merk ??= male());
  return { frames: 1, fps: 1, male: () => hole().e, punkte: () => hole().punkte };
}

/** Dunkle Kluft im Fels; `licht` glimmt darin, am hellsten bei (x, y). */
export function kluft(b: Bau, p: Zug, licht: RGB, [x, y]: Ort, r: number, k: number): void {
  b.form(p, { f: [0.05, 0.045, 0.06], rund: 10, flach: -0.8, ao: 0.6, aoR: 8, lk: 0.35 }).leuchte((X, Y) => {
    const s = k * klemme(1 - Math.hypot(X - x, (Y - y) * 0.8) / r) ** 1.5 * (0.7 + 0.6 * fbm(X / 9, Y / 9, 3, 7));
    return [licht[0] * s, licht[1] * s, licht[2] * s];
  });
}

/** Zwei Pfosten mit Bohlen darauf, einer Strebe und Seilbünden: Hier steht jemand und schlägt. */
export function buehne(b: Bau, x0: number, x1: number, hoch: number, seed: number): void {
  const y = -hoch;
  balken(b, [x0 + 12, 0], [x0 + 14, y + 4], 3.2, { seed: seed + 5, lk: 0.55, hell: 0.7 });
  balken(b, [x1 - 10, 0], [x1 - 13, y + 4], 3.2, { seed: seed + 6, lk: 0.55, hell: 0.7 });
  balken(b, [x0 + 3, y * 0.18], [x1 - 4, y * 0.72], 2.4, { seed: seed + 4, lk: 0.9 });
  for (const [x, s] of [[x0, 1], [x1, 2]]) balken(b, [x + (s === 1 ? -4 : 3), 7], [x, y + 3], 4.2, { seed: seed + s, rund: 0.6 });
  balken(b, [x0 - 13, y + 6], [x1 + 12, y + 5], 3, { seed: seed + 7, hell: 0.85 });
  for (let x = x0 - 12, i = 0; x < x1 + 9; x += 10.5, i++) b.form([[x, y - 1.5], [x + 9.6, y - 2 - hash2(i, seed)], [x + 9.8, y + 3.2], [x - 0.3, y + 3.4]], { f: reihe(HOLZ, 0.5 + 0.34 * hash2(i, seed + 3)), rund: 1.4, ao: 0.5, aoR: 3, win: 0 });
  for (const x of [x0, x1]) bund(b, [x, y + 9], 4.4, 2, seed + Math.round(x));
}

/** Leiter an der Bühne. */
export const steige = (b: Bau, von: Ort, nach: Ort, seed: number): void => leiter(b, von, nach, 8.4, 2.1, { seed, sprosse: 12 });

/** Rad mit Speichen und Reifen. */
function rad(b: Bau, x: number, y: number, r: number, seed: number): void {
  b.form(kreis(x, y, r), { f: EISEN[1], rund: r * 0.26, ao: 0.4, aoR: 4, glanz: 0.7 }).form(kreis(x, y, r * 0.68), { f: EISEN[0], rund: 1.2, ao: 0 });
  for (let k = 0; k < 5; k++) b.strich([[x, y, r * 0.12], [x + Math.cos(k * 1.2566 + seed) * r * 0.76, y + Math.sin(k * 1.2566 + seed) * r * 0.76, r * 0.11]], EISEN[2]);
  b.form(kreis(x, y, r * 0.26, 10), { f: EISEN[3], rund: 1.2, ao: 0.4, aoR: 2, glanz: 0.8 });
}

/** Was in der Lore liegt: malt ein Stück bei (x, y) mit der Größe s. */
export type Ladung = (b: Bau, x: number, y: number, s: number, seed: number) => void;

/** Ladung aus Brocken eines Stoffs. */
export const erz = (stoff: Toene, glanz: number): Ladung => (b, x, y, s, seed) => brocken(b, { x, y: y + s * 0.5, b: s * 1.25, h: s, n: 11, seed, f: korn(stoff, seed, 4), glanz, tief: 0.5, ao: 0.6, aoR: 3, grat: 1.3 });

/** Beladene Lore auf ihren Rädern, `s` = 1 ist 76 lang; (x, y) = Mitte unten. */
export function lore(b: Bau, x: number, y: number, s: number, seed: number, lade: Ladung): void {
  const P = (u: number, v: number): [number, number] => [x + u * s, y + v * s], r = zufall(seed);
  for (const u of [-20, 20]) rad(b, ...P(u, -8.6), 9 * s, seed + u);
  balken(b, P(-35, -15), P(35, -15), 2.7 * s, { seed: seed + 1 });
  const L = Array.from({ length: 20 }, (_v, i) => { const u = (r() + r() - 1) * 31; return { u, v: -47 - 20 * (1 - (u / 34) ** 2) * r(), g: 9 + r() * 8, i }; }).sort((p, q) => p.v - q.v);
  for (const q of L) lade(b, ...P(q.u, q.v), q.g * s, seed * 3 + q.i);
  b.form([P(-38, -49), P(38, -49), P(31, -17), P(-31, -17)], { f: HOLZ[1], rund: 4 * s, ao: 0.6, aoR: 7 * s });
  for (let i = 0; i < 3; i++) balken(b, P(-36.5 + i * 2.2, -43.6 + i * 10.6), P(36.5 - i * 2.2, -43.6 + i * 10.6), 4.9 * s, { seed: seed + 10 + i, ao: 0.4 });
  for (const u of [-32, 0, 31]) b.form([P(u - 2.4, -50), P(u + 2.6, -50), P(u * 0.86 + 2.4, -16), P(u * 0.86 - 2.2, -16)], { f: (X, Y) => reihe(EISEN, 0.34 + 0.5 * fbm(X / 4, Y / 4, 2, seed)), rund: 1.6 * s, ao: 0.5, aoR: 4, glanz: 0.7 });
  balken(b, P(-39, -49.5), P(39, -49.5), 2 * s, { farben: EISEN, seed: seed + 30, hell: 1.15 });
}

/** Kurzes Gleis vor dem Abbauort, auf dem die Lore steht. */
export function gleis(b: Bau, x0: number, x1: number, y: number, seed: number): void {
  for (let x = x0 + 5, i = 0; x < x1 - 3; x += 14, i++) b.form([[x - 4, y - 0.5], [x + 4, y - 0.8], [x + 5, y + 4], [x - 5, y + 4.2]], { f: reihe(HOLZ, 0.3 + 0.3 * hash2(i, seed)), rund: 1.6, ao: 0.5, aoR: 3 });
  balken(b, [x0, y - 1.6], [x1, y - 1.6], 1.5, { farben: EISEN, seed, hell: 1.3 });
}

/** Spitzhacke im Gestein: dunkles Eisen mit blanken Spitzen, damit sie vor Kristall und Erz als Umriss steht. Kopf in (x, y), Stiel nach unten. */
export function hacke(b: Bau, x: number, y: number, w: number, s: number): void {
  const c = Math.cos(w), q = Math.sin(w), P = (u: number, v: number): [number, number] => [x + (u * c - v * q) * s, y + (u * q + v * c) * s];
  balken(b, P(0, 58), P(0, -5), 2.5 * s, { seed: 77, rund: 0.9, hell: 1.05 });
  const oben: Zug = [[-31, 11], [-22, 0], [-9, -6], [0, -7.6], [9, -6], [22, 0], [31, 11]], unten: Zug = [[20, 6.4], [8, 2.4], [0, 1.6], [-8, 2.4], [-20, 6.4]];
  b.form([...oben, ...unten].map(([u, v]) => P(u, v)), { f: (X, Y) => reihe(EISEN, 0.16 + 0.34 * fbm(X / 5, Y / 5, 3, 78)), rund: 2.4 * s, ao: 0.7, aoR: 5 * s, glanz: 0.6 });
  for (const e of [-1, 1]) b.strich([[...P(e * 20, 0.6), 0.5 * s], [...P(e * 26, 5.4), 1.4 * s], [...P(e * 31, 11), 0.5 * s]], EISEN[4], { nur: true, glanz: 0.9 });
  b.form([P(-5, -9), P(5, -9), P(4.4, 4), P(-4.4, 4)], { f: EISEN[1], rund: 1.6 * s, ao: 0.4, aoR: 3 });
}

/** Türstock: zwei Stempel mit Kappe, Eisen an den Ecken. */
export function tuerstock(b: Bau, x: number, weit: number, hoch: number, d: number, seed: number): void {
  for (const s of [-1, 1]) balken(b, [x + s * (weit + 5), 7], [x + s * weit, -hoch], d, { seed: seed + s, rund: 0.45, ao: 0.7 });
  balken(b, [x - weit - 17, -hoch - 1], [x + weit + 16, -hoch + 1], d * 1.08, { seed: seed + 4, rund: 0.4, ao: 0.7 });
  for (const s of [-1, 1]) {
    balken(b, [x + s * (weit - 2), -hoch * 0.7], [x + s * (weit - 24), -hoch + d], d * 0.56, { seed: seed + 7 + s, ao: 0.5 });
    reif(b, [x + s * (weit + 1), -hoch + d + 8], d, seed + 9 + s, Math.PI / 2, 3);
  }
}

/** Splitter und Brocken am Fuß, jeder dritte aus dem Stoff selbst. */
export function schutt(b: Bau, x0: number, x1: number, n: number, seed: number, fels: Toene, lade: Ladung): void {
  for (let i = 0; i < n; i++) {
    const x = mix(x0, x1, hash2(i, seed)), s = 7 + 10 * hash2(i, seed + 1) ** 2, y = 5 + 3.4 * hash2(i, seed + 2);
    if (i % 3 === 0) lade(b, x, y - s * 0.42, s * 0.9, seed + i);
    else haufen(b, [[x, y, s * 1.3, s * 0.8, 10, seed + i]] as Klotz[], fels);
  }
}

/** Breiter Gang mit heller Oberkante und dunkler Kluft, dichter und kantiger als ein Strich. */
export function ader(b: Bau, p: readonly Gl[], stoff: Toene, seed: number, glanz: number, eigen = 0): void {
  const r = zufall(seed), dicht: Gl[] = [];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 5; k++) {
    const t = k / 5, [a, c] = [p[i], p[i + 1]], w = mix(a[2], c[2], t);
    dicht.push([mix(a[0], c[0], t) + (r() - 0.5) * w * 0.3, mix(a[1], c[1], t) + (r() - 0.5) * w * 0.8, w * (0.7 + 0.6 * r())]);
  }
  dicht.push(p[p.length - 1]);
  const [a, z] = [p[0], p[p.length - 1]], w = Math.atan2(z[1] - a[1], z[0] - a[0]), f = korn(stoff, seed, 6);
  b.strich(dicht.map(([x, y, d]): Gl => [x, y + 1.4, d + 2.6]), [0.06, 0.05, 0.06], { nur: true, lk: 0.3, rund: 4 });
  b.form(glied(dicht, 4), { f, nur: true, rund: Math.max(...p.map((q) => q[2])) * 0.55, ao: 0, win: w, glanz });
  if (eigen) b.leuchte((X, Y) => f(X, Y).map((c) => c * eigen) as RGB);
  b.strich(dicht.map(([x, y, d]): Gl => [x, y - d * 0.6, 0.6 + d * 0.07]), stoff[2], { nur: true, a: 0.85, glanz });
}

/** Meißelspuren: kurze schräge Kerben auf behauenem Fels. */
export function kerben(b: Bau, [x0, y0, x1, y1]: readonly [number, number, number, number], n: number, seed: number, f: RGB): void {
  for (let i = 0; i < n; i++) {
    const x = mix(x0, x1, hash2(i, seed)), y = mix(y0, y1, hash2(i, seed + 1)), l = 3 + 5 * hash2(i, seed + 2);
    b.strich([[x, y, 0.35], [x + l * 0.4, y + l * 0.5, 0.75], [x + l * 0.8, y + l, 0.3]], f, { nur: true, a: 0.5 });
  }
}

