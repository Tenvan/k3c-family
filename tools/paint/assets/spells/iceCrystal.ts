// Eiskristall aus vier gewölbten Flächen mit Lichtkanten vom Mond, dazu Sprünge und das Bersten in kantige Stücke.
// Gemalt wird durchscheinend: Die Deckkraft ist die Dichte des Eises, dahinter bleibt die Landschaft zu sehen.
import { Bild, fbm, glatt, hash2, hex, klemme, mix, reihe, strich, zufall, zug, type RGB } from '../../core';

/** Eisreihe dunkel nach hell, nie Violett. */
export const EIS = ['#0d3048', '#1f6a86', '#4db4c4', '#a8e4ea', '#f4feff'].map(hex);

type P2 = [number, number];
/** Fuß (x, y) im Blatt, Höhe, Breite, Neigung; `klar` 0..1 lässt mehr durchscheinen; `hell` 0..1 = Mondseite. */
export interface Kristall { x: number; y: number; h: number; b: number; neig: number; seed: number; klar?: number; hell?: number }

/** Bildpunkt aus Kristallkoordinaten: u quer (−0,5..0,5), v von Fuß (0) bis Spitze (1). */
const lage = (k: Kristall, wuchs = 1) => {
  const h = k.h * wuchs, b = k.b * Math.min(1, 0.45 + 0.55 * wuchs), c = Math.cos(k.neig), s = Math.sin(k.neig);
  return (u: number, v: number): P2 => [k.x + u * b * c + v * h * s, k.y + u * b * s * 0.5 - v * h * c];
};

function decke(z: Bild, x: number, y: number, c: RGB, a: number): void {
  const i = (y * z.w + x) * 4, r = 1 - a;
  for (let n = 0; n < 3; n++) z.d[i + n] = c[n] * a + z.d[i + n] * r;
  z.d[i + 3] = a + z.d[i + 3] * r;
}

/** Konvexe Fläche mit weichem Rand; `f` liefert Farbe und Dichte. */
function flaeche(z: Bild, p: P2[], f: (x: number, y: number) => [RGB, number]): void {
  const gegen = (i: number) => p[(i + 1) % p.length], inhalt = p.reduce((s, [x, y], i) => s + x * gegen(i)[1] - gegen(i)[0] * y, 0), sinn = Math.sign(inhalt);
  if (Math.abs(inhalt) < 0.6) return;
  const kanten = p.map((q, i) => ({ q, r: gegen(i), l: Math.hypot(gegen(i)[0] - q[0], gegen(i)[1] - q[1]) })).filter((k) => k.l > 1e-4).map(({ q, r, l }) => [(-(r[1] - q[1]) / l) * sinn, ((r[0] - q[0]) / l) * sinn, q[0], q[1]]);
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(z.h - 1, Math.max(...ys)); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(z.w - 1, Math.max(...xs)); x++) {
    let m = 1;
    for (const k of kanten) m = Math.min(m, (x + 0.5 - k[2]) * k[0] + (y + 0.5 - k[3]) * k[1] + 0.5);
    if (m <= 0) continue;
    const [c, a] = f(x, y);
    decke(z, x, y, c, m * a);
  }
}

/** Farbe und Dichte des Eises: hell zur Spitze, streifig, mit Licht von innen. */
function eiston(k: Kristall, h: number, b: number, licht: number) {
  const c = Math.cos(k.neig), s = Math.sin(k.neig), klar = k.klar ?? 0;
  return (grund: number) => (x: number, y: number): [RGB, number] => {
    const dx = x - k.x, dy = k.y - y, v = klemme((dx * s + dy * c) / h), u = (dx * c - dy * s) / b, streif = fbm(u * 5 + k.seed + 30, v * 2.2 + u * 1.5 + 30, 3, k.seed) - 0.5;
    const t = klemme(grund - 0.06 + v * 0.34 + streif * 0.8 + licht * 0.35 * (1 - v * 0.5));
    return [reihe(EIS, t), (0.58 + 0.32 * t) * (1 - 0.5 * klar)];
  };
}

/** Malt einen Kristall; `wuchs` 0..1 (Überschwingen erlaubt), `riss` 0..1 Sprünge, `licht` = Glut im Eis. */
export function maleKristall(z: Bild, k: Kristall, wuchs = 1, riss = 0, licht = 0.1): void {
  if (wuchs <= 0.02) return;
  const H = (i: number) => hash2(k.seed, i, 77), P = lage(k, wuchs), hell = k.hell ?? 0.6, h = k.h * wuchs, b = k.b * Math.min(1, 0.45 + 0.55 * wuchs), ton = eiston(k, h, b, licht);
  const grat = 0.02 + (H(1) - 0.5) * 0.3, sl = 0.62 + H(2) * 0.14, sr = 0.6 + H(3) * 0.16, mitte = klemme(Math.min(sl, sr) - 0.05 - H(5) * 0.08);
  const BL = P(-0.42, -0.06), BR = P(0.42, -0.06), BG = P(grat, -0.1), SL = P(-0.52, sl), SR = P(0.52, sr), SG = P(grat * 0.8, mitte), SPITZE = P((H(4) - 0.5) * 0.4, 1);
  flaeche(z, [BL, BG, SG, SL], ton(0.2 + 0.24 * (1 - hell)));
  flaeche(z, [BG, BR, SR, SG], ton(0.22 + 0.34 * hell));
  flaeche(z, [SL, SG, SPITZE], ton(0.3 + 0.16 * (1 - hell)));
  flaeche(z, [SG, SR, SPITZE], ton(0.38 + 0.36 * hell));
  zuege(z, k, P, { h, b, grat, hell });
  const kante = (a: P2, q: P2, br: number, f: number, al: number) => zug(z, [[a[0], a[1], br * 0.5], [mix(a[0], q[0], 0.55), mix(a[1], q[1], 0.55), br], [q[0], q[1], br * 0.45]], () => reihe(EIS, f), al);
  kante(BG, SG, 0.6, 0.72, 0.5);
  kante(SG, SPITZE, 0.9, 1, 0.9);
  kante(SR, SPITZE, 1.05, 1, 0.6 + 0.4 * hell);
  kante(SL, SPITZE, 0.9, 0.95, 0.8);
  kante(BR, SR, 0.8, 0.85, 0.3 + 0.5 * hell);
  kante(BL, SL, 0.7, 0.75, 0.45);
  kante(SG, SR, 0.5, 0.85, 0.5);
  kante(SG, SL, 0.5, 0.75, 0.4);
  if (riss > 0) spruenge(z, k, P, riss);
}

/** Pinselzüge entlang der Achse, damit keine Fläche glatt steht. */
function zuege(z: Bild, k: Kristall, P: (u: number, v: number) => P2, o: { h: number; b: number; grat: number; hell: number }): void {
  const H = (i: number) => hash2(k.seed, i, 77), achse = Math.atan2(-Math.cos(k.neig), Math.sin(k.neig)), n = Math.round(9 + (k.b * k.h) / 900);
  for (let i = 0; i < n; i++) {
    const u = -0.38 + 0.76 * H(20 + i), [x, y] = P(u, 0.1 + 0.55 * H(40 + i));
    strich(z, x, y, achse + (H(300 + i) - 0.5) * 0.12, o.h * (0.08 + 0.12 * H(60 + i)), 0.8 + Math.min(34, o.b) * 0.05 * H(80 + i), reihe(EIS, (u > o.grat ? o.hell : 1 - o.hell) * 0.4 + 0.35 + 0.3 * H(90 + i)), 0.34 - 0.14 * (k.klar ?? 0), i, { form: 1, var: 0.2 });
  }
}

/** Gezackte Sprünge, die vom Fuß aus nach oben laufen. */
function spruenge(z: Bild, k: Kristall, P: (u: number, v: number) => P2, riss: number): void {
  const H = (i: number) => hash2(k.seed, i, 78), aeste = 4 + Math.round(k.b / 24), n = 2 + Math.round(6 * riss);
  for (let i = 0; i < aeste; i++) {
    let u = -0.36 + 0.72 * H(140 + i), v = 0.04 + 0.4 * H(150 + i);
    const p: [number, number, number][] = [];
    for (let j = 0; j <= n; j++) {
      const [x, y] = P(u, v);
      p.push([x, y, 0.75 * (1 - j / (n + 1)) + 0.15]);
      u = klemme(u + (H(200 + i * 9 + j) - 0.5) * 0.4, -0.42, 0.42);
      v = klemme(v + (H(260 + i * 9 + j) - 0.2) * 0.14, 0, 0.8);
    }
    zug(z, p, () => EIS[4], klemme(riss * 0.95));
  }
}

// ---------- Bersten ----------
interface Stueck { nr: number; x: number; y: number; r: number }
export interface Bruch { bild: Bild; fx: number; fy: number; stuecke: Stueck[]; nr: Int16Array; k: Kristall }

/** Zerlegt den gemalten Kristall in kantige Stücke: Zellen um Streupunkte, entlang der Achse gestreckt. */
export function zerlege(k: Kristall): Bruch {
  const s = Math.sin(k.neig), c = Math.cos(k.neig), w = Math.ceil(k.b * 1.2 + Math.abs(s) * k.h + 16), h = Math.ceil(k.h * 1.02 * c + k.b * 0.35 + 16), fx = Math.round(k.b * 0.6 + 8 + Math.max(0, -s) * k.h), fy = Math.round(h - k.b * 0.25 - 8);
  const eigen = { ...k, x: fx, y: fy }, bild = new Bild(w, h), P = lage(eigen), z = zufall(k.seed * 5 + 3), keime = Array.from({ length: Math.round(7 + (k.h * k.b) / 260) }, () => P((z() * 2 - 1) * 0.43, z() * 0.98));
  maleKristall(bild, eigen, 1, 0.6, 0.35);
  const nr = new Int16Array(w * h).fill(-1), stuecke = keime.map(([x, y], i): Stueck => ({ nr: i, x, y, r: 0 }));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (bild.d[(y * w + x) * 4 + 3] < 0.1) continue;
    let nah = 1e9;
    for (const q of stuecke) {
      const dx = x - q.x, dy = y - q.y, d = Math.abs(dx * s - dy * c) * 0.55 + Math.abs(dx * c + dy * s);
      if (d >= nah) continue;
      nah = d;
      nr[y * w + x] = q.nr;
    }
    const q = stuecke[nr[y * w + x]];
    q.r = Math.max(q.r, Math.hypot(x - q.x, y - q.y));
  }
  return { bild, fx, fy, stuecke: stuecke.filter((q) => q.r > 1), nr, k };
}

const FALL = 380, DAUER = 1.15;

/** Die Stücke fliegen auseinander, drehen sich, fallen und schmelzen im Gras; `t` = Sekunden seit dem Bruch. */
export function berste(z: Bild, b: Bruch, t: number): void {
  if (t <= 0 || t > DAUER) return;
  for (const q of b.stuecke) {
    const H = (j: number) => hash2(b.k.seed * 31 + q.nr, j, 9), dx = q.x - b.fx, dy = q.y - b.fy, vx = (dx / b.k.b) * 85 + (H(3) - 0.45) * 105, vy = -60 * H(4) - 62 * klemme(-dy / b.k.h), boden = 3 + H(5) * 9;
    const land = (-vy + Math.sqrt(vy * vy + 4 * FALL * Math.max(0, boden - dy))) / (2 * FALL), liegt = t > land, tt = Math.min(t, land), rest = (1 - 0.25 * klemme(t)) * (1 - glatt(0.45, 1.12, t));
    if (rest < 0.08) continue;
    const x = b.k.x + dx + vx * tt + (liegt ? vx * 0.12 * (1 - Math.exp(-(t - land) * 8)) : 0), y = b.k.y + (liegt ? boden : dy + vy * t + FALL * t * t);
    setzeStueck(z, b, q, { x, y, dreh: tt * (H(8) - 0.5) * 11, gross: rest, flach: liegt ? 0.7 : 1, deck: 1 - glatt(0.7, 1.13, t), blitz: 0.35 * klemme(Math.sin(t * 17 + q.nr * 2.1)) * (1 - t * 0.6) });
  }
}

function setzeStueck(z: Bild, b: Bruch, q: Stueck, o: { x: number; y: number; dreh: number; gross: number; flach: number; deck: number; blitz: number }): void {
  const c = Math.cos(o.dreh), s = Math.sin(o.dreh), R = q.r * o.gross + 1, { w, h, d } = b.bild;
  for (let Y = Math.max(0, Math.floor(o.y - R)); Y <= Math.min(z.h - 1, o.y + R); Y++) for (let X = Math.max(0, Math.floor(o.x - R)); X <= Math.min(z.w - 1, o.x + R); X++) {
    const f: RGB = [0, 0, 0];
    let al = 0;
    // Vier Teilproben, sonst flimmern die Bruchkanten
    for (let p = 0; p < 4; p++) {
      const u = (X + 0.25 + (p & 1) * 0.5 - o.x) / o.gross, v = (Y + 0.25 + (p >> 1) * 0.5 - o.y) / (o.gross * o.flach), sx = Math.floor(q.x + u * c + v * s), sy = Math.floor(q.y - u * s + v * c), k = sy * w + sx;
      if (sx < 1 || sy < 1 || sx >= w || sy >= h || b.nr[k] !== q.nr) continue;
      const rand = b.nr[k - 1] !== q.nr || b.nr[k - w] !== q.nr ? 0.5 : 0, a = d[k * 4 + 3];
      for (let n = 0; n < 3; n++) f[n] += (d[k * 4 + n] * (1 - rand) + EIS[4][n] * a * rand + o.blitz * a) * 0.25;
      al += a * 0.25;
    }
    if (al > 0.01) decke(z, X, Y, [f[0] / al, f[1] / al, f[2] / al], Math.min(1, al * 1.15) * o.deck);
  }
}
