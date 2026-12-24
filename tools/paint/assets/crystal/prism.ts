// Ein Kristallprisma: kantige Flächen mit eigener Normale, Striche längs der Achse, helle Kanten, Licht im Innern auf dem Glutblatt.
// Welche Seite im Licht steht, entscheidet das Spiel über die Normale: Beim Ritt wandert der Schimmer von selbst über die Flächen.
import { Bild, fbm, glatt, hash2, klemme, mix, mix3, zufall, type RGB } from '../../core';
import { pm, Tonbild } from '../landscape/toneImage';
import type { Grund } from './common';
import { funkeln, LICHT } from './glow';

type P2 = [number, number];

/** Lage eines Prismas: Fuß (x, y), Höhe, Breite, Neigung im Bogenmaß (+ = nach rechts), Seed. */
export interface Prisma {
  x: number; y: number; h: number; b: number; n: number; s: number;
  /** Wächst von der Decke. */
  hang?: boolean;
  /** Licht im Innern: Stärke, Höhe 0..1, Farbe. */
  glut?: number; gv?: number; gf?: 'gruen' | 'rosa';
  art?: 'spitz' | 'meissel';
  /** Verjüngung zur Spitze, 1 = gleich breit. */
  zu?: number;
  /** Funkeln an der Spitze: Größe in Punkten. */
  stern?: number;
}

/** Wie eine Tiefe gemalt wird: Strichlänge und -breite, Stärke der Kanten, Helligkeit, dritter Kanal, Durchsicht 0..1, Stärke der Normalen. */
export interface Malweise { l: number; br: number; saum: number; hell: number; dritte: number | ((x: number, y: number) => number); durch: number; flach?: number }

/** Kurzform einer Lage. */
export const p = (x: number, y: number, h: number, b: number, n: number, s: number, o: Partial<Prisma> = {}): Prisma => ({ x, y, h, b, n, s, ...o });

/** Fläche mit Grundton, Normale x, Lage quer zur Achse; `o` = Spitzenfläche. */
interface Flaeche { p: P2[]; ton: number; nx: number; v: number; o: boolean }

/** Gerüst eines Prismas in seinem eigenen kleinen Bild; (X0, Y0) ist dessen linke obere Ecke. */
interface Geruest {
  q: Prisma; X0: number; Y0: number; w: number; h: number; P: (u: number, v: number) => P2; lage: (x: number, y: number) => P2;
  schmal: boolean; e: [number, number]; zu: number; S: P2[]; spitze: P2; winkel: number; flaechen: Flaeche[]; rel: number;
}

/** Füllt ein konvexes Vieleck mit geglättetem Rand. */
export function flaeche(b: Tonbild, ecken: P2[], f: (x: number, y: number) => RGB, deck = 1): void {
  let F = 0;
  for (let i = 0; i < ecken.length; i++) F += ecken[i][0] * ecken[(i + 1) % ecken.length][1] - ecken[(i + 1) % ecken.length][0] * ecken[i][1];
  if (Math.abs(F) < 0.5) return;
  const s = Math.sign(F), kanten: number[][] = [];
  ecken.forEach((q, i) => {
    const r = ecken[(i + 1) % ecken.length], l = Math.hypot(r[0] - q[0], r[1] - q[1]);
    if (l > 1e-4) kanten.push([(-(r[1] - q[1]) / l) * s, ((r[0] - q[0]) / l) * s, q[0], q[1]]);
  });
  const xs = ecken.map((k) => k[0]), ys = ecken.map((k) => k[1]);
  for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(b.h - 1, Math.max(...ys)); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(b.w - 1, Math.max(...xs)); x++) {
    let m = 1;
    for (const k of kanten) m = Math.min(m, (x + 0.5 - k[2]) * k[0] + (y + 0.5 - k[3]) * k[1] + 0.5);
    if (m > 0) b.punkt(x, y, f(x, y), m * deck);
  }
}

/** Längskanten mit verschiedenen Schultern, die Spitze aus der Mitte gerückt. */
function geruest(q: Prisma): Geruest {
  const r = zufall(q.s * 97 + 11), d = q.hang ? -1 : 1, c = Math.cos(q.n), s = Math.sin(q.n), un = -0.03;
  const schmal = q.b < 26, zu = q.zu ?? 0.8 + r() * 0.16, e1 = -0.5 + r() * 0.34, e2 = schmal ? e1 : 0.18 + r() * 0.44, art = q.art ?? (r() < 0.3 ? 'meissel' : 'spitz');
  const sp = art === 'meissel' ? (r() < 0.5 ? -0.62 : 0.62) : (r() - 0.5) * 0.7, rel = Math.min(0.3, (q.b * (0.75 + r() * 0.5)) / q.h);
  const schulter = (u: number) => 1 - rel * (art === 'meissel' ? 0.25 + Math.abs(u - sp) * 0.72 : 0.62 + 0.38 * Math.abs(u) + (r() - 0.5) * 0.36);
  const P0 = (u: number, v: number): P2 => [q.x + u * q.b * 0.5 * c + v * q.h * s, q.y - d * v * q.h * c + d * u * q.b * 0.5 * s];
  const v = [schulter(-1), schulter(e1), schulter(e2), schulter(1)], ecken = [P0(-1, un), P0(1, un), P0(-zu, v[0]), P0(zu, v[3]), P0(sp * zu * 0.6, 1)];
  const xs = ecken.map((k) => k[0]), ys = ecken.map((k) => k[1]), X0 = Math.floor(Math.min(...xs) - 6), Y0 = Math.floor(Math.min(...ys) - 6);
  const P = (a: number, b: number): P2 => {
    const k = P0(a, b);
    return [k[0] - X0, k[1] - Y0];
  };
  const lage = (x: number, y: number): P2 => {
    const dx = x + X0 - q.x, dy = (y + Y0 - q.y) * -d;
    return [(dx * c - dy * s) / (q.b * 0.5), (dx * s + dy * c) / q.h];
  };
  const S = [P(-zu, v[0]), P(e1 * zu, v[1]), P(e2 * zu, v[schmal ? 1 : 2]), P(zu, v[3])], spitze = P(sp * zu * 0.6, 1);
  const G = { q, X0, Y0, w: Math.ceil(Math.max(...xs) + 6) - X0, h: Math.ceil(Math.max(...ys) + 6) - Y0, P, lage, schmal, e: [e1, e2] as [number, number], zu, S, spitze, winkel: Math.atan2(-c * d, s), rel };
  return { ...G, flaechen: flaechen(G, r) };
}

/** Drei Längsflächen und darüber drei Spitzenflächen; schmale Prismen haben nur je zwei. */
function flaechen({ P, S, spitze, e, schmal }: Omit<Geruest, 'flaechen'>, r: () => number): Flaeche[] {
  const un = -0.03, F: Flaeche[] = [{ p: [P(-1, un), P(e[0], un), S[1], S[0]], ton: 0.15 + r() * 0.05, nx: -0.82, v: -1, o: false }];
  if (!schmal) F.push({ p: [P(e[0], un), P(e[1], un), S[2], S[1]], ton: 0.17 + 0.1 * r(), nx: (r() - 0.5) * 0.5, v: 0.3, o: false });
  F.push({ p: [P(e[1], un), P(1, un), S[3], S[2]], ton: 0.15 + r() * 0.05, nx: 0.82, v: 1, o: false });
  F.push({ p: [S[0], S[1], spitze], ton: 0.4, nx: -0.76, v: -0.8, o: true });
  if (!schmal) F.push({ p: [S[1], S[2], spitze], ton: 0.44 + 0.16 * r(), nx: (r() - 0.5) * 0.6, v: 0.5, o: true });
  F.push({ p: [S[2], S[3], spitze], ton: 0.4, nx: 0.76, v: 0.9, o: true });
  return F;
}

const wert3 = (M: Malweise, x: number, y: number) => (typeof M.dritte === 'number' ? M.dritte : M.dritte(x, y));

/** Eine Fläche: Grundton mit Riefen und Wolken, danach lange und feine Pinselzüge, damit die Brüche scharf bleiben. */
function maleFlaeche(G: Geruest, f: Flaeche, n: number, M: Malweise): Bild {
  const { q } = G, b = new Tonbild(G.w, G.h), sd = q.s * 7.3, br = q.b, flach = M.flach ?? 1, kl = Math.min(1, br / 60 + 0.25);
  flaeche(b, f.p, (x, y) => {
    const [u, v] = G.lage(x, y), wx = x + G.X0, wy = y + G.Y0, au = Math.min(1, Math.abs(u));
    const riefe = fbm(u * (br > 60 ? 7 : 4) + n * 3 + sd, v * 2.2, 3, q.s) - 0.5, wolke = fbm(wx / (br * 0.42 + 8) + sd, wy / (br * 0.6 + 14), 3, q.s + 4) - 0.5, quer = fbm(u * 0.6 + n, (v * q.h) / 9, 2, q.s + 9) - 0.5;
    const saum = Math.abs(f.nx) > 0.5 ? au ** 7 : 0, t = f.ton + riefe * 0.13 + wolke * 0.2 + quer * 0.05 + (f.o ? 0.05 : 0.1 * (v - 0.4)) + 0.12 * saum;
    return [klemme(t * M.hell, 0.01, 0.98), pm(klemme(f.nx + Math.sign(f.nx) * 0.18 * saum, -1, 1) * flach), wert3(M, wx, wy)];
  });
  const xs = f.p.map((k) => k[0]), ys = f.p.map((k) => k[1]);
  const kasten = { x0: Math.max(0, Math.floor(Math.min(...xs))), x1: Math.min(G.w, Math.ceil(Math.max(...xs))), y0: Math.max(0, Math.floor(Math.min(...ys))), y1: Math.min(G.h, Math.ceil(Math.max(...ys))) };
  if (kasten.x1 <= kasten.x0 || kasten.y1 <= kasten.y0) return b.ebene();
  b.uebermale({ abstand: M.br * 1.8, l: M.l * kl, b: M.br * kl, winkel: () => G.winkel, dreh: 0.2, seed: q.s + n, deck: 0.55, ton: 0.1, sperre: true, var: 0.14, trocken: 0.75, kr: 0.2, ...kasten });
  b.uebermale({ abstand: M.br * 1.6, l: M.l * 0.5 * kl, b: M.br * 0.45 * kl, winkel: () => G.winkel + (f.o ? f.v * 0.5 : 0), dreh: 0.4, seed: q.s + n + 9, deck: 0.4, ton: 0.16, sperre: true, var: 0.16, trocken: 0.8, kr: 0.3, ...kasten });
  return b.ebene();
}

/** Im Innern: Rückkanten als blasse Linien, schräge Schleier, wenige helle Fäden. */
function innen(G: Geruest, m: Tonbild, M: Malweise, d3: number): void {
  const { q, P } = G, r = zufall(q.s * 53 + 7), br = q.b, menge = Math.round(klemme((q.h * br) / 14000, 1, 6)), kl = Math.min(1, br / 60 + 0.25), w = (t: number): RGB => [klemme(t * M.hell), 0.5, d3];
  for (let i = 0; i < 2 && br > 24; i++) {
    const u = -0.55 + r() * 1.1, a = P(u, 0.02), b = P(u, 0.45), c = P(u * G.zu * 0.96, 0.9 - G.rel);
    m.zug([[a[0], a[1], 0.3], [b[0], b[1], 0.8], [c[0], c[1], 0.4]], () => w(0.5), 0.26, true);
  }
  for (let i = 0; i < menge * 2; i++) {
    const v0 = 0.05 + r() * 0.72, u0 = -0.8 + r() * 1.1, breit = 0.25 + r() * 0.5, st = ((r() - 0.5) * 2.2 * br) / q.h, dv = ((0.1 + r() * 0.5) * br) / q.h, t = 0.5 + r() * 0.3, e = Math.min(0.85, u0 + breit);
    flaeche(m, [P(u0, v0), P(e, v0 + st), P(Math.min(0.85, u0 + breit * 0.86), v0 + st + dv), P(u0 + 0.06, v0 + dv * 0.7)], () => w(t), 0.05 + 0.1 * r());
  }
  for (let i = 0; i < menge * 5; i++) {
    const v = r() * 0.85, [x, y] = P((r() - 0.5) * 1.6, v);
    m.strich(x, y, G.winkel + (r() - 0.5) * 0.06, M.l * (0.6 + 1.2 * r()) * kl, M.br * (0.12 + 0.22 * r()) * kl, w(0.4 + 0.35 * r()), 0.16 + 0.2 * r(), i, { form: 1, sperre: true, var: 0.1 });
  }
}

/** Eine Kante: halbe Breite, Ton, Deckkraft, Normale; `dunkel` = Abstand des dunklen Zugs daneben. */
interface Kante { w: number; t: number; al: number; nx: number; dunkel: number }

/** Unterbrochene helle Züge; Kanten mit Normale ±1 leuchten nur auf der Lichtseite. */
function kante(G: Geruest, m: Tonbild, [a, e]: [P2, P2], o: Kante, M: Malweise, d3: number): void {
  const L = Math.hypot(e[0] - a[0], e[1] - a[1]), T = Math.max(3, Math.round(L / 46)), nx = -(e[1] - a[1]) / L, ny = (e[0] - a[0]) / L, s = G.q.s, dk = o.dunkel;
  if (L < 1) return;
  if (dk) m.zug([[a[0] + nx * dk, a[1] + ny * dk, o.w * 0.7], [e[0] + nx * dk, e[1] + ny * dk, o.w * 0.5]], () => [0, 0.5, 0], 0.3, true);
  for (let i = 0; i < T; i++) {
    const k0 = i / T, k1 = Math.min(1, (i + 1.2) / T), st = 0.3 + 0.7 * hash2(s * 7 + i, Math.round(a[0] + e[1]), 5), wackel = hash2(i, s, 6) - 0.5;
    const pt = (k: number, g: number): [number, number, number] => [mix(a[0], e[0], k) + nx * wackel * 0.5, mix(a[1], e[1], k) + ny * wackel * 0.5, o.w * g];
    m.zug([pt(k0, 0.25), pt((k0 + k1) / 2, 0.4 + 0.5 * st), pt(k1, 0.2)], () => [klemme(o.t * (0.8 + 0.2 * st)), pm(o.nx * (M.flach ?? 1)), d3], klemme(o.al * st * M.saum), true);
  }
}

function kanten(G: Geruest, m: Tonbild, M: Malweise, d3: number): void {
  const { P, S, spitze, e, schmal } = G, un = -0.03, B = klemme(G.q.b / 75, 0.42, 1.5);
  const zieh = (a: P2, b: P2, w: number, t: number, al: number, nx: number, dunkel = 0) => kante(G, m, [a, b], { w: w * B, t, al, nx, dunkel: dunkel * B }, M, d3);
  zieh(P(e[0], un), S[1], 0.9, 0.52, 0.55, -0.4, 1.6);
  if (!schmal) zieh(P(e[1], un), S[2], 0.9, 0.55, 0.6, 0.4, -1.6);
  zieh(P(-1, un), S[0], 1.2, 0.5, 0.8, -1);
  zieh(P(1, un), S[3], 1.2, 0.5, 0.8, 1);
  zieh(S[0], spitze, 1.2, 0.62, 0.85, -1);
  zieh(S[3], spitze, 1.2, 0.62, 0.85, 1);
  zieh(S[1], spitze, 1, 0.78, 0.8, -0.3, 1.3);
  if (!schmal) zieh(S[2], spitze, 1, 0.78, 0.8, 0.3, -1.3);
  zieh(S[0], S[1], 0.8, 0.58, 0.6, -0.8);
  if (!schmal) zieh(S[1], S[2], 0.8, 0.7, 0.7, 0);
  zieh(S[2], S[3], 0.8, 0.58, 0.6, 0.8);
}

const satt = (c: RGB): RGB => [c[0] ** 1.8, c[1] ** 1.8, c[2] ** 1.8];

/** Licht im Innern an einer Stelle: gewundener Schein, dazu schmale grüne und rosige Reflexe quer durch den Stein. */
function innenlicht(G: Geruest, x: number, y: number, ton: number): RGB {
  const { q } = G, [u, v] = G.lage(x, y), sd = q.s * 7.3, br = q.b, wx = x + G.X0, wy = y + G.Y0, n = u < G.e[0] ? 0 : u < G.e[1] ? 1 : 2, glut = q.glut ?? 0;
  const ir = fbm((v * q.h) / 150 + u * 0.5 + sd, n * 1.3, 3, q.s + 21), a = ton * (0.35 + glut), gr = 0.2 * glatt(0.6, 0.76, ir) * a, ro = 0.2 * glatt(0.38, 0.24, ir) * a, [G1, R1] = [satt(LICHT.gruen), satt(LICHT.rosa)];
  const k: RGB = [G1[0] * gr + R1[0] * ro, G1[1] * gr + R1[1] * ro, G1[2] * gr + R1[2] * ro];
  if (glut <= 0) return k;
  const w = (q.gv ?? 0.42) + 0.05 * (n - 1) + 0.12 * (fbm(u * 1.1 + sd, v * 4, 2, q.s + 2) - 0.5), fleck = 0.34 + 1.25 * klemme(fbm(wx / (br * 0.3 + 6) + n * 2, wy / (br * 0.42 + 8), 3, q.s + 3) * 1.6 - 0.35);
  const g = glut * Math.exp(-(((v - w) / (0.14 + 26 / q.h)) ** 2)) * fleck * (1 - 0.42 * u * u), farbe = q.gf ? mix3(LICHT.kern, satt(LICHT[q.gf]), 0.72) : LICHT.kern;
  for (let c = 0; c < 3; c++) k[c] += farbe[c] * g * 0.62 + LICHT.hell[c] * 0.375 * g * g;
  return k;
}

/** Setzt das fertige Prisma auf den Malgrund; was dahinter glüht, scheint nur noch schwach durch. */
function setze(z: Grund, G: Geruest, m: Bild, M: Malweise): void {
  for (const dx of z.lagen(G.X0, G.X0 + G.w)) for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) {
    const X = x + G.X0 + dx - z.ox, Y = y + G.Y0 - z.oy, i = (y * G.w + x) * 4, voll = m.d[i + 3];
    if (voll <= 0 || X < 0 || Y < 0 || X >= z.w || Y >= z.h) continue;
    const [u, v] = G.lage(x, y), oben = glatt(1 - G.rel * 1.6, 1, v), deck = klemme(1 - M.durch * (0.5 + 0.7 * oben) * (0.6 + 0.8 * fbm(u * 5 + G.q.s, v * 3, 2, G.q.s + 31)));
    const a = voll * deck, r = 1 - a, k = (Y * z.w + X) * 4, g = innenlicht(G, x, y, m.d[i] / voll);
    for (let c = 0; c < 3; c++) {
      z.ton.d[k + c] = m.d[i + c] * deck + z.ton.d[k + c] * r;
      z.glut.d[k + c] = g[c] * voll + z.glut.d[k + c] * (1 - 0.8 * a);
    }
    z.ton.d[k + 3] = a + z.ton.d[k + 3] * r;
  }
}

/** Legt eine fertige Fläche auf den gemeinsamen Malgrund des Prismas. */
function sammle(m: Tonbild, b: Bild): void {
  for (let i = 0; i < b.d.length; i += 4) {
    const a = b.d[i + 3], r = 1 - a;
    if (a <= 0) continue;
    m.ton.d[i] = b.d[i] + m.ton.d[i] * r;
    for (const c of [1, 2]) m.rest.d[i + c] = b.d[i + c] + m.rest.d[i + c] * r;
    m.ton.d[i + 3] = m.rest.d[i + 3] = a + m.ton.d[i + 3] * r;
  }
}

/** Malt ein Prisma auf den Grund. */
export function prisma(z: Grund, q: Prisma, M: Malweise): void {
  const G = geruest(q), m = new Tonbild(G.w, G.h), mitte = G.P(0, 0.5), d3 = wert3(M, mitte[0] + G.X0, mitte[1] + G.Y0);
  G.flaechen.forEach((f, n) => sammle(m, maleFlaeche(G, f, n, M)));
  innen(G, m, M, d3);
  kanten(G, m, M, d3);
  setze(z, G, m.ebene(), M);
  if (q.stern) for (const dx of z.lagen(G.X0, G.X0 + G.w)) funkeln(z.glut, G.spitze[0] + G.X0 + dx - z.ox, G.spitze[1] + G.Y0 - z.oy, q.stern, hash2(q.s, 3) - 0.5);
}

/** Malt eine Liste von hinten nach vorn: hohe zuerst, Hängendes vor Stehendem. */
export function prismen(z: Grund, liste: readonly Prisma[], M: Malweise): void {
  for (const q of [...liste].sort((a, b) => b.h * (b.hang ? 2 : 1) - a.h * (a.hang ? 2 : 1))) prisma(z, q, M);
}

/** Büschel hängender Kristalle: der längste in der Mitte, nach außen kürzer und schräger. */
export function bueschel(x: number, y: number, n: number, l: number, b: number, s: number, f = 0.4, o: Partial<Prisma> = {}): Prisma[] {
  const r = zufall(s * 31);
  return Array.from({ length: n }, (_v, i) => {
    const u = (n > 1 ? (i / (n - 1) - 0.5) * 2 : 0) + (r() - 0.5) * 0.4;
    return p(x + u * b * n * 0.3, y, l * (1 - 0.5 * Math.min(1, Math.abs(u))) * (0.62 + 0.55 * r()), b * (0.55 + 0.75 * r()), u * f + (r() - 0.5) * 0.12, s + i, { hang: true, zu: 0.7, ...o });
  });
}
