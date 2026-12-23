// Alle Listen der Stücke: eindeutige Kennungen (= Ordner unter gemalt/) und passende Zusätze. Es wird nichts gemalt.
import { describe, expect, it } from 'vitest';
import { gruppen, lade } from './registry';

const listen = await Promise.all(gruppen().map(async (g) => ({ gruppe: g, stuecke: await lade(g) })));
const stuecke = listen.flatMap((l) => l.stuecke);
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
      if (grund !== name && s.bewegungen[grund]?.frames !== b.frames) falsch.push(`${s.id} ${name}`);
    }
    expect(falsch).toEqual([]);
  });
});
