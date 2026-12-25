// Gegner eigener Welten: gleiche Bewegungen, Bildzahlen und Takte wie die Gegner, die sie ersetzen; das Bild des Treffers reißt am Rand nicht ab, Füße rutschen nicht.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Bild, Stueck } from '../../core';
import { packe } from '../../core/pack';
import { TREFFER } from '../../stamp';
import { stuecke as wald } from '../foes';
import { stuecke as mine } from '../foes-mine';
import { stuecke } from './index';
import { laeuft, sticht, STICH, stirbt } from './scorpionMoves';
import { alle, BEINE, gerippe, STAND } from './scorpionPose';

/** Ersatz → Vorbild, wie in data/worlds. */
const ERSETZT: Record<string, string> = {
  'gegner/roemischer-spaeher': 'gegner/goblin-bogenschuetze', 'gegner/moorgeist': 'gegner/grubengeist', 'gegner/skorpion': 'gegner/wolf', 'gegner/mumie': 'gegner/zombie',
};
const hole = (id: string, aus: Stueck[]): Stueck => aus.find((s) => s.id === id)!;
const takt = (s: Stueck) => Object.fromEntries(Object.entries(s.bewegungen).map(([n, b]) => [n, [b.frames, +b.fps.toFixed(3), +(b.weg ?? 0).toFixed(3)]]));
const manifest = (id: string) => new URL(`../../../../public/grafik/gemalt/${id}/manifest.json`, import.meta.url);

/** Stärkster Wert auf den äußersten Zeilen und Spalten. */
function amRand(b: Bild): number {
  let m = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x += y === 0 || y === b.h - 1 ? 1 : b.w - 1) for (let c = 0; c < 4; c++) m = Math.max(m, b.d[(y * b.w + x) * 4 + c]);
  return m;
}
/** Grafikspeicher in MiB: Farbe, Normalen und Glut mit Verkleinerungen. */
const speicher = (frames: number, w: number, h: number) => {
  const spalten = Math.min(frames, Math.floor(4096 / w));
  return (w * spalten * h * Math.ceil(frames / spalten) * 4 * 3 * 4) / 3 / 2 ** 20;
};

describe('Gegner eigener Welten', () => {
  it.each(Object.entries(ERSETZT))('%s bewegt sich im Takt von %s', (neu, alt) => {
    const a = hole(neu, stuecke), b = hole(alt, [...wald, ...mine]);
    expect(takt(a)).toEqual(takt(b));
    expect(Object.keys(a.bewegungen.angriff.punkte!(0, 16))).toEqual(Object.keys(b.bewegungen.angriff.punkte!(0, 16)));
  });

  it('das Bild des Treffers reißt am Rand nicht ab', { timeout: 60_000 }, () => {
    for (const s of stuecke) {
      const b = s.bewegungen.angriff, e = b.male(TREFFER[s.id].angriff, b.frames), { frameW, frameH } = packe([e], s.masstab ?? 45.3);
      expect(Math.max(amRand(e.farbe), e.glut ? amRand(e.glut) : 0), s.id).toBeLessThan(0.03);
      expect(speicher(b.frames, frameW, frameH), s.id).toBeLessThan(16);
    }
  });

  // Die Blätter sind nicht eingecheckt; geprüft wird, was gerade gemalt ist
  it.skipIf(!stuecke.every((s) => existsSync(manifest(s.id))))('jeder Gegner bleibt unter 26 MiB', () => {
    for (const s of stuecke) {
      const m = JSON.parse(readFileSync(manifest(s.id), 'utf8')).animationen as Record<string, { frames: number; frameW: number; frameH: number }>;
      expect(Object.values(m).reduce((q, a) => q + speicher(a.frames, a.frameW, a.frameH), 0), s.id).toBeLessThan(26);
    }
  });

  it('die Beine des Skorpions laufen am Boden genau mit, immer stehen mindestens drei', () => {
    const weg = 1280, a = laeuft(0.01, weg), z = laeuft(0.05, weg);
    expect(a.n1x - z.n1x).toBeCloseTo(0.04 * weg, 3);
    for (let i = 0; i < 14; i++) {
      const h = laeuft(i / 14, weg), boden = alle(0);
      expect(BEINE.filter((b) => Math.abs(h[`${b}y`] - boden[`${b}y`]!) < 1).length, `Bild ${i}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('der Stachel schlägt beim Treffer weit vorn ein und kehrt in den Stand zurück', () => {
    const x = (i: number) => gerippe(sticht(i)).spitze[0];
    expect(x(STICH)).toBeGreaterThan(x(STICH - 1) + 300);
    expect(x(16)).toBeCloseTo(gerippe(STAND).spitze[0], 3);
  });

  it('der Stachel steckt vor den eigenen Scheren, in den Bildern 5 bis 8 bei 2,1 bis 2,4 Units', () => {
    const einheit = (0.45 * 172) / 774 / 45.3;
    for (let i = STICH; i <= 8; i++) {
      const g = gerippe(sticht(i)), scheren = Math.max(g.nah.A(290, 0)[0], g.fern.A(290, 0)[0]);
      expect(g.spitze[0], `Bild ${i}`).toBeGreaterThan(scheren + 30);
      expect(g.spitze[0] * einheit, `Bild ${i}`).toBeGreaterThan(2.1);
      expect(g.spitze[0] * einheit, `Bild ${i}`).toBeLessThan(2.4);
    }
  });

  it('im Tod sinkt der Schweif in einem Zug nach hinten, je Bild höchstens eine Unit', () => {
    const einheit = (0.45 * 172) / 774 / 45.3, orte = Array.from({ length: 17 }, (_v, i) => gerippe(stirbt(i)).spitze);
    for (let i = 1; i < 17; i++) {
      expect(orte[i][0], `Bild ${i}`).toBeLessThanOrEqual(orte[i - 1][0] + 1);
      expect(Math.hypot(orte[i][0] - orte[i - 1][0], orte[i][1] - orte[i - 1][1]) * einheit, `Bild ${i}`).toBeLessThan(1);
    }
  });
});
