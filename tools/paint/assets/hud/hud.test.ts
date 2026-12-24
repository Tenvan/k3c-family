// Die Anzeige sucht ihre Blätter beim Namen (rust/crates/k3c-game/src/hud/leanart.rs): Fehlt eins, bleibt die Stelle leer.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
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
    expect(namen('vorrat')).toEqual(['holz', 'stein', 'kupfer', 'eisen', 'kristall']);
    expect(namen('balken')).toEqual(['rahmen', 'boss', 'reise', 'verlust']);
    expect([namen('taste'), namen('muenze'), namen('funke')]).toEqual([['a', 'oben', 'kappe'], ['dreht'], ['ruhe']]);
  });

  it('jedes Zeichen der Inselkarte und jeder Grad hat ein Bild', () => {
    expect(namen('karte').sort()).toEqual(['burg', 'flasche', 'gegner', 'koenig-blau', 'koenig-rot', 'portal', 'treppe', 'ziel']);
    const grade = JSON.parse(readFileSync(path.join(import.meta.dirname, '../../../../data/difficulty.json'), 'utf8')) as { grades: Record<string, unknown> };
    expect(namen('siegel').sort()).toEqual(Object.keys(grade.grades).sort());
  });
});
