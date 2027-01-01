// Bäume für die Gegenden der Oberfläche: Stämme mit reichem Geäst, kahle Kronen, Fichtenkronen und kleine Bäume der Ferne. Gemalt im
// Anteil `K` des vollen Maßstabs; der Fuß eines Stamms steht knapp unter der Gehlinie, die Mitte einer Krone ist ihr Ansatz.
import { fbm, klemme, zufall, type Ebenen } from '../../../core';
import { holz, rohr, type Knoten, type Rindenwert } from '../../landscape/bark';
import { ast as nadelast } from '../../landscape/conifers';
import type { Toenung } from '../../landscape/farTrees';
import { pm, Tonbild } from '../../landscape/toneImage';

/** Anteil des vollen Maßstabs und der zugehörige Maßstab. */
export const K = 0.7;
export const BAUM = { masstab: 45.3 * K } as const;
/** Höhe eines Stamms im Vorbild: vom Boden bis über den Bildrand. */
const HOCH = 692;

/** Ast mit Zweigen: Anfang, Richtung, Länge, halbe Dicke; `biegt` zieht ihn zur Senkrechten (-1 hinauf, 1 hinab). */
export function geaest(b: Tonbild, x: number, y: number, win: number, l: number, dick: number, seed: number, f: Rindenwert, o: { stufe?: number; biegt?: number; ton?: number } = {}): void {
  const { stufe = 2, biegt = -0.05, ton = 0.2 } = o, r = zufall(seed), n = Math.max(6, Math.round(l / 12)), p: Knoten[] = [];
  let w = win, X = x, Y = y;
  for (let i = 0; i <= n; i++) {
    p.push([X, Y, dick * (1 - i / n) ** 0.75 + 0.45]);
    w += (r() - 0.5) * 0.5 + biegt * Math.cos(w) * Math.sign(Math.cos(win) || 1);
    X += (Math.cos(w) * l) / n;
    Y += (Math.sin(w) * l) / n;
  }
  if (stufe) for (let k = 0, m = 3 + Math.floor(l / 60); k < m; k++) {
    const i = 1 + Math.floor((0.25 + 0.7 * ((k + r()) / m)) * (n - 1)), [ax, ay, ad] = p[i], lauf = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]);
    geaest(b, ax, ay, lauf + (k % 2 ? 1 : -1) * (0.45 + r() * 0.7), l * (0.3 + 0.28 * r()), ad * 0.62, seed + 17 + k * 13, f, { stufe: stufe - 1, biegt, ton });
  }
  rohr(b, p, ton, seed + 5, f);
}

/** Stamm: halbe Breite, Versatz der Spitze, Äste je Seite mit Höhe (0 Boden, 1 oben), Länge; Rinde. */
export interface Stamm { b: number; neig: number; seed: number; rinde: 'birke' | 'eiche' | 'kiefer'; moos?: number; aeste: readonly (readonly [t: number, seite: 1 | -1, lang: number])[]; krumm?: number }

export function stamm(q: Stamm): Ebenen {
  const h = Math.ceil(HOCH * K), weit = Math.ceil((Math.max(60, ...q.aeste.map((a) => a[2])) + Math.abs(q.neig) + q.b * 2) * K) + 20, b = new Tonbild(weit * 2, h + 24), r = zufall(q.seed);
  const birke = q.rinde === 'birke', ton = birke ? 0.7 : q.rinde === 'kiefer' ? 0.3 : 0.24, f = holz(q.moos ?? 0), n = 26;
  const lage = (t: number): Knoten => [weit + (q.neig * t ** 1.6 + (fbm(t * 3, q.seed, 2, q.seed) - 0.5) * (q.krumm ?? 30) * Math.min(1, t * 4)) * K, h - t * h, (q.b * (1 - 0.36 * t) + q.b * 0.75 * Math.exp(-t * 26)) * K];
  const P = Array.from({ length: n + 1 }, (_v, i) => lage(i / n));
  for (const [i, [t, s, l]] of q.aeste.entries()) {
    const [x, y, d] = lage(t);
    geaest(b, x, y, s > 0 ? -0.55 - 0.4 * r() : -Math.PI + 0.55 + 0.4 * r(), l * K, d * 0.5, q.seed + 40 + i * 31, f, { stufe: l > 90 ? 2 : 1, ton: birke ? 0.42 : ton });
  }
  // Wurzelanlauf
  for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, l = q.b * (0.9 + r()) * K; rohr(b, [[weit + s * q.b * 0.4 * K, h - q.b * 0.7 * K, q.b * 0.3 * K], [weit + s * (q.b * 0.8 * K + l * 0.4), h + 1, q.b * 0.16 * K], [weit + s * (q.b * K + l), h + 6, 0.8]], ton * 0.8, q.seed + i, f); }
  rohr(b, P, ton, q.seed + 3, f);
  if (birke) for (let i = 0; i < 120; i++) {
    const t = r() ** 1.2, [x, y, d] = lage(t), v = r() * 1.7 - 0.85, gross = r() < 0.14;
    b.strich(x + v * d, y, (r() - 0.5) * 0.24, d * (gross ? 0.62 : 0.2 + r() * 0.3), gross ? 2.6 : 0.8 + r(), [0.1 + r() * 0.1, pm(v), 0], 0.85, i, { form: 2, sperre: true, var: 0.1 });
  }
  return { farbe: b.ebene(), fx: weit, fy: h - 4 };
}

/** Kahle Krone: ein Wirrwarr aus Ästen, das vom Ansatz nach allen Seiten greift und unten überhängt. */
export function kahlkrone(q: { weit: number; n: number; dick: number; seed: number; moos?: number }): Ebenen {
  const w = Math.ceil(q.weit * K), b = new Tonbild(w * 2 + 60, Math.ceil(w * 1.5) + 40), r = zufall(q.seed), cx = b.w / 2, cy = b.h * 0.42;
  for (let i = 0; i < q.n; i++) {
    const s = i % 2 ? 1 : -1, u = (i + 0.5) / q.n, win = s > 0 ? -0.9 + 1.7 * u : Math.PI + 0.9 - 1.7 * u;
    geaest(b, cx + s * 4, cy - 30 + 50 * u, win, w * (0.72 + 0.28 * r()), q.dick * K * (0.7 + 0.5 * r()), q.seed + i * 37, holz(q.moos ?? 0), { biegt: 0.02, ton: 0.18 });
  }
  return { farbe: b.ebene(), fx: cx, fy: cy };
}

/** Unterer Teil einer hohen Fichte: Stockwerke hängender Äste, Art „laub“. */
export function fichtenkrone(q: { weit: number; stufen: number; seed: number }): Ebenen {
  const w = Math.ceil(q.weit * K), hoch = Math.ceil(q.stufen * 34 * K), b = new Tonbild(w * 2 + 50, hoch + Math.ceil(w * 0.5) + 60), r = zufall(q.seed), cx = b.w / 2;
  b.zug([[cx, 0, 9], [cx, hoch, 11]], () => [0.05, 0.5, 0.5]);
  for (let i = 0; i < q.stufen; i++) {
    const t = i / q.stufen, y = 20 + t * hoch;
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) nadelast(b, cx, y + r() * 20, s, w * (0.5 + 0.42 * t) * (0.7 + 0.35 * r()), 9.5, r);
    for (let k = 0; k < 9; k++) { const v = r() * 1.5 - 0.75; b.strich(cx + v * w * 0.42, y + r() * 24, 1.57 - v * 0.8, 11, 1.7, [klemme(0.06 + r() * 0.16), pm(v), pm(-0.2)], 0.95, i * 20 + k, { form: 1, var: 0.2 }); }
  }
  return { farbe: b.ebene(), fx: cx, fy: hoch * 0.42 };
}

/** Farbwert der Ferne mit festem Dunst; `ruhe` rückt die Töne zusammen. */
export const fern = (dunst: number, ruhe = 0.6, hell = 0): Toenung => (ton, licht) => [klemme(0.3 + (ton - 0.3) * ruhe + hell), pm(licht * ruhe), dunst];

/** Kahler oder heller Stamm der Ferne mit ein paar Zweigen. */
export function fernstamm(b: Tonbild, x: number, y: number, h: number, dick: number, ton: number, f: Toenung, seed: number, zweige = 8): void {
  const r = zufall(seed), neig = (r() - 0.5) * h * 0.12;
  b.zug([[x, y, dick], [x + neig * 0.5, y - h * 0.5, dick * 0.8], [x + neig, y - h, dick * 0.45]], () => f(ton, 0.2));
  for (let i = 0; i < zweige; i++) {
    const t = 0.3 + 0.65 * r(), s = i % 2 ? 1 : -1, l = h * (0.1 + 0.16 * r()) * (1.2 - t), X = x + neig * t, Y = y - h * t;
    b.zug([[X, Y, dick * 0.45], [X + s * l * 0.6, Y - l * 0.35, dick * 0.3], [X + s * l, Y - l * (0.5 + r() * 0.5), 0.35]], () => f(ton * 0.9, s * 0.3));
    b.zug([[X + s * l * 0.5, Y - l * 0.3, dick * 0.25], [X + s * l * (0.7 + r() * 0.3), Y - l * (0.9 + r() * 0.3), 0.3]], () => f(ton * 0.9, s * 0.3));
  }
}

/** Nur das Geäst eines Stamms: Es liegt hinter einem vorhandenen Stamm und gibt ihm mehr Äste. */
export function geaestbild(aeste: Stamm['aeste'], dick: number, seed: number, moos = 0.3): Ebenen {
  const h = Math.ceil(HOCH * K), weit = Math.ceil(Math.max(...aeste.map((a) => a[2])) * K * 1.1) + 20, b = new Tonbild(weit * 2, h), r = zufall(seed);
  for (const [i, [t, s, l]] of aeste.entries()) geaest(b, weit, h * (1 - t), s > 0 ? -0.35 - 0.5 * r() : -Math.PI + 0.35 + 0.5 * r(), l * K, dick * K * (0.7 + 0.4 * r()), seed + i * 31, holz(moos), { ton: 0.19 });
  return { farbe: b.ebene(), fx: weit, fy: h - 4 };
}
