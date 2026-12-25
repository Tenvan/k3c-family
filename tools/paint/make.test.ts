// Malen bis zur Datei: Manifest und PNG eines kleinen Stücks, und dasselbe echte Stück kommt zweimal bitgleich heraus.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Stueck } from './core/asset';
import { Bild } from './core/image';
import { lade } from './registry';
import { wegwerf } from './testbox';

const box = wegwerf('make');
process.env.K3C_PAINT_OUT = box.wurzel;
let male: typeof import('./make').male;

beforeAll(async () => {
  ({ male } = await import('./make'));
});
afterAll(() => {
  box.weg();
  delete process.env.K3C_PAINT_OUT;
});

/** Alle Dateien eines gemalten Stücks. */
const dateien = (id: string) => Object.fromEntries(readdirSync(path.join(box.wurzel, id)).sort().map((n) => [n, readFileSync(path.join(box.wurzel, id, n))]));

describe('male', () => {
  const stueck: Stueck = {
    id: 'probe/klotz',
    bewegungen: {
      lauf: {
        frames: 2, fps: 8, weg: 1.5,
        punkte: (i) => ({ hand: [i + 0.12345, -1] }),
        male: (i) => {
          const glut = new Bild(8, 8);
          glut.punkt(4, 4, [1, 0, 0]);
          return { farbe: new Bild(8, 8).fuelle(() => [i, 1, 0, 0.5]), glut, fx: 4, fy: 8 };
        },
      },
    },
  };

  it('schreibt Bilder und Manifest', () => {
    expect(male('landscape', stueck)).toBe(2);
    const d = dateien(stueck.id), m = JSON.parse(d['manifest.json'].toString());
    expect(Object.keys(d)).toEqual(['lauf.g.png', 'lauf.png', 'manifest.json']);
    expect(m).toMatchObject({ id: 'klotz', version: 1, masstab: 45.3 });
    expect(m.schluessel).toMatch(/^[0-9a-f]{16}$/);
    const a = m.animationen.lauf;
    expect(a).toMatchObject({ frames: 2, fps: 8, weg: 1.5, datei: 'lauf.png', frameW: 16, frameH: 16, spalten: 2, glut: 'lauf.g.png' });
    expect(a.punkte.hand).toEqual([[0.123, -1], [1.123, -1]]);
    expect(a.normalen).toBeUndefined();
    // Breite und Höhe stehen im IHDR
    expect([d['lauf.png'].readUInt32BE(16), d['lauf.png'].readUInt32BE(20)]).toEqual([32, 16]);
  });

  it('malt ein echtes Stück zweimal bitgleich', async () => {
    const st = (await lade('landscape')).find((s) => s.id === 'landschaft/mond')!;
    male('landscape', st);
    const erstes = dateien(st.id);
    male('landscape', st);
    expect(dateien(st.id)).toEqual(erstes);
  }, 30_000); // malt wirklich, dauert unter Last länger als die übliche Frist
});
