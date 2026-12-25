// Die Rechenregel der Karte für 1 bis 200 Inseln: nichts überdeckt sich, Namen bleiben frei, die Kamera erreicht jede Insel und die Fahrt führt
// in beide Richtungen über offenes Meer.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { fahrtverlauf, grenzen, kameraschritt, kameraziel, platziere, punktauf, reise, weg, wege, type Platz, type Regel } from './layout';

interface Karte extends Regel { formats: Record<string, { size: [number, number]; notice: { at: number[] }; footer: { at: number[] } }>; name: { below: number; gap: number; pointed: number; maxWidth: number }; radius: Record<string, number[]>; background: { horizon: number }; split: { height: number } }
const karte = JSON.parse(readFileSync(path.join(import.meta.dirname, '../../../../data/painted-scenes/sea-chart.json'), 'utf8')) as Karte;
const [BREIT, HOEHE] = karte.formats.wide.size;
const FORMATE = [{ format: 'ganzes Bild', breite: BREIT }, { format: 'Bildhälfte', breite: (BREIT * karte.split.height) / (HOEHE / 2) }];
const folge = (n: number, muster: number[]) => { const o: number[] = []; for (let i = 0, rest = n; rest > 0; i++) { o.push(Math.min(rest, muster[i % muster.length])); rest -= o[i]; } return o; };
const WELTEN = [1, 5, 12, 40, 200].flatMap((n) => [
  { name: `${n} Inseln, je Etappe eine`, inseln: folge(n, [1]) },
  { name: `${n} Inseln, gemischt`, inseln: folge(n, [1, 2, 1, 3, 1, 1, 2, 2, 4, 1, 5]) },
  { name: `${n} Inseln, bis zu sechs je Etappe`, inseln: folge(n, [1, 6, 2, 6, 6, 3]) },
]);
// ungünstigster Fall: breiteste, tiefste und höchste Insel an jedem Platz
const [RX, RY, HOCH] = [0, 1, 2].map((k) => Math.max(...Object.values(karte.radius).map((r) => r[k])));

/** Ob (x, y) auf der Insel liegt: Uferellipse und Gipfeldreieck. */
function trifft(p: Platz, x: number, y: number): boolean {
  const h = (p.y - y) / (HOCH * p.s), u = (x - p.x) / (RX * p.s), v = (y - p.y) / (RY * p.s);
  return u * u + v * v < 1 || (h >= 0 && h < 1 && Math.abs(u) < 0.9 * (1 - h));
}
/** Namensfeld unter dem Zeiger, also in voller Größe: [x0, y0, x1, y1]. */
function namensfeld(p: Platz): [number, number, number, number] {
  const n = karte.name, y = p.y + (RY + n.below) * p.s + n.gap, b = (n.maxWidth * n.pointed) / 2, h = 17 * n.pointed;
  return [p.x - b, y - h, p.x + b, y + h];
}
const feldtrifft = (p: Platz, [x0, y0, x1, y1]: number[]) => { for (let i = 0; i <= 14; i++) for (let j = 0; j <= 3; j++) if (trifft(p, x0 + ((x1 - x0) * i) / 14, y0 + ((y1 - y0) * j) / 3)) return true; return false; };
const ufertrifft = (p: Platz, q: Platz) => { for (let i = 0; i < 48; i++) { const w = (i / 48) * 6.28318; if (trifft(p, q.x + Math.cos(w) * RX * q.s, q.y + Math.sin(w) * RY * q.s)) return true; } return false; };
const kreuzt = (a: number[], b: number[]) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

describe.each(WELTEN)('$name', ({ inseln }) => {
  const p = platziere(karte, inseln), rand = grenzen(karte, p);

  it('hat für jede Insel einen Platz, Etappen von links nach rechts', () => {
    expect(p).toHaveLength(inseln.reduce((a, b) => a + b, 0));
    for (let i = 1; i < p.length; i++) if (p[i].etappe > p[i - 1].etappe) expect(p[i].spalte).toBeGreaterThan(p[i - 1].spalte);
  });

  it('nichts überdeckt sich, alles bleibt zwischen Hinweis und Fußzeile, Nachbarn stehen verschieden hoch', () => {
    const fehler: string[] = [], { notice, footer } = karte.formats.wide;
    p.forEach((a, i) => {
      const feld = namensfeld(a);
      if (a.y - HOCH * a.s < notice.at[1] + 22) fehler.push(`${i} zu hoch`);
      if (feld[3] > footer.at[1] - 20) fehler.push(`${i} zu tief`);
      p.forEach((b, j) => {
        if (i === j || Math.abs(a.spalte - b.spalte) > 3) return;
        if (feldtrifft(b, feld)) fehler.push(`Name ${i} auf Insel ${j}`);
        if (kreuzt(feld, namensfeld(b))) fehler.push(`Name ${i} auf Name ${j}`);
        if (ufertrifft(b, a)) fehler.push(`Insel ${i} auf Insel ${j}`);
        if (Math.abs(a.spalte - b.spalte) === 1 && Math.abs(a.y - b.y) < 40) fehler.push(`${i} und ${j} gleich hoch`);
      });
    });
    expect(fehler).toEqual([]);
  });

  it('Wege verbinden jede Insel und führen über kein anderes Ufer', () => {
    const w = wege(p), fehler: string[] = [];
    for (const [a, b] of w) for (let t = 0; t <= 20; t++) {
      const [x, y] = punktauf(weg(karte, p[a], p[b]), t / 20);
      for (const [j, q] of p.entries()) if (j !== a && j !== b && Math.abs(q.spalte - p[a].spalte) < 3 && ((x - q.x) / (RX * q.s)) ** 2 + ((y - q.y) / (RY * q.s)) ** 2 < 1) fehler.push(`${a}-${b} über ${j}`);
    }
    expect(fehler).toEqual([]);
    if (p.length > 1) expect(new Set(w.flat()).size).toBe(p.length);
  });

  it.each(FORMATE)('$format: Die Kamera zeigt jede Insel ganz und hält an den Enden', ({ breite }) => {
    for (const q of p) {
      const x = q.x - kameraziel(rand, breite, q.x);
      expect(x - RX * q.s).toBeGreaterThan(0);
      expect(x + RX * q.s).toBeLessThan(breite);
    }
    const [links, rechts] = rand, passt = rechts - links <= breite;
    if (passt) expect(kameraziel(rand, breite, p[0].x)).toBe(kameraziel(rand, breite, p[p.length - 1].x));
    else expect([kameraziel(rand, breite, links), kameraziel(rand, breite, rechts)]).toEqual([links, rechts - breite]);
  });
});

describe('Kamera', () => {
  const fahre = (weit: number) => { let k = { x: 0, v: 0 }, takte = 0, groesste = 0, hoechste = 0; while (k.x !== weit && takte < 6000) { const n = kameraschritt(karte, k, weit); hoechste = Math.max(hoechste, Math.abs(n.v - k.v) / karte.camera.step); k = n; groesste = Math.max(groesste, k.x); takte++; } return { k, takte, groesste, hoechste }; };
  it.each([345, 960, 9000])('gleitet %i Punkte ohne Überschwingen und kommt an', (weit) => {
    const f = fahre(weit);
    expect(f.k.x).toBe(weit);
    expect(f.groesste).toBeLessThan(weit + 1);
    expect(f.hoechste).toBeLessThan(karte.camera.accel * 1.05);
  });
  it('ist nach `seconds` fast da, auch bei einer Insel Abstand', () => { let k = { x: 0, v: 0 }; for (let t = 0; t < karte.camera.seconds; t += karte.camera.step) k = kameraschritt(karte, k, 345); expect(k.x).toBeGreaterThan(345 * 0.93); });
});

describe('Fahrt', () => {
  const p = platziere(karte, [1, 2, 1, 6, 1]), breite = karte.formats.wide.size[0];
  const paare: [string, number, number][] = [['vorwärts', 0, 1], ['rückwärts', 3, 1], ['in derselben Etappe', 4, 5], ['in derselben Etappe zurück', 5, 4], ['weit', 0, 10]];
  it.each(paare)('%s: Schiff im Bild, Start geht am einen Rand hinaus, Ziel kommt am anderen herein', (_n, von, nach) => {
    const r = reise(karte, p, von, nach, breite), kam = (u: number) => r.kamera[0] + (r.kamera[1] - r.kamera[0]) * u;
    const sichtbar = (q: Platz, u: number) => { const x = q.x - kam(u); return x > -RX * q.s && x < breite + RX * q.s; };
    expect(r.richtung).toBe(nach > von ? 1 : -1);
    for (let i = 0; i <= 50; i++) {
      const u = fahrtverlauf(i / 50), [x, y] = punktauf(r.kurve, u), bild = x - kam(u);
      expect(bild).toBeGreaterThan(120);
      expect(bild).toBeLessThan(breite - 120);
      expect(y).toBeGreaterThan(karte.background.horizon + 200);
      expect(y).toBeLessThan(1000);
      expect(trifft(r.start, x, y) || trifft(r.ziel, x, y)).toBe(false);
    }
    expect([sichtbar(r.start, 0), sichtbar(r.ziel, 0), sichtbar(r.start, 1), sichtbar(r.ziel, 1)]).toEqual([true, false, false, true]);
    expect([sichtbar(r.start, 0.5), sichtbar(r.ziel, 0.5)]).toEqual([false, false]);
  });
});
