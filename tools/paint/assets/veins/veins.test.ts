// Wächter der Abbauorte: Jede Ader hat ihr Blatt unmarkiert und markiert, überragt den König und jeden Zierkristall auf der Spielebene,
// die Farben der Kristall-Ader kommen als Licht über ein gemeinsames Blatt, und je Tiefe bleibt die Gruppe klein.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { M, MASSSTAB } from '../../core';
import { lade } from '../../registry';

const WURZEL = resolve(import.meta.dirname, '../../../..'), GEMALT = resolve(WURZEL, 'public/grafik/gemalt');
const lies = <T>(datei: string): T => JSON.parse(readFileSync(resolve(WURZEL, datei), 'utf8')) as T;
/** Gruppe → Tiefe und Adern. */
const ORTE = {
  'veins-cave': { tiefe: 'cave', adern: ['ader-stein'] }, 'veins-mine': { tiefe: 'mine', adern: ['ader-kupfer'] }, 'veins-ironhold': { tiefe: 'ironhold', adern: ['ader-eisen'] },
  'veins-crystal': { tiefe: 'crystal', adern: ['ader-kristall'] },
} as const;
/** Was das Spiel über die Kristall-Ader addiert. */
const LEBEN = ['ader-kristall-licht', 'ader-kristall-schein', 'ader-kristall-funkeln'], FARBEN = ['blau', 'violett', 'gruen'];
/** Größter Zierkristall auf der Spielebene (`geode-1`), Breite und Höhe in Punkten. */
const GEODE = [234, 135];
/** Grafikspeicher je Tiefe in MiB, entpackt. */
const GRENZE = 4;

interface Blatt { frames: number; spalten: number; frameW: number; frameH: number; rahmen: number[]; normalen?: string; glut?: string; punkte?: Record<string, unknown> }
const blaetter = (name: string) => lies<{ masstab: number; animationen: Record<string, Blatt> }>(resolve(GEMALT, 'objekte', name, 'manifest.json'));
const speicher = (a: Blatt) => (a.frameW * a.spalten * a.frameH * Math.ceil(a.frames / a.spalten) * (1 + (a.normalen ? 1 : 0) + (a.glut ? 1 : 0)) * 4 * 21) / 16 / 2 ** 20;

describe.each(Object.entries(ORTE))('%s', (gruppe, { tiefe, adern }) => {
  const namen = [...adern, ...(tiefe === 'crystal' ? LEBEN : [])];

  it('malt jede Ader unmarkiert und mit dem Zeichen des Auftrags', async () => {
    const stuecke = await lade(gruppe);
    expect(stuecke.map((s) => s.id).sort()).toEqual(namen.map((n) => `objekte/${n}`).sort());
    for (const n of adern) expect(Object.keys(stuecke.find((s) => s.id === `objekte/${n}`)!.bewegungen), n).toEqual(['idle', 'idle+markiert']);
  });

  it('heißt so, wie das Spiel die Ader sucht, und lädt nur in ihrer Tiefe', () => {
    const spiel = readFileSync(resolve(WURZEL, 'rust/crates/k3c-game/src/props/nature.rs'), 'utf8');
    expect(adern.filter((n) => !spiel.includes(`"${n}"`))).toEqual([]);
    expect(lies<{ groups: Record<string, string[]> }>('data/painted-packs.json').groups[gruppe]).toEqual([tiefe]);
  });

  describe.skipIf(!namen.every((n) => existsSync(resolve(GEMALT, 'objekte', n, 'manifest.json'))))('gemalte Blätter', () => {
    it('überragen den König zu Pferd und jeden Zierkristall und stehen auf der Gehlinie', () => {
      for (const n of adern) {
        const { idle } = blaetter(n).animationen, [, y, w, h] = idle.rahmen, k = MASSSTAB / 32;
        expect(-y * k, `${n} hoch`).toBeGreaterThan(M);
        expect(w * k, `${n} breit`).toBeGreaterThan(tiefe === 'crystal' ? GEODE[0] * 1.3 : M * 1.3);
        expect(-y * k, `${n} über der Geode`).toBeGreaterThan(GEODE[1] * 1.3);
        expect(y + h, `${n} Fuß`).toBeGreaterThan(0);
        expect(y + h, `${n} Fuß`).toBeLessThan(16);
        expect(idle.normalen, n).toBeTruthy();
      }
    });

    it('das Zeichen brennt: Glut und Merkpunkt der Laterne', () => {
      for (const n of adern) {
        const z = blaetter(n).animationen['idle+markiert'];
        expect(z.glut, n).toBeTruthy();
        expect(z.punkte?.laterne, n).toBeTruthy();
      }
    });

    it(`bleiben zusammen unter ${GRENZE} MiB Grafikspeicher`, () => {
      expect(namen.flatMap((n) => Object.values(blaetter(n).animationen)).reduce((s, a) => s + speicher(a), 0)).toBeLessThan(GRENZE);
    });
  });
});

describe('Leben der Kristall-Ader', () => {
  it('Licht und Schein tragen die Namen der Varianten im Level', async () => {
    const stuecke = await lade('veins-crystal'), spiel = readFileSync(resolve(WURZEL, 'rust/crates/k3c-game/src/props/nature.rs'), 'utf8');
    expect(FARBEN.filter((f) => !spiel.includes(`"${f}"`))).toEqual([]);
    for (const n of LEBEN.slice(0, 2)) expect(Object.keys(stuecke.find((s) => s.id === `objekte/${n}`)!.bewegungen), n).toEqual(FARBEN);
  });

  it.skipIf(!['ader-kristall', ...LEBEN].every((n) => existsSync(resolve(GEMALT, 'objekte', n, 'manifest.json'))))('Licht und Schein sind eine einzige Lage, die Spitzen haben Merkpunkte', () => {
    for (const n of LEBEN.slice(0, 2)) for (const f of FARBEN) expect([blaetter(n).animationen[f].normalen, blaetter(n).animationen[f].glut], `${n} ${f}`).toEqual([undefined, undefined]);
    expect(Object.keys(blaetter('ader-kristall').animationen.idle.punkte ?? {}).sort()).toEqual(['funkeln-1', 'funkeln-2', 'funkeln-3', 'funkeln-4', 'funkeln-5', 'funkeln-6', 'funkeln-7', 'funkeln-8', 'licht']);
  });
});
