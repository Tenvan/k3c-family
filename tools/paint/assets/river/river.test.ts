// Wächter der Flüsse in den Tiefen (B-1413): Was unter `river` in `data/painted/<tiefe>.json` steht, wird gemalt und nichts umsonst, jede
// Quellgruppe liegt im Paket ihrer Tiefe, Bildfolgen laufen ruhig, und der Grafikspeicher bleibt klein.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Stueck } from '../../core';
import { stuecke as hoehle } from '../river-cave/index';
import { stuecke as kristall } from '../river-crystal/index';
import { stuecke as eisen } from '../river-ironhold/index';
import { stuecke as mine } from '../river-mine/index';

const WURZEL = resolve(import.meta.dirname, '../../../..'), BLAETTER = resolve(WURZEL, 'public/grafik/gemalt');
const lies = <T>(pfad: string): T => JSON.parse(readFileSync(resolve(WURZEL, pfad), 'utf8')) as T;
/** Grenze je Fluss in MiB und Bilder je Sekunde, über denen Wasser hastig wirkt. */
const GRENZE = 8, RUHIG = 8;

interface Zeile { piece?: string; family?: string }
interface Daten { river: { under?: Zeile[]; ground: Zeile[] } }
interface Blatt { frames: number; spalten: number; frameW: number; frameH: number; normalen?: string; glut?: string }

const TIEFEN: [tiefe: string, praefix: string, liste: Stueck[]][] = [['cave', 'fluss-hoehle/', hoehle], ['mine', 'fluss-mine/', mine], ['ironhold', 'fluss-eisen/', eisen], ['crystal', 'fluss-kristall/', kristall]];

/** Grafikspeicher eines Stücks in MiB: vier Byte je Punkt, dazu Verkleinerungen. */
function speicher(id: string): number {
  const m = lies<{ animationen: Record<string, Blatt> }>(`public/grafik/gemalt/${id}/manifest.json`);
  const punkte = Object.values(m.animationen).reduce((s, a) => s + a.frameW * a.spalten * a.frameH * Math.ceil(a.frames / a.spalten) * (1 + (a.normalen ? 1 : 0) + (a.glut ? 1 : 0)), 0);
  return (punkte * 4 * 4) / 3 / 2 ** 20;
}

describe.each(TIEFEN)('Fluss der Tiefe %s', (tiefe, praefix, liste) => {
  const ids = liste.map((s) => s.id);

  it('malt alles, was die Ebene nennt, und nichts umsonst', () => {
    const { river } = lies<Daten>(`data/painted/${tiefe}.json`);
    const namen = [...(river.under ?? []), ...river.ground].map((z) => (z.piece ? z.piece : `${z.family ?? ''}-*`)).filter((n) => n.startsWith(praefix));
    expect(new Set(ids.map((id) => (namen.includes(id) ? id : id.replace(/\d+$/, '*'))))).toEqual(new Set(namen));
    expect(ids.every((id) => id.startsWith(praefix))).toBe(true);
  });

  it('liegt im Paket seiner Tiefe', () => {
    expect(lies<{ groups: Record<string, string[]> }>('data/painted-packs.json').groups[`river-${tiefe}`]).toEqual([tiefe]);
  });

  it('bewegt sich ruhig', () => {
    for (const s of liste) for (const b of Object.values(s.bewegungen)) expect(b.frames === 1 || (b.frames >= 6 && b.fps <= RUHIG), s.id).toBe(true);
  });

  it.skipIf(!ids.every((id) => existsSync(resolve(BLAETTER, id, 'manifest.json'))))(`bleibt unter ${GRENZE} MiB Grafikspeicher`, () => {
    expect(ids.reduce((s, id) => s + speicher(id), 0)).toBeLessThan(GRENZE);
  });
});
