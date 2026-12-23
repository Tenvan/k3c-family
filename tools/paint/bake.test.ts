// Backen und Packen: Farbe und Normalen kommen vormultipliziert aus dem Blatt, das Raster legt jeden Fußpunkt an dieselbe Stelle.
import { describe, expect, it } from 'vitest';
import { backe, type Ebenen } from './core/bake';
import { Blatt } from './core/body';
import { hex } from './core/color';
import { Bild } from './core/image';
import { packe } from './core/pack';

function scheibe(): Ebenen {
  const b = new Blatt(40, 40, 2, 0, 0);
  b.form([[8.5, 8.5], [31.5, 8.5], [31.5, 31.5], [8.5, 31.5]], { f: hex('#c08040'), rund: 8 });
  return backe(b, 1, [20, 32]);
}

/** Volle Punkte in einem w × h großen Bild, Fußpunkt (fx, fy). */
function klotz(w: number, h: number, fx: number, fy: number): Ebenen {
  return { farbe: new Bild(w, h).fuelle(() => [1, 0.5, 0.25, 1]), fx, fy };
}

const punkt = (b: Bild, x: number, y: number) => Array.from(b.d.slice((y * b.w + x) * 4, (y * b.w + x) * 4 + 4));

describe('backe', () => {
  const e = scheibe(), normal = e.normal!;

  it('liefert Farbe und Normalen in Zielgröße mit Fußpunkt in Punkten', () => {
    expect([e.farbe.w, e.farbe.h, normal.w, normal.h]).toEqual([40, 40, 40, 40]);
    expect([e.fx, e.fy]).toEqual([20, 32]);
  });

  it('Farbe und Normalen sind vormultipliziert', () => {
    let halb = 0;
    for (let i = 0; i < normal.d.length; i += 4) {
      for (const bild of [e.farbe, normal]) {
        const a = bild.d[i + 3];
        if (a > 0.05 && a < 0.95) halb++;
        for (let c = 0; c < 3; c++) expect(bild.d[i + c]).toBeLessThanOrEqual(a * 1.15 + 1e-4);
        if (a === 0) expect(Array.from(bild.d.slice(i, i + 3))).toEqual([0, 0, 0]);
      }
    }
    expect(halb).toBeGreaterThan(0);
  });

  it('Normale ist in der Mitte flach und am linken Rand nach links geneigt', () => {
    const [mx, my, licht, a] = punkt(normal, 20, 20), links = punkt(normal, 9, 20);
    expect(a).toBeCloseTo(1, 2);
    expect(mx / a).toBeCloseTo(0.5, 1);
    expect(my / a).toBeCloseTo(0.5, 1);
    // Blau = Lichtanteil × (1 + Glanz) / 2, hier ohne Schatten und Glanz
    expect(licht / a).toBeCloseTo(0.5, 2);
    expect(links[0] / links[3]).toBeLessThan(0.4);
  });
});

describe('packe', () => {
  it('legt verschieden große Bilder mit gleichem Fußpunkt ins Raster', () => {
    const r = packe([klotz(10, 20, 5, 20), klotz(30, 8, 15, 8)], 32);
    // Umriss um den Fußpunkt: x -15 … 15, y -20 … 0, dazu 4 Punkte Rand je Seite
    expect([r.frameW, r.frameH, r.spalten]).toEqual([38, 28, 2]);
    expect(r.rahmen).toEqual([-19, -24, 38, 28]);
    expect([r.bilder.farbe.w, r.bilder.farbe.h]).toEqual([76, 28]);
    // Unterste Zeile über dem Fuß in beiden Zellen, mittig
    expect(punkt(r.bilder.farbe, 19, 23)[3]).toBe(1);
    expect(punkt(r.bilder.farbe, 38 + 19, 23)[3]).toBe(1);
    expect(punkt(r.bilder.farbe, 19, 24)[3]).toBe(0);
  });

  it('bricht nach 4096 Punkten in eine neue Zeile um', () => {
    const r = packe(Array.from({ length: 5 }, () => klotz(1000, 4, 0, 4)), 32);
    expect([r.spalten, r.bilder.farbe.w, r.bilder.farbe.h]).toEqual([4, 4 * 1008, 2 * 12]);
  });

  it('Glut zählt ohne Deckkraft zum Umriss und bekommt dasselbe Raster', () => {
    const e = klotz(20, 10, 10, 10);
    e.farbe = new Bild(20, 10);
    e.farbe.punkt(10, 9, [1, 1, 1]);
    e.glut = new Bild(20, 10);
    e.glut.d.set([0.5, 0.2, 0, 0], 0);
    const r = packe([e], 32);
    expect([r.frameW, r.frameH]).toEqual([19, 18]);
    expect([r.bilder.glut.w, r.bilder.glut.h]).toEqual([19, 18]);
    expect(r.bilder.normal).toBeUndefined();
  });

  it('lässt Panoramen unbeschnitten', () => {
    const e = klotz(64, 16, 0, 12), r = packe([e], 32, true);
    expect(r.bilder.farbe).toBe(e.farbe);
    expect(r.rahmen).toEqual([-0, -12, 64, 16]);
  });

  it('lehnt eine leere Bewegung ab', () => {
    expect(() => packe([{ farbe: new Bild(4, 4), fx: 0, fy: 0 }], 32)).toThrow('leere Bewegung');
  });
});
