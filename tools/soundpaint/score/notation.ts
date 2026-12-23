// Notenschrift als Text, Zeitgestaltung (Atmen der Phrasen) und kleine Spielhilfen.
import { Zufall, klemme } from '../dsp/core';
import type { GlockenNote, HarfenNote, Schlag, StreicherNote } from '../instruments/orchestra';
export type Ton = { b: number; d: number; m: number };
export type Kurve = [number, number][];
export type Partitur = {
  name: string; tempo: number; takte: number; atem: number; phrase: number; start: number; lufs: number; ausgleich: number; /** Sekunde, an der die Schleife im Spiel beginnt */ einstieg?: number;
  resonanz: string; harfe: { b: number; m: number; v: number; d?: number }[];
  streicher: Record<string, { toene: Ton[]; kurve: Kurve; pegel: number }>;
  glocke: { b: number; m: number; v: number }[]; trommel: { b: number; art: Schlag['art']; v: number }[];
  pegel: { harfe: number; glocke: number; trommel: number }; hall: { harfe: number; streicher: number; glocke: number; trommel: number };
};
const STUFE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Tonname nach englischer Zählung (B = deutsches H), Vorzeichen # und b, z. B. Bb3, F#4. */
export const ton = (s: string) => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); if (!m) throw new Error('Ton? ' + s); return 12 * (+m[3] + 1) + STUFE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
/** 'D4:1 A4:2 | r:3' – Töne mit Schlägen, r = Pause, | nur zur Lesbarkeit. */
export function linie(text: string, ab = 0): Ton[] {
  const o: Ton[] = []; let b = ab;
  for (const w of text.split(/[\s|]+/).filter(Boolean)) { const [n, d] = w.split(':'); if (n !== 'r') for (const x of n.split('+')) o.push({ b, d: +d, m: ton(x) }); b += +d; }
  return o;
}
/** Takt und Schlag (ab 1) als Viertel seit Beginn. */
export const takt = (t: number, schlag = 1) => (t - 1) * 3 + schlag - 1;
/** Einzelner Ton der Harfe an Takt und Schlag. */
export const tupfer = (t: number, schlag: number, n: string, v: number) => ({ b: takt(t, schlag), m: ton(n), v });
/** Zerlegter Akkord in gleichen Schritten; '.' = Lücke, 'D2+A2' = gebrochener Griff. */
export function brechung(ab: number, text: string, v: number, schritt = 0.5) {
  return text.split(/[\s|]+/).filter(Boolean).flatMap((w, i) => (w === '.' ? [] : w.split('+').map((x) => ({ b: ab + i * schritt, m: ton(x), v: v * (i % 6 === 0 ? 1.08 : i % 2 ? 0.86 : 0.95) }))));
}
export const spiele = (t: Ton[], v: number) => t.map((x, i) => ({ b: x.b, m: x.m, v: v * (x.d >= 2 ? 1.06 : 0.94) * (i % 5 === 4 ? 0.96 : 1) }));
export const kurveBei = (k: Kurve, b: number) => { if (b <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (b <= k[i][0]) { const [a, x] = k[i - 1], [c, y] = k[i]; return x + ((y - x) * (b - a)) / (c - a || 1); } return k[k.length - 1][1]; };

/** Zeit in Sekunden je Schlag: jede Phrase beginnt zögernd, fließt in der Mitte, verlangsamt am Ende. Gesamtlänge bleibt exakt. */
export function zeitkarte(s: Partitur) {
  const n = s.takte * 3, F = 48, t = new Float64Array(n * F + 1);
  for (let i = 0; i < n * F; i++) { const x = ((i / F) % s.phrase) / s.phrase, d = 1 + s.atem * (1.6 * Math.exp(-Math.pow((x - 1) / 0.13, 2)) + 0.6 * Math.exp(-Math.pow(x / 0.08, 2)) - 0.45 * Math.sin(Math.PI * x)); t[i + 1] = t[i] + d / F; }
  const dauer = (n * 60) / s.tempo, k = dauer / t[n * F];
  return { dauer, zeit: (b: number) => { const x = klemme(b * F, 0, n * F), i = Math.min(n * F - 1, Math.floor(x)); return k * (t[i] + (x - i) * (t[i + 1] - t[i])) + Math.max(0, b - n) * (60 / s.tempo); } };
}
export function ausspielen(s: Partitur) {
  const z = new Zufall(s.start), { dauer, zeit } = zeitkarte(s);
  const h: HarfenNote[] = [], sort = [...s.harfe].sort((a, b) => a.b - b.b || a.m - b.m); let letzt = -1, rang = 0, tb = 0;
  for (const x of sort) {
    if (Math.abs(x.b - letzt) < 1e-6) rang++; else { rang = 0; letzt = x.b; tb = zeit(x.b) + klemme(z.gauss() * 0.011, -0.024, 0.024); }
    const roll = rang * z.zw(0.022, 0.042), ab = x.d ?? (x.m < 57 ? 3.6 : 99);
    h.push({ t: Math.max(0.004, tb + roll), midi: x.m, staerke: klemme(x.v + z.gauss() * 0.035, 0.05, 1), dauer: ab > 90 ? undefined : zeit(x.b + ab) - zeit(x.b) });
  }
  const str: Record<string, StreicherNote[]> = {};
  for (const [k, g] of Object.entries(s.streicher)) str[k] = g.toene.map((x) => {
    const ende = !g.toene.some((y) => y.b > x.b && y.b < x.b + x.d + 0.4), t = zeit(x.b), e = zeit(x.b + x.d);
    return { t, dauer: e - t + (k === 'melodie' ? 0.12 : 0.05), midi: x.m, von: kurveBei(g.kurve, x.b), bis: kurveBei(g.kurve, x.b + x.d), ende };
  });
  const glocke: GlockenNote[] = s.glocke.map((x) => ({ t: zeit(x.b) + z.zw(0, 0.03), midi: x.m, staerke: x.v }));
  const trommel: Schlag[] = s.trommel.map((x) => ({ t: Math.max(0.002, zeit(x.b) + klemme(z.gauss() * 0.007, -0.015, 0.015)), art: x.art, staerke: klemme(x.v + z.gauss() * 0.04, 0.05, 1) }));
  return { dauer, harfe: h, streicher: str, glocke, trommel };
}
