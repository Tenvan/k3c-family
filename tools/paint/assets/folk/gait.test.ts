// Gangarten des Volks (B-1420): Der stehende Fuß bleibt auf der Stelle, im Gehen ist immer ein Fuß am Boden, im Laufen gibt es eine Flugphase.
import { describe, expect, it } from 'vitest';
import { MASSSTAB, type Bewegung } from '../../core';
import { bummelt, ruht } from './craftsman';
import { stuecke } from './index';
import { gerippe, plus, richtung, type Haltung, type P2 } from './pose';

const LEUTE = ['bauer', 'handwerker', 'bogenschuetze', 'krieger', 'elite-bogenschuetze', 'elite-krieger'];
/** Erlaubtes Rutschen des stehenden Fußes in Bildpunkten. */
const RUTSCH = 2;

const von = (id: string): Record<string, Bewegung> => {
  const st = stuecke.find((s) => s.id === `truppen/${id}`);
  if (!st) throw new Error(`${id} fehlt`);
  return st.bewegungen;
};
/** Lage der Sohle je Bild: x und Höhe über dem Boden, in Bildpunkten. */
function sohlen(b: Bewegung, name: 'nah' | 'fern'): { x: number; hoch: number }[] {
  return Array.from({ length: b.frames }, (_v, i) => {
    const p = b.punkte?.(i, b.frames)[name];
    if (!p) throw new Error(`Merkpunkt ${name} fehlt`);
    return { x: p[0] * MASSSTAB, hoch: -p[1] * MASSSTAB };
  });
}
const steht = (s: { hoch: number }) => s.hoch < 0.05;
/** Größte Abweichung des stehenden Fußes von seiner Stelle in der Welt, über alle Standphasen. */
function rutscht(b: Bewegung, name: 'nah' | 'fern'): number {
  const s = sohlen(b, name), schritt = ((b.weg ?? 0) * MASSSTAB) / b.frames, n = b.frames;
  let ab = s.findIndex((p, i) => steht(p) && !steht(s[(i + n - 1) % n])), schlimmst = 0;
  if (ab < 0) throw new Error(`${name}: keine Standphase`);
  const anfang = s[ab].x;
  for (let k = 0; steht(s[ab % n]); ab++, k++) schlimmst = Math.max(schlimmst, Math.abs(s[ab % n].x + k * schritt - anfang));
  return schlimmst;
}

const GANGARTEN = [...LEUTE.flatMap((id) => ['gang', 'eilig', 'lauf'].map((g): [string, string] => [id, g])), ['landstreicher', 'lauf'] as [string, string]];

describe.each(GANGARTEN)('%s: %s', (id, name) => {
  const b = von(id)[name];
  it('hält den stehenden Fuß auf der Stelle', () => {
    expect(b.weg).toBeGreaterThan(0);
    for (const fuss of ['nah', 'fern'] as const) expect(rutscht(b, fuss)).toBeLessThanOrEqual(RUTSCH);
  });
  it('setzt die Füße genau einen halben Umlauf versetzt', () => {
    const nah = sohlen(b, 'nah'), fern = sohlen(b, 'fern'), halb = b.frames / 2;
    nah.forEach((p, i) => expect(Math.abs(p.x - fern[(i + halb) % b.frames].x)).toBeLessThan(0.1));
  });
  it('hat die richtigen Füße am Boden', () => {
    const nah = sohlen(b, 'nah'), fern = sohlen(b, 'fern'), flug = nah.filter((p, i) => !steht(p) && !steht(fern[i])).length;
    if (name === 'lauf' && id !== 'landstreicher') expect(flug).toBeGreaterThan(0);
    else expect(flug).toBe(0);
  });
});

/** Unterste deckende Zeile eines Bilds unter dem Fußpunkt. */
function unten(b: Bewegung, i: number): number {
  const { farbe: { d, w, h }, fy } = b.male(i, b.frames);
  for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 0.5) return y - Math.round(fy);
  return h;
}
/** Kopf des Hammers in Einheiten ab Fußpunkt. */
function hammerkopf(h: Haltung): P2 {
  const { nahArm } = gerippe(h);
  return plus(nahArm.hand, richtung(h.wz, 200));
}

describe('Bewegungen des Volks', () => {
  it.each(['bauer', 'handwerker', 'bogenschuetze', 'krieger', 'elite-krieger'])('%s sticht beim Abstoßen nicht mit der Spitze in den Boden', (id) => {
    const b = von(id).lauf;
    expect(unten(b, 4) - unten(b, 0)).toBeLessThanOrEqual(1); // Bild 0 und 4: aufgesetzt und kurz vor dem Abheben
  });
  it('hebt den Hammer beim Halten nicht vom Knie vor die Brust', () => {
    const [, stand] = hammerkopf(ruht(0));
    for (let i = 0; i < 12; i++) expect(Math.abs(hammerkopf(bummelt(i / 12))[1] - stand)).toBeLessThan(110); // zwölf Bildpunkte; der hängende Hammer sprang um 24
  });
  it('hat die Maße, mit denen die Tests des Spiels rechnen (`actors/walk_tests.rs` › STEPS)', () => {
    const b = von('bauer'), e = ['gang', 'eilig', 'lauf'].map((g) => [b[g].weg, Math.round(Math.max(...sohlen(b[g], 'nah').filter(steht).map((p) => p.x / MASSSTAB)) * 100) / 100]);
    expect(e).toEqual([[1.38, 0.39], [2, 0.47], [2.1, 0.33]]);
  });
  it.each(LEUTE)('%s steht, geht, geht schnell und läuft', (id) => {
    expect(Object.keys(von(id))).toEqual(expect.arrayContaining(['idle', 'gang', 'eilig', 'lauf']));
  });
  it.each(['bauer', 'handwerker'])('%s trägt in jeder Gangart Bild für Bild mit', (id) => {
    const b = von(id);
    for (const g of ['gang', 'eilig', 'lauf']) expect([b[`${g}+last`].frames, b[`${g}+last`].weg]).toEqual([b[g].frames, b[g].weg]);
  });
  it.each(LEUTE)('%s macht beim Gehen menschlich viele Schritte', (id) => {
    const schritte = (g: string, tempo: number) => (tempo / (von(id)[g].weg ?? 1)) * 2 * 60;
    const voll = id === 'bauer' || id === 'handwerker' ? 3 : 3.5;
    expect(schritte('gang', voll / 2)).toBeGreaterThan(90);
    expect(schritte('gang', voll / 2)).toBeLessThan(140);
    expect(schritte('eilig', voll)).toBeLessThan(200);
  });
});
