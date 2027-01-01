// Gegner des Nils: gleiche Bewegungen, Bildzahlen und Takte wie die Gegner, die sie ersetzen; das Bild des Treffers reißt am Rand nicht ab, Füße rutschen nicht.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MASSSTAB, type Bild, type Stueck } from '../../core';
import { packe } from '../../core/pack';
import { stuecke as wald } from '../foes';
import { stuecke as hoehle } from '../foes-cave';
import { stuecke as mine } from '../foes-mine';
import { stuecke } from './index';
import { BISS, beisst, lauf, steht } from './scarabPose';

/** Ersatz → Vorbild und Bild des Treffers im Angriff. */
const ERSETZT: Record<string, [string, number]> = {
  'gegner/grabraeuber': ['gegner/gier', 5], 'gegner/schakalkrieger': ['gegner/goblin', 5], 'gegner/krokodilschuetze': ['gegner/goblin-bogenschuetze', 8], 'gegner/koenigsskorpion': ['gegner/alphawolf', 5],
  'gegner/grabwaechter': ['gegner/skelett', 6], 'gegner/seelenvogel': ['gegner/fledermaus', 7], 'gegner/steinwaechter': ['gegner/hoehlentroll', 7], 'gegner/skarabaeen': ['gegner/rattenschwarm', 6],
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

describe('Gegner des Nils', () => {
  it('jeder Gegner steht in der Tabelle', () => {
    expect(stuecke.map((s) => s.id).sort()).toEqual(Object.keys(ERSETZT).sort());
  });

  it.each(Object.entries(ERSETZT))('%s bewegt sich im Takt von %s', (neu, [alt]) => {
    const a = hole(neu, stuecke), b = hole(alt, [...wald, ...hoehle, ...mine]);
    expect(takt(a)).toEqual(takt(b));
    expect(Object.keys(a.bewegungen.angriff.punkte!(0, 16))).toEqual(Object.keys(b.bewegungen.angriff.punkte!(0, 16)));
  });

  it.each(stuecke.map((s) => [s.id, s] as const))('%s: das Bild des Treffers reißt am Rand nicht ab', { timeout: 60_000 }, (id, s) => {
    const b = s.bewegungen.angriff, e = b.male(ERSETZT[id][1], b.frames), { frameW, frameH } = packe([e], s.masstab ?? MASSSTAB);
    expect(Math.max(amRand(e.farbe), e.glut ? amRand(e.glut) : 0)).toBeLessThan(0.03);
    expect(speicher(b.frames, frameW, frameH)).toBeLessThan(16);
  });

  it.each([['gegner/koenigsskorpion', 'lauf', 12], ['gegner/krokodilschuetze', 'death', 7]] as const)('%s, %s: auch das weiteste Bild %i passt ins Feld', { timeout: 60_000 }, (id, name, i) => {
    const b = hole(id, stuecke).bewegungen[name];
    expect(amRand(b.male(i, b.frames).farbe)).toBeLessThan(0.03);
  });

  // Die Blätter sind nicht eingecheckt; geprüft wird, was gerade gemalt ist
  it.skipIf(!stuecke.every((s) => existsSync(manifest(s.id))))('jeder Gegner bleibt unter 26 MiB, jede Bewegung unter 16', () => {
    for (const s of stuecke) {
      const m = JSON.parse(readFileSync(manifest(s.id), 'utf8')).animationen as Record<string, { frames: number; frameW: number; frameH: number }>, mib = Object.values(m).map((a) => speicher(a.frames, a.frameW, a.frameH));
      expect(Math.max(...mib), s.id).toBeLessThan(16);
      expect(mib.reduce((q, a) => q + a, 0), s.id).toBeLessThan(26);
    }
  });

  it('die Beine der Skarabäen laufen am Boden genau mit dem Weg zurück', () => {
    const weg = 1000, a = lauf(0.02, weg).vorn, z = lauf(0.06, weg).vorn;
    expect(a.fuesse[0][0] - z.fuesse[0][0]).toBeCloseTo(0.04 * weg, 3);
    expect(a.fuesse[0][1]).toBe(z.fuesse[0][1]);
  });

  it('der vorderste Skarabäus ist beim Treffer weit vorn und kehrt in den Stand zurück', () => {
    const x = (i: number) => beisst(i).vorn.x;
    expect(x(BISS)).toBeGreaterThan(x(BISS - 2) + 120);
    expect(x(15)).toBeCloseTo(steht(0.25).vorn.x, 3);
  });
});
