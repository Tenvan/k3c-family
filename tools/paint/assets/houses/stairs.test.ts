// Alle Treppen sind dasselbe Tor (B-1411): gleicher Rahmen und dieselbe Laterne; das Ziel bleibt im Dunkeln.
import { describe, expect, it } from 'vitest';
import { stuecke } from './index';
import { treppeHoch, treppeRunter, type Ebene } from './stairs';

const EBENEN: Ebene[] = ['wald', 'cave', 'mine', 'ironhold', 'crystal'];
const FRIST = 60_000;

/** Mittlere Helligkeit aus Farbe und Glut in einem Kasten um den Fußpunkt. */
function hell(b: ReturnType<ReturnType<typeof treppeHoch>['fertig']>, [x0, y0, x1, y1]: number[]): number {
  let s = 0;
  for (const bild of [b.farbe, b.glut]) for (let y = b.fy + y0; bild && y < b.fy + y1; y++) for (let x = b.fx + x0; x < b.fx + x1; x++) for (let c = 0; c < 3; c++) s += bild.d[(Math.round(y) * bild.w + Math.round(x)) * 4 + c];
  return s / ((x1 - x0) * (y1 - y0) * 3);
}

describe('Treppen (B-1411)', () => {
  it('AC-01: hinab und hinauf haben in jeder Ebene denselben Rahmen, Fußpunkt und dieselbe Laterne', () => {
    for (const ort of EBENEN.slice(1, 4)) {
      const [runter, hoch] = [treppeRunter(ort), treppeHoch(ort)], [a, b] = [runter.fertig(), hoch.fertig()];
      expect([a.farbe.w, a.farbe.h, a.fx, a.fy]).toEqual([b.farbe.w, b.farbe.h, b.fx, b.fy]);
      expect(runter.punkte.licht).toEqual(hoch.punkte.licht);
    }
  }, FRIST);

  it('AC-03: am Ende der Treppe ist es in jeder Ebene dunkel, das Ziel ist nicht zu sehen', () => {
    for (const ort of EBENEN.slice(1)) expect(hell(treppeHoch(ort).fertig(), [-10, -88, 10, -72])).toBeLessThan(16);
    for (const ort of EBENEN.slice(0, 4)) expect(hell(treppeRunter(ort).fertig(), [-10, -32, 10, -14])).toBeLessThan(16);
  }, FRIST);

  it('je Übergang gibt es ein Blatt', () => {
    expect(stuecke.map((s) => s.id).filter((id) => id.includes('treppe')).length).toBe(8);
  });
});
