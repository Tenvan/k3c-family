// Generator der Klänge (B-1338): Bausteine der Schleifen, Liste der Klänge und ihr Vertrag mit dem Spiel.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { mischeSpur } from './dayTrack';
import { drehe, schliesse } from './desk';
import { SR, stereo } from './dsp/core';
import { naht } from './encode';
import { klaenge } from './registry';

const wurzel = path.resolve(import.meta.dirname, '../..');
const lies = (p: string): string => readFileSync(path.join(wurzel, p), 'utf8');

/** Rampe 1, 2, 3 … auf beiden Kanälen (rechts negativ). */
function rampe(n: number) {
  const s = stereo(n);
  for (let i = 0; i < n; i++) { s.l[i] = i + 1; s.r[i] = -(i + 1); }
  return s;
}

describe('Schleifen', () => {
  it('schliesse legt den Nachklang auf den Anfang', () => {
    const s = schliesse(rampe(6), 4);
    expect([...s.l]).toEqual([1 + 5, 2 + 6, 3, 4]);
    expect([...s.r]).toEqual([-6, -8, -3, -4]);
  });

  it('drehe verlegt den Einstieg, ohne Samples zu verlieren', () => {
    expect([...drehe(rampe(4), 1 / SR).l]).toEqual([2, 3, 4, 1]);
  });

  it('naht erkennt einen Sprung an der Nahtstelle', () => {
    const rund = stereo(SR), kaputt = stereo(SR);
    for (let i = 0; i < SR; i++) {
      const w = Math.sin((2 * Math.PI * 200 * i) / SR), x = Math.sin((2 * Math.PI * 200.3 * i) / SR);
      rund.l[i] = rund.r[i] = w; kaputt.l[i] = kaputt.r[i] = x;
    }
    expect(naht(rund)).toBeLessThanOrEqual(1.01);
    expect(naht(kaputt)).toBeGreaterThan(5);
  });
});

describe('Klänge', () => {
  const alle = klaenge();

  it('haben eindeutige Namen, eine Datei und eine Zeile mit Herkunft', () => {
    const readme = lies('public/audio/README.md');
    expect(new Set(alle.map((k) => k.name)).size).toBe(alle.length);
    for (const k of alle) {
      const datei = `selbst-erzeugt-${k.name}.ogg`;
      expect(existsSync(path.join(wurzel, 'public/audio', datei)), datei).toBe(true);
      expect(readme, datei).toContain(`| ${datei} |`);
    }
  });

  it('sind alle im Register des Spiels als erste Wahl vergeben', () => {
    const slots = (JSON.parse(lies('data/sounds.json')) as { slots: { bus?: string; wahl: { datei: string }[] }[] }).slots;
    const klingt = new Map(slots.flatMap((s) => (s.wahl[0] ? [[s.wahl[0].datei, s.bus] as const] : [])));
    for (const k of alle) expect(klingt.get(`audio/selbst-erzeugt-${k.name}.ogg`), k.name).toBe('musik' in k ? 'music' : 'ambient');
  });

  it('halten den Kampf leise und Warnung wie Entwarnung einmalig', () => {
    const von = (name: string) => alle.find((k) => k.name === name)!;
    expect(von('musik-kampf').lufs).toBeLessThanOrEqual(von('musik-warnung').lufs - 7);
    expect(alle.filter((k) => !k.schleife).map((k) => k.name)).toEqual(['musik-warnung', 'musik-entwarnung']);
  });

  it('sind so lang, wie das Spiel es erwartet', () => {
    const zeiten = (JSON.parse(lies('data/sounds.json')) as { mischung: { uebergaenge: Record<string, number> } }).mischung.uebergaenge;
    for (const [name, schluessel] of [['musik-warnung', 'warnungDauer'], ['musik-entwarnung', 'entwarnungDauer']]) {
      const k = alle.find((x) => x.name === name)!;
      expect('musik' in k && k.musik().laenge, name).toBeCloseTo(zeiten[schluessel], 1);
    }
  });
});

describe('Mitschnitt', () => {
  it('beginnt Stimmen mit dem ersten hörbaren Pegel, wiederholt Schleifen und lässt Einmaliges enden', () => {
    const eins = stereo(SR / 100).l.fill(1), klang = { l: eins, r: eins };
    const zeile = (laut: number): [string, string, number, boolean][] => [['m1', 'a', laut, true], ['u1', 'b', laut / 2, false]];
    const aus = mischeSpur({ takt: 100, spur: [zeile(0), zeile(1), zeile(1), []] }, () => klang);
    const n = SR / 100;
    expect(aus.l.length).toBe(4 * n);
    expect(aus.l[n - 1]).toBe(0);
    expect(aus.l[n]).toBe(1); // das Einmalige setzt voll ein, die Schleife blendet auf
    expect(aus.l[2 * n + 10]).toBeCloseTo(0.5, 5); // nur die Schleife läuft weiter
    expect(aus.l[4 * n - 1]).toBeLessThan(0.01);
  });
});
