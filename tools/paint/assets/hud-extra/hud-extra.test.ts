// Wächter der Tasten: vollständig, je ein Bild, dieselbe Dichte wie `anzeige/taste`, und keine Taste doppelt gemalt.
import { describe, expect, it } from 'vitest';
import { stuecke as anzeige } from '../hud';
import { stuecke } from './index';

const [pad] = stuecke, taste = anzeige.find((s) => s.id === 'anzeige/taste');

describe('Tasten am Controller', () => {
  it('liefert genau die Tasten, die der Anzeige fehlen', () => {
    expect(pad.id).toBe('anzeige/taste-pad');
    expect(Object.keys(pad.bewegungen).sort()).toEqual(['b', 'links', 'menue', 'rechts', 'rs', 'unten', 'x', 'y']);
    expect(Object.keys(pad.bewegungen).filter((n) => n in (taste?.bewegungen ?? {}))).toEqual([]);
  });

  it('passt in Dichte und Blattgröße zur Taste A', () => {
    const a = taste?.bewegungen.a.male(0, 1).farbe, x = pad.bewegungen.x.male(0, 1).farbe;
    expect(pad.masstab).toBe(taste?.masstab);
    expect([x.w, x.h]).toEqual([a?.w, a?.h]);
  });

  it('steht still: ein Bild je Taste', () => {
    expect(Object.values(pad.bewegungen).map((b) => b.frames)).toEqual(Array.from({ length: 8 }, () => 1));
  });
});
