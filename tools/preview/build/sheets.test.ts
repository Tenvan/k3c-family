// Maße der gemalten Blätter: Kein Blatt wird größer, als ein Browser zeigen kann, und Blätter fürs Bild bleiben klein.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { SheetRecipe } from './recipes';
import { figures, layoutOf, MOST_EDGE } from './sheets';

const REPO = path.resolve(import.meta.dirname, '../../..');
let root = '';

/** Legt ein Blatt mit den Bewegungen `names` an; ein Bild misst `size` Bildpunkte. */
function paint(id: string, masstab: number, size: number, names = ['ruhe']): void {
  const units = (size / masstab) * 32;
  const clip = { frames: 1, datei: 'x.png', rahmen: [-units / 2, -units, units, units], frameW: size, frameH: size, spalten: 1 };
  mkdirSync(path.join(root, id), { recursive: true });
  writeFileSync(path.join(root, id, 'manifest.json'), JSON.stringify({ masstab, animationen: Object.fromEntries(names.map((n) => [n, clip])) }));
}

const plan = (extra: Partial<SheetRecipe>, what: string[]): ReturnType<typeof layoutOf> => {
  const recipe = { code: 'S1', art: 'blatt', form: 'reihe', was: what, ...extra } as SheetRecipe;
  return layoutOf(recipe, what.flatMap((one) => figures(root, one)));
};

describe('Maße der Blätter', () => {
  beforeEach(() => {
    mkdirSync(path.join(REPO, '.work'), { recursive: true });
    root = mkdtempSync(path.join(REPO, '.work', 'blatt-test-'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('hält jede Kante unter der Obergrenze, auch bei festem Maßstab', () => {
    paint('welt/riese', 5, 3000);
    for (const extra of [{}, { zoom: 3 }, { form: 'bogen' as const, zoom: 2 }]) {
      const { plan: at } = plan(extra, Array.from({ length: 14 }, () => 'welt/riese'));
      expect(Math.max(at.w, at.h)).toBeLessThanOrEqual(MOST_EDGE);
    }
  });

  it('zeigt Zeichen der Anzeige in Bildpunkten und nebeneinander', () => {
    paint('anzeige/zeichen', 2, 134);
    const { plan: at, zoom } = plan({ spalten: 8 }, Array.from({ length: 16 }, () => 'anzeige/zeichen'));
    expect(zoom).toBeGreaterThan(1);
    expect(at.w).toBeGreaterThan(at.h);
    expect(at.w).toBeLessThanOrEqual(1824);
  });

  it('gibt langen Beschriftungen Platz', () => {
    paint('welt/klein', 45.3, 20);
    const { plan: at } = plan({ zoom: 1, zeilen: ['Handwerker eilt', 'Handwerker läuft'] }, ['welt/klein', 'welt/klein']);
    expect(at.labels[1].x - at.labels[0].x).toBeGreaterThan(180);
  });

  it('legt mit & mehrere Lagen übereinander und meldet unbekannte', () => {
    paint('welt/bild', 45.3, 200, ['hinten', 'vorn']);
    expect(figures(root, 'welt/bild:hinten&vorn')[0].over).toHaveLength(1);
    expect(() => figures(root, 'welt/bild:hinten&fehlt')).toThrow('fehlt');
  });
});
