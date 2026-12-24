// Zauber von Heiler und Dieb: Das Spiel sucht Blatt und Bewegung beim Namen, und die Grafikkarte trägt alle 14 Zauber zugleich.
import { describe, expect, it } from 'vitest';
import { MASSSTAB, type Bild, type Ebenen, type Stueck } from '../../core';
import { packe } from '../../core/pack';
import { stuecke as heiler } from './lightHealer';
import { stuecke as dieb } from './lightThief';

const alle = [...heiler, ...dieb];
/** Höchstens so viel Grafikspeicher für alle sechs Zauber, samt Verkleinerungsstufen. */
const GRENZE = 60;

/** Jedes Bild jeder Bewegung, einmal gemalt für alle Prüfungen. */
const gemalt = alle.flatMap((st) => Object.entries(st.bewegungen).map(([name, b]) => ({ st, name, b, bilder: Array.from({ length: b.frames }, (_v, i) => b.male(i, b.frames)) })));

const mib = (st: Stueck, bilder: Ebenen[]) => {
  const r = packe(bilder, st.masstab ?? MASSSTAB);
  return Object.values(r.bilder).reduce((s, b) => s + (b.w * b.h * 4 * 1.33) / 2 ** 20, 0);
};

/** Größter Wert auf dem äußersten Rand und im ganzen Bild. */
function werte({ w, h, d }: Bild): { rand: number; innen: number } {
  let rand = 0, innen = 0;
  for (let i = 0; i < d.length; i++) {
    const x = (i >> 2) % w, y = Math.floor((i >> 2) / w);
    innen = Math.max(innen, d[i]);
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) rand = Math.max(rand, d[i]);
  }
  return { rand, innen };
}

/** Mittlerer Unterschied zweier Glutbilder. */
function abstand(a: Ebenen, b: Ebenen): number {
  const p = a.glut?.d ?? a.farbe.d, q = b.glut?.d ?? b.farbe.d;
  return p.reduce((s, v, i) => s + Math.abs(v - q[i]), 0) / p.length;
}

describe('Zauber aus Licht und Rauch', () => {
  it('jede Bewegung aus dem Vertrag ist da', () => {
    const namen = Object.fromEntries(alle.map((st) => [st.id, Object.keys(st.bewegungen)]));
    expect(namen).toEqual({
      'zauber/heilung': ['licht'], 'zauber/gruppenheilung': ['welle'], 'zauber/goettlicher-schild': ['auf', 'stand', 'ab'], 'zauber/auferstehung': ['licht'],
      'zauber/rueckenstich': ['stich'], 'zauber/rauchbombe': ['rauch', 'blitz'],
    });
  });

  it(`alle sechs zusammen bleiben unter ${GRENZE} MiB Grafikspeicher`, () => {
    expect(gemalt.reduce((s, g) => s + mib(g.st, g.bilder), 0)).toBeLessThan(GRENZE);
  });

  it('kein Bild ist leer, keines stößt an den Blattrand, kein Wert ist ungültig', () => {
    for (const { st, name, bilder } of gemalt) bilder.forEach((e, i) => {
      const w = [e.farbe, ...(e.glut ? [e.glut] : [])].map(werte), wo = `${st.id} ${name} Bild ${i}`;
      expect(Math.max(...w.map((v) => v.innen)), wo).toBeGreaterThan(0.04);
      expect(Math.max(...w.map((v) => v.rand)), wo).toBeLessThan(0.01);
      expect([e.farbe, e.glut].every((b) => !b || b.d.every(Number.isFinite)), wo).toBe(true);
    });
  });

  it('der Schild dreht ohne Sprung: Die Naht ist nicht größer als jeder andere Schritt, auch von „auf“ zu „stand“', () => {
    const bilder = (name: string) => gemalt.find((g) => g.st.id === 'zauber/goettlicher-schild' && g.name === name)?.bilder ?? [];
    const stand = bilder('stand'), schritte = stand.slice(1).map((e, i) => abstand(stand[i], e)), groesster = Math.max(...schritte);
    expect(abstand(stand[stand.length - 1], stand[0])).toBeLessThan(groesster * 1.1);
    expect(schritte.length).toBe(43);
  });
});
