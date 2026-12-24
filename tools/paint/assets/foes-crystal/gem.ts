// Malt Kristallkörper: jede Facette mit eigener Normale, Glasverlauf und Maserung, die am Stein hängt; blasse Rückkanten im Innern,
// gebrochene Lichtkanten von wechselnder Breite. Welche Fläche aufblitzt, entscheidet das Licht des Spiels.
import { fbm, glatt, hash2, hex, klemme, mix, mix3, reihe, weichmaske, type Maske, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import type { P2 } from '../foes/rig';
import { einheit, kreuzprodukt, minus, type Facette, type Kristall, type P3 } from './gemHull';

/** Farben eines Kristalls, dunkel nach hell, und das Licht seiner Kanten. */
export interface Stoff { reihe: RGB[]; kante: RGB; glanz: number }
/** Rauchkristall der Schattenbrut: Indigo mit eisblauen Kanten, von innen violett. */
export const RAUCH: Stoff = { reihe: ['#0c0e22', '#1f2549', '#414f83', '#7387bb', '#b4cbe9', '#edf8ff'].map(hex), kante: hex('#dcf2ff'), glanz: 0.7 };
/** Klingen und Hörner: heller, kälter, fast klar. */
export const KLAR: Stoff = { reihe: ['#142243', '#2f4d7c', '#6793bd', '#a4d0e4', '#dcf5fb', '#ffffff'].map(hex), kante: hex('#ffffff'), glanz: 1 };
/** Dunkles Blauglas der Ohrkristalle: setzt sich von der Klinge ab. */
export const BLAU: Stoff = { reihe: ['#0b1636', '#17305f', '#2a558f', '#4f86b8', '#93c4e2', '#dff4ff'].map(hex), kante: hex('#bfe6ff'), glanz: 0.6 };
/** Schneide: kühles Weiß mit violettem Rand. */
export const SCHNEIDE: Stoff = { reihe: ['#8f95cc', '#b9c4e6', '#d8e4f5', '#ecf5fd', '#f8fcff', '#ffffff'].map(hex), kante: hex('#b06cf0'), glanz: 0.85 };
const VIOLETT = hex('#8d4bb4');

/** Lage: Ort der Mitte, Drehung in der Bildebene in Grad, `roll` um die eigene Achse, `kipp` aus der Bildebene, Maßstab längs und quer. */
export interface Lage {
  ort: P2; w: number; roll?: number; kipp?: number; lang?: number; dick?: number;
  /** Helligkeit und Lichtanteil (ferne Glieder dunkler), Schatten auf Nachbarn, violetter Kern an dieser Stelle. */
  hell?: number; lk?: number; ao?: number; kern?: { ort: P2; r: number; k: number };
}

type Ecke = P3;
const GRAD = Math.PI / 180;
/** Dreht und setzt einen Punkt des Kristalls ins Bild; z zeigt zum Betrachter. */
export function abbild(l: Lage): (p: P3) => Ecke {
  const [cr, sr, ck, sk, cw, sw] = [l.roll ?? 0, l.kipp ?? 0, l.w].flatMap((g) => [Math.cos(g * GRAD), Math.sin(g * GRAD)]), a = l.lang ?? 1, d = l.dick ?? 1;
  return ([x0, y0, z0]) => {
    const x1 = x0 * a, y1 = (y0 * cr - z0 * sr) * d, z1 = (y0 * sr + z0 * cr) * d, x2 = x1 * ck - z1 * sk, z2 = x1 * sk + z1 * ck;
    return [l.ort[0] + x2 * cw - y1 * sw, l.ort[1] + x2 * sw + y1 * cw, z2];
  };
}

/** Umriss: konvexe Hülle der Ecken im Bild. */
function umriss(e: Ecke[]): P2[] {
  const p = e.map(([x, y]): P2 => [x, y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const halb = (q: P2[]) => {
    const o: P2[] = [];
    for (const c of q) {
      while (o.length > 1) {
        const a = o[o.length - 2], b = o[o.length - 1];
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break;
        o.pop();
      }
      o.push(c);
    }
    return o.slice(0, -1);
  };
  return [...halb(p), ...halb([...p].reverse())];
}

/** Dunkelt ab, was unter der neuen Form liegt. */
function schatte(b: Fellblatt, m: Maske, k: number, r: number): void {
  const B = weichmaske(m, r * b.S);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const j = y * m.w + x, i = (y + m.y0) * b.w + x + m.x0;
    if (B[j] < 0.01 || b.a[i] <= 0) continue;
    const f = 1 - k * Math.min(1, B[j] * 1.7) * (1 - m.d[j]);
    for (let c = 0; c < 3; c++) b.alb[i * 3 + c] *= f;
    b.lk[i] *= f;
  }
}

/** Legt einen Punkt deckend auf: Farbe, Normale, Lichtanteil, Glanz, Schärfe. */
function lege(b: Fellblatt, i: number, a: number, f: RGB, [nx, ny]: P2, [lk, gl]: P2): void {
  const r = 1 - a;
  for (let c = 0; c < 3; c++) b.alb[i * 3 + c] = f[c] * a + b.alb[i * 3 + c] * r;
  b.nx[i] = nx * a + b.nx[i] * r;
  b.ny[i] = ny * a + b.ny[i] * r;
  b.lk[i] = lk * a + b.lk[i] * r;
  b.gl[i] = gl * a + b.gl[i] * r;
  b.fein[i] = 0.62 * a + b.fein[i] * r;
  b.a[i] = a + b.a[i] * r;
}

/** Halbebenen eines konvexen Vielecks in Blattpunkten: Abstand nach innen. */
function raender(q: P2[]): [number, number, number][] {
  let F = 0;
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length];
    F += a[0] * b[1] - b[0] * a[1];
  });
  return q.map((a, i): [number, number, number] => {
    const c = q[(i + 1) % q.length], l = (Math.hypot(c[0] - a[0], c[1] - a[1]) || 1) * Math.sign(F || 1), nx = -(c[1] - a[1]) / l, ny = (c[0] - a[0]) / l;
    return [nx, ny, -(a[0] * nx + a[1] * ny)];
  });
}

/** Ton in der Fläche 0..1: Verlauf wie in Glas, Schlieren längs der Achse, eine gespiegelte Kante quer hindurch. */
function glaston(f: Facette, seed: number, p: number, q: number): number {
  const R = f.weit, s = seed * 3.7 + f.nr * 1.9, w = f.ton * 6.283, lauf = (p * Math.cos(w) + q * Math.sin(w)) / R;
  const schliere = fbm(p / (R * 0.9) + s, q / (R * 0.13) + s, 3, seed) - 0.5, wolke = fbm(p / (R * 0.5) + 20, q / (R * 0.5) + s, 2, seed + 5) - 0.5;
  const t = (p * Math.cos(w * 2.7) + q * Math.sin(w * 2.7)) / R - 0.35 + f.ton * 0.5, spiegel = glatt(-0.02, 0.04, t) * (f.ton > 0.35 ? 0.13 : -0.07);
  return 0.17 * lauf + 0.24 * schliere + 0.2 * wolke + spiegel;
}

interface Bau { b: Fellblatt; k: Kristall; l: Lage; o: Stoff; e: Ecke[]; n: P3[]; sicht: boolean[] }

function maleFacette(z: Bau, nr: number): void {
  const { b, k, l, o, e } = z, f = k.flaechen[nr], n = z.n[nr], A = abbild(l), S = b.S, inBlatt = ([x, y]: P2 | Ecke): P2 => [(x - b.ox) * S, (y - b.oy) * S];
  const m = inBlatt(A(f.mitte)), hin = (v: P3) => inBlatt(A([f.mitte[0] + v[0], f.mitte[1] + v[1], f.mitte[2] + v[2]])), U = hin(f.u), V = hin(f.v), a = U[0] - m[0], c = U[1] - m[1], d = V[0] - m[0], g = V[1] - m[1], det = a * g - c * d;
  if (Math.abs(det) < 1e-4 * S * S) return;
  const q = f.ecken.map((i) => inBlatt(e[i])), r = raender(q), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), hell = l.hell ?? 1, win = Math.atan2(c, a);
  // Oben liegende Flächen tragen das helle Glas, untere sinken ins Dunkle; dazu der eigene Ton der Fläche
  const grund = 0.13 + 0.44 * f.ton + 0.2 * klemme(-n[1] * 0.8 + n[0] * 0.25, -1, 1) + 0.05 * n[2], N: P2 = [klemme(n[0] * 1.12, -1, 1), klemme(n[1] * 1.12, -1, 1)], spiegel = o.glanz * (0.45 + 0.9 * f.ton);
  for (let y = Math.max(0, Math.floor(Math.min(...ys)) - 1); y <= Math.min(b.h - 1, Math.max(...ys) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs)) - 1); x <= Math.min(b.w - 1, Math.max(...xs) + 1); x++) {
    let deck = 1;
    for (const h of r) deck = Math.min(deck, (x + 0.5) * h[0] + (y + 0.5) * h[1] + h[2] + 1);
    if (deck <= 0) continue;
    const dx = x + 0.5 - m[0], dy = y + 0.5 - m[1], t = klemme(grund + glaston(f, k.seed, (dx * g - dy * d) / det, (dy * a - dx * c) / det), 0.02, 0.97), i = y * b.w + x;
    let ton = reihe(o.reihe, t);
    if (l.kern) {
      const s = l.kern.k * klemme(1 - Math.hypot(x / S + b.ox - l.kern.ort[0], y / S + b.oy - l.kern.ort[1]) / l.kern.r) ** 1.4;
      ton = mix3(ton, mix3(VIOLETT, ton, 0.35), s);
    }
    lege(b, i, klemme(deck), [ton[0] * hell, ton[1] * hell, ton[2] * hell], N, [l.lk ?? 1, spiegel]);
    if (deck > 0.5) b.dir[i] = win;
  }
}

/** Gebrochene Kante: an einer Stelle breit, zu den Enden haarfein; nach oben hell, nach unten dunkel. */
function maleKante(z: Bau, nr: number, breit: number): void {
  const { b, k, o, e } = z, t = k.kanten[nr], [vf, vg] = [z.sicht[t.f], z.sicht[t.g]];
  if (!vf && !vg) return;
  const n = einheit([z.n[t.f][0] + z.n[t.g][0], z.n[t.f][1] + z.n[t.g][1], 0.001]), knick = 1 - Math.max(0, z.n[t.f][0] * z.n[t.g][0] + z.n[t.f][1] * z.n[t.g][1] + z.n[t.f][2] * z.n[t.g][2]);
  const zufallswert = hash2(nr, k.seed, 9), rand = vf !== vg, auf = klemme(0.5 - 0.55 * n[1] + 0.2 * n[0]), licht = auf * (rand ? 1 : 0.8) + (zufallswert - 0.5) * 0.5, st = klemme(knick * 4.5) * licht * (z.l.lk ?? 1), L = Math.hypot(e[t.a][0] - e[t.b][0], e[t.a][1] - e[t.b][1]);
  const w = Math.min(breit * (0.55 + 0.8 * zufallswert), L * 0.12), an = 0.25 + 0.5 * hash2(nr, k.seed, 11), m: P2 = [mix(e[t.a][0], e[t.b][0], an), mix(e[t.a][1], e[t.b][1], an)], zug = (s: number): [number, number, number][] => [[e[t.a][0], e[t.a][1], w * 0.25 * s], [m[0], m[1], w * s], [e[t.b][0], e[t.b][1], w * 0.2 * s]];
  if (st > 0.16) b.haar(zug(1), o.kante, o.kante, { deck: klemme(st * 1.25), n: [n[0] * 0.8, n[1] * 0.8], glanz: o.glanz * 1.2, fein: 0.9, lk: z.l.lk ?? 1 });
  else if (!rand) b.haar(zug(0.8), o.reihe[0], o.reihe[0], { deck: 0.55, nk: 0.2, fein: 0.7, lk: z.l.lk ?? 1 });
}

/** Rückkanten: blass durch den Stein hindurch gesehen. */
function rueckkanten(z: Bau, breit: number): void {
  const { b, k, o, e } = z;
  k.kanten.forEach((t, nr) => {
    if (z.sicht[t.f] || z.sicht[t.g] || hash2(nr, k.seed, 13) < 0.35) return;
    b.haar([[e[t.a][0], e[t.a][1], breit * 0.2], [(e[t.a][0] + e[t.b][0]) / 2, (e[t.a][1] + e[t.b][1]) / 2, breit * 0.45], [e[t.b][0], e[t.b][1], breit * 0.2]], o.reihe[4], o.reihe[3], { deck: 0.3 * (z.l.hell ?? 1), nk: 0, fein: 0.5 });
  });
}

/** Setzt einen Kristall aufs Blatt; `breit` = halbe Breite seiner stärksten Lichtkante in Einheiten. */
export function setze(b: Fellblatt, k: Kristall, l: Lage, o: Stoff = RAUCH, breit = 8): void {
  const e = k.ecken.map(abbild(l)), n = k.flaechen.map((f) => {
    const [a, c, d] = f.ecken.map((i) => e[i]);
    return einheit(kreuzprodukt(minus(c, a), minus(d, a)));
  });
  const m = b.maske(umriss(e), 34 * b.S * 3), z: Bau = { b, k, l, o, e, n, sicht: n.map((q) => q[2] > 0.02) };
  schatte(b, m, l.ao ?? 0.55, 22);
  k.flaechen.forEach((_f, i) => z.sicht[i] && maleFacette(z, i));
  rueckkanten(z, breit);
  k.kanten.forEach((_t, i) => maleKante(z, i, breit));
  b.letzte = m;
}

/** Lage eines Glieds von a nach e; der Kristall ist längs von 0 bis 1000 gebaut. */
export function zwischenlage(a: P2, e: P2, dick = 1): Pick<Lage, 'ort' | 'w' | 'lang' | 'dick'> {
  return { ort: a, w: Math.atan2(e[1] - a[1], e[0] - a[0]) / GRAD, lang: Math.hypot(e[0] - a[0], e[1] - a[1]) / 1000, dick };
}
