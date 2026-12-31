// Die Anzeige sucht ihre Blätter beim Namen (rust/crates/k3c-game/src/hud/leanart.rs): Fehlt eins, bleibt die Stelle leer.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Ebenen } from '../../core';
import { stuecke } from './index';

const namen = (id: string) => Object.keys(stuecke.find((s) => s.id === `anzeige/${id}`)?.bewegungen ?? {});

describe('Blätter der Anzeige', () => {
  it('jeder Skill hat ein Medaillon, jeder Zustand einen Kranz', () => {
    const daten = JSON.parse(readFileSync(path.join(import.meta.dirname, '../../../../data/monarch.json'), 'utf8')) as { skills: Record<string, unknown> };
    const skills = Object.keys(daten.skills);
    expect(skills.length).toBeGreaterThan(0);
    expect(namen('medaillon').sort()).toEqual([...skills, 'kranz', 'kranz-silber', 'kranz-dunkel', 'wahl', 'zeiger'].sort());
  });

  it('Beutel, Tageszeichen, Vorrat, Balken und Tasten sind vollständig', () => {
    expect(namen('beutel')).toEqual(['leer', 'wenig', 'halb', 'viel', 'prall']);
    expect(namen('zeichen')).toEqual(['tag', 'abend', 'nacht', 'welle', 'wald', 'hoehle', 'mine', 'eisen', 'kristall', 'augen']);
    expect(namen('auge')).toEqual(['auf']);
    expect(namen('uhr')).toEqual(['himmel', 'spitze']);
    expect(namen('vorrat')).toEqual(['holz', 'stein', 'kupfer', 'eisen', 'kristall']);
    expect(namen('balken')).toEqual(['rahmen', 'boss', 'reise', 'verlust']);
    expect([namen('taste'), namen('muenze'), namen('funke')]).toEqual([['a', 'oben', 'kappe'], ['dreht'], ['ruhe']]);
  });

  it('jedes Zeichen der Inselkarte und jeder Grad hat ein Bild', () => {
    expect(namen('karte').sort()).toEqual(['burg', 'gegner', 'koenig-blau', 'koenig-rot', 'portal', 'treppe']);
    const grade = JSON.parse(readFileSync(path.join(import.meta.dirname, '../../../../data/difficulty.json'), 'utf8')) as { grades: Record<string, unknown> };
    expect(namen('siegel').sort()).toEqual(Object.keys(grade.grades).sort());
  });

  it('jede Marke des Radars hat ein eigenes Zeichen, das Band Licht und Unterlage', () => {
    expect(namen('radar').sort()).toEqual([
      'ader-eisen', 'ader-kristall', 'ader-kupfer', 'ader-stein', 'ausgang', 'boss', 'burg', 'eigen', 'gegner', 'hafen',
      'koenig-blau', 'koenig-blau-gestuerzt', 'koenig-rot', 'koenig-rot-gestuerzt', 'portal', 'schar', 'treppe-ab', 'treppe-auf',
    ]);
    expect(namen('radar-band')).toEqual(['licht', 'bahn-links', 'bahn-mitte', 'bahn-rechts']);
  });

  it('die Zeichen des Radars unterscheiden sich am Umriss, nicht nur an der Farbe', () => {
    const radar = stuecke.find((s) => s.id === 'anzeige/radar')!, aehnlich: string[] = [];
    // Umriss als Raster um den Fußpunkt; verglichen wird der Anteil der Felder, die nur eines der beiden Zeichen deckt
    const raster = (e: Ebenen): boolean[] => {
      const r: boolean[] = [], { w, h, d } = e.farbe;
      for (let y = Math.round(e.fy) - 130; y < e.fy + 20; y += 3) for (let x = Math.round(e.fx) - 80; x < e.fx + 80; x += 3) r.push(x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0.8);
      return r;
    };
    const umrisse = Object.entries(radar.bewegungen).filter(([n]) => n !== 'eigen').map(([n, b]) => ({ n, r: raster(b.male(0, 1)) }));
    umrisse.forEach((a, i) => umrisse.slice(i + 1).forEach((b) => {
      const nur = a.r.filter((v, k) => v !== b.r[k]).length, beide = a.r.filter((v, k) => v && b.r[k]).length;
      if (nur / (nur + beide) < 0.12) aehnlich.push(`${a.n} ~ ${b.n}`);
    }));
    expect(aehnlich).toEqual([]);
  }, 60_000); // malt 17 Zeichen

  it('die Mitte der Unterlage kachelt ohne Naht', () => {
    const e = stuecke.find((s) => s.id === 'anzeige/radar-band')!.bewegungen['bahn-mitte'].male(0, 1), { w, h, d } = e.farbe;
    for (let y = 0; y < h; y++) expect(Math.abs(d[y * w * 4 + 3] - d[(y * w + w - 1) * 4 + 3]), `Zeile ${y}`).toBeLessThan(0.12);
  });
});
