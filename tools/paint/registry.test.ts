// Alle Listen der Stücke: eindeutige Kennungen (= Ordner unter gemalt/) und passende Zusätze. Es wird nichts gemalt.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { gruppen, lade, UNWIRED } from './registry';

const listen = await Promise.all(gruppen().map(async (g) => ({ gruppe: g, stuecke: await lade(g) })));
const stuecke = listen.flatMap((l) => l.stuecke);
const PACKS = path.join(import.meta.dirname, '../../data/painted-packs.json');
const doppelt = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) !== i);

describe('registry', () => {
  it.each(listen)('Gruppe $gruppe hat Stücke mit eindeutigen Kennungen', ({ stuecke: liste }) => {
    expect(liste.length).toBeGreaterThan(0);
    expect(doppelt(liste.map((s) => s.id))).toEqual([]);
    for (const s of liste) expect(s.id).toMatch(/^[a-z0-9-]+\/[a-z0-9-]+$/);
  });

  it('vergibt keine Kennung in zwei Gruppen', () => {
    expect(doppelt(stuecke.map((s) => s.id))).toEqual([]);
  });

  // `name+zusatz` liegt Bild für Bild über `name`, `name@variante` ersetzt es
  it('Zusätze und Varianten haben so viele Bilder wie ihre Bewegung', () => {
    const falsch: string[] = [];
    for (const s of stuecke) for (const [name, b] of Object.entries(s.bewegungen)) {
      const grund = name.split(/[+@]/)[0];
      // Ein Stück nur aus Varianten (Banner je Spieler) hat keine Bewegung darunter: Dann zählt die erste Variante
      const nurVarianten = Object.keys(s.bewegungen).every((n) => n.startsWith(`${grund}@`));
      const soll = nurVarianten ? Object.values(s.bewegungen)[0] : s.bewegungen[grund];
      if (grund !== name && soll?.frames !== b.frames) falsch.push(`${s.id} ${name}`);
    }
    expect(falsch).toEqual([]);
  });

  // Das Spiel prüft beim Start jedes Stück der Liste `pieces`. Ein neues Stück, das dort fehlt, vermisste niemand; ein
  // entferntes, das noch dort steht, hielte den Start an.
  it('painted-packs.json nennt genau die Stücke, die das Spiel verlangt', () => {
    const { pieces } = JSON.parse(readFileSync(PACKS, 'utf8')) as { pieces: Record<string, string[]> };
    const liste = Object.entries(pieces).flatMap(([g, namen]) => namen.map((n) => `${g}/${n}`));
    const gemalt = stuecke.map((s) => s.id).filter((id) => !UNWIRED.test(id.split('/')[0]));
    const tun = 'data/painted-packs.json › pieces: Gruppe → Namen, je Gruppe eine Zeile, sortiert';
    expect(gemalt.filter((id) => !liste.includes(id)), `Diese Stücke eintragen in ${tun}`).toEqual([]);
    expect(liste.filter((id) => !gemalt.includes(id)), `Diese Stücke streichen aus ${tun}`).toEqual([]);
    expect(doppelt(liste), `Doppelt in ${tun}`).toEqual([]);
    for (const [g, namen] of Object.entries(pieces)) expect(namen, `${g} sortieren in ${tun}`).toEqual([...namen].sort());
  });
});
