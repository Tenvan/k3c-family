// Rezepte und Skizzen der Vorschau (B-1569, B-1570): vollständig, gültig und klein genug für das Repo.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { faults, filmRef, gaps, loadBook, RECIPES, shotRef, SKETCHES, type Book } from './build/recipes';
import { PARTS, type Codes, type Piece } from './parts';

const MOST_BYTES = 60 * 1024 * 1024;
const codes = JSON.parse(readFileSync(path.join(import.meta.dirname, 'codes.json'), 'utf8')) as Codes;
const book = loadBook(undefined, PARTS.map((p) => p.id));
const files = (readdirSync(SKETCHES, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));

describe('Rezepte (B-1569)', () => {
  it('jedes nicht abgelegte Stück hat genau ein Rezept', () => {
    expect(gaps(codes.pieces, book)).toEqual([]);
  });

  it('kein Name steht zweimal: Bauen und Einstellen finden das Stück über seinen Namen', () => {
    const names = codes.pieces.map((p) => `${p.part}/${p.name}`);
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
  });

  it('jedes Rezept ist gültig und steht in der Datei seines Teils', () => {
    expect([...book.recipes.values()].flatMap((recipe) => faults(recipe, book))).toEqual([]);
    const parts = new Map(codes.pieces.map((p) => [p.code, p.part]));
    const wrong = PARTS.flatMap(({ id }) => [...loadBook(undefined, [id]).recipes.keys()].filter((code) => parts.get(code) !== id));
    expect(wrong).toEqual([]);
  });

  it('jeder Lauf, Stand und jede Datenvariante wird gebraucht', () => {
    const recipes = [...book.recipes.values()];
    const used = new Set(recipes.flatMap((r) => (r.art === 'aufnahme' ? r.bilder.map((b) => shotRef(b).run) : r.art === 'film' ? r.teile.map((t) => filmRef(t).run) : [])));
    const runs = [...book.runs.values()].filter((run) => used.has(run.id));
    expect([...book.runs.keys()].filter((id) => !used.has(id))).toEqual([]);
    expect([...book.stands.keys()].filter((id) => !runs.some((run) => run.stand === id))).toEqual([]);
    expect([...book.data.keys()].filter((id) => !runs.some((run) => run.daten === id))).toEqual([]);
  });

  // Die Einsätze sind am Film des Spiels gemessen; ändert sich das Drehbuch, müssen sie neu gemessen werden.
  it.each([
    ['K165', 'shots', [60, 150]], ['K872', 'tales/standard', [36, 75]], ['K876', 'tales/nil', [36, 75]], ['K880', 'tales/sengoku', [36, 75]], ['K884', 'tales/britannien', [36, 75]],
  ] as const)('%s: die Sätze passen zu den Einstellungen in %s.rs', (code, script, [shortest, longest]) => {
    const film = (name: string): string => readFileSync(path.join(import.meta.dirname, '../../rust/crates/k3c-game/src/game/film', `${name}.rs`), 'utf8');
    const text = film(script) + (script === 'shots' ? film('duels') : '');
    const length = new Map([...text.matchAll(/const (\w+): Shot = Shot \{\s*ticks: (\d+)/g)].map((m) => [m[1], Number(m[2])]));
    const order: string[] = /SHOTS: &\[Shot\] = &\[([^\]]+)\]/.exec(text)?.[1].match(/\w+/g) ?? [];
    const recipe = book.recipes.get(code);
    const spoken = recipe?.art === 'klang' ? recipe.spuren.filter((t) => t.datei.includes('/stimme/')).map((t) => Math.round((t.ab ?? 0) * 30)) : [];
    // zwischen zwei Sätzen liegen die Einstellung und der Flug zur nächsten; stumme Einstellungen fallen heraus
    const talking = order.filter((name) => new RegExp(`const ${name}: Shot[^;]*?line: \\[\\s*"[^"]`).test(text));
    expect(spoken).toHaveLength(talking.length);
    for (const [i, name] of talking.slice(0, -1).entries()) {
      const shots = order.slice(order.indexOf(name), order.indexOf(talking[i + 1])).map((shot) => length.get(shot) ?? 0);
      const flights = spoken[i + 1] - spoken[i] - shots.reduce((a, b) => a + b, 0);
      expect(flights, name).toBeGreaterThanOrEqual(shortest * shots.length - 1);
      expect(flights, name).toBeLessThanOrEqual(longest * shots.length + 1);
    }
  });

  it('jede Zeile ist ein Eintrag, damit Änderungen kleine Diffs ergeben', () => {
    for (const name of readdirSync(RECIPES)) {
      const text = readFileSync(path.join(RECIPES, name), 'utf8');
      expect(text.trim().split('\n').length, name).toBe((JSON.parse(text) as unknown[]).length + 2);
    }
  });

  it('Abgelegtes mit Rezept, fehlende Rezepte und unbekannte Läufe fallen auf', () => {
    const piece = (code: string, shelved?: boolean): Piece => ({ code, name: code.toLowerCase(), title: code, part: 'szenen', ...(shelved ? { shelved } : {}) });
    const small: Book = { recipes: new Map([['S1', { code: 'S1', art: 'aufnahme', bilder: ['weg@5'] }]]), runs: new Map(), stands: new Map(), data: new Map() };
    expect(gaps([piece('S1', true), piece('S2')], small)).toEqual(['S2: Rezept fehlt', 'S1: Rezept ohne Stück in der Übersicht']);
    expect(faults({ code: 'S1', art: 'aufnahme', bilder: ['weg@5'] }, small)).toEqual(['S1: Lauf „weg“ fehlt']);
    expect(faults({ code: 'S1', art: 'film', teile: ['weg@9-3'] }, small)[0]).toContain('leerer Filmteil');
    expect(faults({ code: 'K1', art: 'klang', spuren: [{ datei: '../geheim.ogg' }] }, small)).toHaveLength(1);
  });
});

describe('Skizzen (B-1570)', () => {
  const sketches = [...book.recipes.values()].filter((r) => r.art === 'skizze');
  const top = files.filter((file) => path.dirname(file) === path.resolve(SKETCHES) && path.basename(file) !== 'README.md').map((file) => path.basename(file));

  it('jede Skizze liegt da, gehört zu einem Rezept und steht in der Übersicht', () => {
    const readme = readFileSync(path.join(SKETCHES, 'README.md'), 'utf8');
    expect(top.sort()).toEqual(sketches.map((r) => r.datei).sort());
    expect(sketches.filter((r) => !readme.includes(`| [${r.code}](${r.datei}) |`)).map((r) => r.code)).toEqual([]);
  });

  it('genannte Mal-Quellen gibt es', () => {
    const readme = readFileSync(path.join(SKETCHES, 'README.md'), 'utf8');
    const named = [...readme.matchAll(/`(quellen\/[^`*]+)`/g)].map((m) => m[1]);
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((name) => !existsSync(path.join(SKETCHES, name)))).toEqual([]);
  });

  it('alles zusammen bleibt unter 60 MB', () => {
    expect(files.reduce((sum, file) => sum + statSync(file).size, 0)).toBeLessThan(MOST_BYTES);
  });
});
