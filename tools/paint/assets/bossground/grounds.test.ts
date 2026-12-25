// Wächter der Endboss-Gebiete: Jedes angeordnete Stück wird gemalt, jedes gemalte steht in einem Gebiet, der Kampfplatz bleibt frei und der Speicher im Rahmen.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stuecke as cave } from '../bossground-cave';
import { stuecke as crystal } from '../bossground-crystal';
import { stuecke as forest } from '../bossground-forest';
import { stuecke as ironhold } from '../bossground-ironhold';
import { stuecke as mine } from '../bossground-mine';

const WURZEL = resolve(import.meta.dirname, '../../../..'), BLAETTER = resolve(WURZEL, 'public/grafik/gemalt');
interface Platz { asset: string; dx: number; dy?: number; scale: number; layer: string; flip?: boolean; light?: { color: string; radius: number; y?: number } }
const lies = <T>(datei: string): T => JSON.parse(readFileSync(resolve(WURZEL, datei), 'utf8')) as T;
const { levels } = lies<{ levels: Record<string, Platz[]> }>('data/painted-scenes/boss-grounds.json');
const { groups } = lies<{ groups: Record<string, string[]> }>('data/painted-packs.json');
/** Speicher je Ebene in MB und halbe Breite des Gebiets in Units. */
const GRENZE = 25, WEIT = 26;

describe.each(Object.entries({ forest, cave, mine, ironhold, crystal }))('Endboss-Gebiet %s', (ebene, stuecke) => {
  const liste = levels[ebene];

  it('stellt genau die gemalten Stücke auf', () => {
    expect([...new Set(liste.map((p) => p.asset))].sort()).toEqual(stuecke.map((s) => s.id).sort());
    // Zu keiner Ebene: Die Blätter lädt nur die Stufe mit Bau, über boss-grounds.json
    expect(groups[`bossground-${ebene}`]).toEqual([]);
  });

  it('nennt gültige Lagen, Schichten und Lichter', () => {
    for (const p of liste) {
      expect(['hinten', 'mitte', 'vorn']).toContain(p.layer);
      expect(Math.abs(p.dx)).toBeLessThanOrEqual(WEIT);
      expect(p.scale).toBeGreaterThan(0);
      if (p.light) expect(p.light.color).toMatch(/^#[0-9a-f]{6}$/);
      if (p.layer === 'vorn') expect(Math.abs(p.dx)).toBeGreaterThan(8);
    }
  });

  it('hält Schleifen und Speicher klein', () => {
    for (const s of stuecke) for (const b of Object.values(s.bewegungen)) expect(b.frames).toBeLessThanOrEqual(12);
    let bytes = 0;
    for (const { id } of stuecke) {
      const ordner = resolve(BLAETTER, id);
      // Gerenderte Blätter sind nicht eingecheckt: geprüft wird nur, wo sie vorliegen
      for (const datei of existsSync(ordner) ? readdirSync(ordner) : []) {
        if (!datei.endsWith('.png')) continue;
        const kopf = readFileSync(resolve(ordner, datei));
        bytes += kopf.readUInt32BE(16) * kopf.readUInt32BE(20) * 4;
      }
    }
    expect(bytes / 1e6).toBeLessThanOrEqual(GRENZE);
  });
});
