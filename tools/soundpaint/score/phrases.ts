// Spielhilfen: überträgt die Notenschrift der Harfenseite auf das Zeitgefüge der Lautenseite, damit beide zusammen spielen.
import { Zufall, klemme } from '../dsp/core';
import { kurveBei, linie, ton, type Kurve, type Ton } from './notation';
import type { GlockenNote, HarfenNote, Schlag, StreicherNote } from '../instruments/orchestra';
import type { Zeit } from './timing';
import type { Auftrag } from '../voices';
export { brechung } from './notation';
/** Viertelschläge ab Stückanfang in Sekunden */
export const uhr = (z: Zeit) => (b: number) => z.bei(0, b * 2);
export type HTon = { b: number; m: number; v: number; d?: number };
/** Melodie auf der Harfe: kurze Durchgangstöne werden beim nächsten Schritt abgedämpft, lange Töne klingen frei */
export const singe = (text: string, ab: number, v: number): HTon[] => { const l = linie(text, ab); return l.map((x, i) => { const n = l[i + 1], schritt = n && Math.abs(n.m - x.m) <= 2; return { b: x.b, m: x.m, v: v * (x.d >= 1 ? 1.05 : 0.9), d: schritt && x.d < 1 ? x.d + 0.06 : undefined }; }); };
export const punkt = (takt: number, schlag: number, n: string, v: number, d?: number): HTon => ({ b: takt * 3 + schlag - 1, m: ton(n), v, d });
/** Harfe: kleine Ungenauigkeiten, gleichzeitige Töne leicht gebrochen, tiefe Saiten nach gut einem Takt gedämpft */
export function harfe(z: Zeit, toene: HTon[], start: number, resonanz: string): Auftrag {
  const r = new Zufall(start), t = uhr(z), aus: HarfenNote[] = []; let letzt = -1, rang = 0, tb = 0;
  for (const x of [...toene].sort((a, b) => a.b - b.b || a.m - b.m)) {
    if (Math.abs(x.b - letzt) < 1e-6) rang++; else { rang = 0; letzt = x.b; tb = t(x.b) + klemme(r.gauss() * 0.011, -0.024, 0.024); }
    const roll = rang * r.zw(0.022, 0.042), ab = x.d ?? (x.m < 57 ? 3.6 : 99);
    aus.push({ t: Math.max(0.004, tb + roll), midi: x.m, staerke: klemme(x.v + r.gauss() * 0.035, 0.05, 1), dauer: ab > 90 ? undefined : t(x.b + ab) - t(x.b) });
  }
  return { art: 'harfe', toene: aus, start: start + 1, resonanz: resonanz.split(' ').map(ton) };
}
/** Streichergruppe: Linie in Vierteln, Lautstärkekurve über Schläge */
export function streicher(z: Zeit, gruppe: string, noten: string | Ton[], kurve: Kurve, start: number, ab = 0): Auftrag {
  const t = uhr(z), l = typeof noten === 'string' ? linie(noten, ab) : noten;
  const toene: StreicherNote[] = l.map((x) => ({ t: t(x.b), dauer: t(x.b + x.d) - t(x.b) + (gruppe === 'melodie' ? 0.12 : 0.05), midi: x.m, von: kurveBei(kurve, x.b), bis: kurveBei(kurve, x.b + x.d), ende: !l.some((y) => y.b > x.b && y.b < x.b + x.d + 0.4) }));
  return { art: 'streicher', gruppe, toene, start };
}
export const glocke = (z: Zeit, g: [number, string, number][], start: number): Auftrag => ({ art: 'glocke', start, toene: g.map(([b, n, v]): GlockenNote => ({ t: uhr(z)(b), midi: ton(n), staerke: v })) });
export function trommel(z: Zeit, s: [number, Schlag['art'], number][], start: number): Auftrag {
  const r = new Zufall(start); return { art: 'trommel', start: start + 1, toene: s.map(([b, art, v]): Schlag => ({ t: Math.max(0.002, uhr(z)(b) + klemme(r.gauss() * 0.007, -0.015, 0.015)), art, staerke: klemme(v + r.gauss() * 0.03, 0.05, 1) })) };
}
