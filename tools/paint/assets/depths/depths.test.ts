// Wächter der Rohstoffe unter Tage: Namen, unter denen das Spiel sie sucht, ein Bild `idle` je Stück, Rohstoffe mit Glanz,
// Höhen nach data/sizes.json, und alles zusammen bleibt klein.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MASSSTAB, type Ebenen } from '../../core';
import { flammenspur, RADIEN } from './fireTrail';
import { flaechenschlag, SCHLAGRADIEN } from './groundSlam';
import { stuecke as bau } from '../lair';
import { stuecke as tiefe } from './index';

const WURZEL = resolve(import.meta.dirname, '../../../..'), GEMALT = resolve(WURZEL, 'public/grafik/gemalt');
const lies = (datei: string): string => readFileSync(resolve(WURZEL, datei), 'utf8');
/** Hier wählt das Spiel Rohstoffe, Felsen, Büsche und den Bau aus. */
const AUSWAHL = ['nature.rs', 'plan_lair.rs'].map((datei) => `rust/crates/k3c-game/src/props/${datei}`);
/** Grenze des Auftrags in MiB. */
const GRENZE = 25;
const ROHSTOFFE = ['ader-stein', 'ader-kupfer', 'ader-eisen', 'ader-kristall', 'ader-kristall-violett', 'ader-kristall-gruen', 'erzbrocken'];
const ORTE = ['hoehlenbusch', 'felsen-b', 'felsen-c', 'bau'];
const EFFEKTE = [...flammenspur, ...flaechenschlag].map((s) => s.id);
const objekte = [...tiefe, ...bau].filter((s) => !EFFEKTE.includes(s.id));
const namen = objekte.map((s) => s.id.replace('objekte/', ''));

interface Blatt { frames: number; spalten: number; frameW: number; frameH: number; rahmen: number[]; normalen?: string; glut?: string }
interface Groessen { bezugPx: number; stufen: Record<string, { m: number }>; assets: Record<string, { stufe: string }> }
const blatt = (name: string) => (JSON.parse(readFileSync(resolve(GEMALT, 'objekte', name, 'manifest.json'), 'utf8')) as { animationen: { idle: Blatt } }).animationen.idle;
const speicher = (a: Blatt) => (a.frameW * a.spalten * a.frameH * Math.ceil(a.frames / a.spalten) * (1 + (a.normalen ? 1 : 0) + (a.glut ? 1 : 0)) * 4 * 21) / 16 / 2 ** 20;

describe('gemalte Rohstoffe der Tiefe', () => {
  it('malt genau die Rohstoffe und Orte der Tiefe', () => {
    expect([...namen].sort()).toEqual([...ROHSTOFFE, ...ORTE].sort());
  });

  it('kennt nur die Bewegung `idle`, weil das Spiel Objekte nur darunter sucht', () => {
    for (const s of objekte) expect(Object.keys(s.bewegungen), s.id).toEqual(['idle']);
  });

  it('heißt so, wie das Spiel das Stück sucht', () => {
    const spiel = AUSWAHL.map(lies).join('\n');
    expect(namen.filter((n) => !spiel.includes(`"${n}"`))).toEqual([]);
  });

  describe.skipIf(!namen.every((n) => existsSync(resolve(GEMALT, 'objekte', n, 'manifest.json'))))('gemalte Blätter', () => {
    it('tragen Normalen, und jeder Rohstoff glänzt', () => {
      expect(namen.filter((n) => !blatt(n).normalen)).toEqual([]);
      expect(ROHSTOFFE.filter((n) => !blatt(n).glut)).toEqual([]);
    });

    it('stehen auf der Gehlinie, höchstens eine halbe Unit davor', () => {
      for (const n of namen) {
        const [, y, , h] = blatt(n).rahmen;
        expect(y + h, n).toBeGreaterThan(0);
        expect(y + h, n).toBeLessThan(16);
      }
    });

    it('der Höhlenbusch ist so hoch wie seine Stufe in data/sizes.json (±20 %)', () => {
      const { bezugPx, stufen, assets } = JSON.parse(lies('data/sizes.json')) as Groessen;
      const soll = stufen[assets['objekte/hoehlenbusch'].stufe].m * bezugPx, hoehe = -blatt('hoehlenbusch').rahmen[1];
      expect(Math.abs(hoehe / soll - 1)).toBeLessThan(0.2);
    });

    it(`bleiben zusammen unter ${GRENZE} MiB Grafikspeicher`, () => {
      expect(namen.reduce((s, n) => s + speicher(blatt(n)), 0)).toBeLessThan(GRENZE);
    });
  });
});

/** Festes im Bild: äußerste deckende Punkte links und rechts vom Fußpunkt, in Units. */
function weite(e: Ebenen, dichte: number, ab = 0.5): [number, number] {
  let l = 1e9, r = -1e9;
  for (let y = 0; y < e.farbe.h; y++) for (let x = 0; x < e.farbe.w; x++) if (e.farbe.d[(y * e.farbe.w + x) * 4 + 3] > ab) [l, r] = [Math.min(l, x), Math.max(r, x + 1)];
  return [(l - e.fx) / dichte, (r - e.fx) / dichte];
}

describe('brennender Boden der Bosse', () => {
  const [riss, feuer] = flammenspur;

  it('der Riss deckt den Schadensbereich auf 0,1 Units genau', () => {
    for (const [name, radius] of Object.entries(RADIEN)) for (const bild of [0, 3, 7]) {
      const [l, r] = weite(riss.bewegungen[name].male(bild, 8), riss.masstab ?? MASSSTAB);
      expect(Math.abs(l + radius), `${name} links`).toBeLessThan(0.1);
      expect(Math.abs(r - radius), `${name} rechts`).toBeLessThan(0.1);
    }
  });

  it('keine Kante des Risses weicht irgendwo sichtbar in die Fläche zurück', () => {
    // Die Kruste muss in der Mitte des Wegs von Rand zu Rand reichen, ohne Lücke
    const e = riss.bewegungen.breit.male(0, 8), y = Math.floor(e.fy), d = riss.masstab ?? MASSSTAB, luecken: number[] = [];
    for (let x = Math.ceil(e.fx - 2.85 * d); x < e.fx + 2.85 * d; x++) if (e.farbe.d[(y * e.farbe.w + x) * 4 + 3] < 0.9) luecken.push(x);
    expect(luecken).toEqual([]);
  });

  it('die Flammen bleiben niedrig: unter zwei Units hoch', () => {
    for (const b of Object.values(feuer.bewegungen)) expect(b.male(0, 16).fy / (feuer.masstab ?? MASSSTAB)).toBeLessThan(2);
  });
});

describe('Flächenschlag der Bosse', () => {
  const [riss, , brocken] = flaechenschlag, dichte = riss.masstab ?? MASSSTAB;

  it('der Riss läuft nach außen und endet auf 0,1 Units genau am Rand', () => {
    const breit = (name: string, i: number) => weite(riss.bewegungen[name].male(i, riss.bewegungen[name].frames), dichte, 0.25);
    for (const [name, radius] of Object.entries(SCHLAGRADIEN)) {
      const [l, r] = breit(name, riss.bewegungen[name].frames - 1);
      expect(Math.abs(l + radius), `${name} links`).toBeLessThan(0.1);
      expect(Math.abs(r - radius), `${name} rechts`).toBeLessThan(0.1);
    }
    const anfang = breit('schmal', 0)[1];
    expect(anfang).toBeGreaterThan(0.3);
    expect(anfang).toBeLessThan(SCHLAGRADIEN.schmal * 0.6);
  }, 30_000);

  it('die Brocken haben ihren Fußpunkt in der Mitte, damit sie sich im Flug um sich selbst drehen', () => {
    for (const [name, b] of Object.entries(brocken.bewegungen)) for (let i = 0; i < b.frames; i++) {
      const [l, r] = weite(b.male(i, b.frames), MASSSTAB);
      expect(Math.abs(l + r) / 2, `${name} ${i}`).toBeLessThan(0.15);
      expect(r - l, `${name} ${i}`).toBeLessThan(1.2);
    }
  });
});
