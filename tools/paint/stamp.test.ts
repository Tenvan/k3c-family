// Stempel im Manifest: Quellgruppe und Treffer; jeder Treffer nennt ein Bild seiner Bewegung, der Rest des Manifests bleibt.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Stueck } from './core/asset';
import { gruppen, lade } from './registry';
import { wegwerf } from './testbox';

/** So oft scheitert das Umbenennen noch, wie unter Windows, wenn jemand das Manifest gerade offen hält. */
const sperre = vi.hoisted(() => ({ rest: 0 }));
vi.mock('node:fs', async (original) => {
  const fs = await original<typeof import('node:fs')>();
  const renameSync: typeof fs.renameSync = (von, nach) => {
    if (sperre.rest-- > 0) throw Object.assign(new Error('EPERM: gesperrt'), { code: 'EPERM' });
    fs.renameSync(von, nach);
  };
  return { ...fs, default: { ...fs, renameSync }, renameSync };
});

const box = wegwerf('stamp');
process.env.K3C_PAINT_OUT = box.wurzel;
let stamp: typeof import('./stamp');
let cache: typeof import('./cache');
let stuecke: Map<string, Stueck>;

beforeAll(async () => {
  [stamp, cache] = [await import('./stamp'), await import('./cache')];
  expect(cache.ZIEL, 'schreibt nie in die echten Bilder').toBe(box.wurzel);
  const wesen = gruppen().filter((g) => g.startsWith('foes-'));
  stuecke = new Map((await Promise.all(wesen.map(lade))).flat().map((st) => [st.id, st]));
}, 30_000);
afterAll(() => {
  box.weg();
  delete process.env.K3C_PAINT_OUT;
});

const schreib = (id: string, m: unknown) => {
  mkdirSync(path.join(box.wurzel, id), { recursive: true });
  writeFileSync(path.join(box.wurzel, id, 'manifest.json'), `${JSON.stringify(m, null, 1)}\n`);
};
const lies = (id: string) => JSON.parse(readFileSync(path.join(box.wurzel, id, 'manifest.json'), 'utf8'));

describe('stamp', () => {
  it('nennt nur Bilder innerhalb der Bewegung', () => {
    for (const [id, bilder] of Object.entries(stamp.TREFFER)) {
      const st = stuecke.get(id);
      expect(st, id).toBeDefined();
      for (const [name, bild] of Object.entries(bilder)) {
        const b = st!.bewegungen[name];
        expect(b, `${id} ${name}`).toBeDefined();
        expect(bild > 0 && bild < b.frames && Number.isInteger(bild), `${id} ${name}: Bild ${bild} von ${b.frames}`).toBe(true);
      }
    }
  });

  it('kennt den Treffer jedes gemalten Wesens der Tiefen, auch den seines Rufs', () => {
    for (const st of stuecke.values()) for (const name of ['angriff', 'ruf']) if (st.bewegungen[name]) expect(stamp.TREFFER[st.id]?.[name], `${st.id} ${name}`).toBeDefined();
  });

  it('trägt Sekunden nach und schreibt beim zweiten Mal nichts', () => {
    const id = 'gegner/skelett', m = { id: 'skelett', schluessel: 'abc', animationen: { angriff: { frames: 14, fps: 16 }, idle: { frames: 12, fps: 7 } } };
    schreib(id, m);
    expect(stamp.stemple('foes-cave', id)).toBe(true);
    expect(lies(id)).toEqual({ ...m, quelle: 'foes-cave', animationen: { ...m.animationen, angriff: { frames: 14, fps: 16, treffer: 0.375 } } });
    expect(stamp.stemple('foes-cave', id)).toBe(false);
    expect(readdirSync(path.join(box.wurzel, id))).toEqual(['manifest.json']);
  });

  it('stempelt auch Stücke ohne Treffer mit ihrer Quelle', () => {
    const m = { id: 'fass', animationen: { idle: { frames: 1, fps: 1 } } };
    schreib('objekte/fass', m);
    expect(stamp.stemple('things', 'objekte/fass')).toBe(true);
    expect(lies('objekte/fass')).toEqual({ ...m, quelle: 'things' });
  });

  it('bleibt still bei ungemalten Stücken', () => {
    expect(stamp.stemple('foes-cave', 'gegner/fledermaus')).toBe(false);
  });

  it('wartet eine kurze Sperre ab und lässt nichts liegen', () => {
    const id = 'objekte/eimer';
    schreib(id, { id: 'eimer', animationen: { idle: { frames: 1, fps: 1 } } });
    sperre.rest = 2;
    expect(stamp.stemple('things', id)).toBe(true);
    expect(lies(id).quelle).toBe('things');
    expect(readdirSync(path.join(box.wurzel, id))).toEqual(['manifest.json']);
  });

  it('nimmt einen Treffer zurück, der nicht mehr in der Tabelle steht', () => {
    const id = 'objekte/probe';
    schreib(id, { id: 'probe', animationen: { angriff: { frames: 4, fps: 4, treffer: 0.5 } } });
    stamp.stemple('things', id);
    expect(lies(id).animationen.angriff).toEqual({ frames: 4, fps: 4 });
  });

  it('der Maler holt fehlende und alte Stempel nach, ohne ein aktuelles Blatt neu zu malen', () => {
    const id = 'gegner/skelett', soll = cache.schluessel('foes-cave');
    const m = { id: 'skelett', schluessel: soll, animationen: { angriff: { frames: 14, fps: 16, treffer: 9 } } };
    schreib(id, m);
    const lauf = spawnSync('bun', [path.join(import.meta.dirname, 'main.ts'), id], { encoding: 'utf8', windowsHide: true, env: { ...process.env, K3C_PAINT_OUT: box.wurzel } });
    expect(lauf.status, lauf.stderr).toBe(0);
    expect(lauf.stdout).toContain('aktuell');
    expect(lies(id)).toEqual({ ...m, quelle: 'foes-cave', animationen: { angriff: { frames: 14, fps: 16, treffer: 0.375 } } });
    expect(readdirSync(path.join(box.wurzel, id)), 'nichts gemalt').toEqual(['manifest.json']);
  }, 60_000);
});
