// Stall: alle Tiere mit Welt, Preis, Stärke und Stand; Entwürfe erscheinen von selbst.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readData, record } from './gamedata';
import { MOUNT_NAMES, mountIn, stable, type Mount } from './mounts';
import { shelve, show } from './show';
import { pathsIn } from './store';
import { box, type Box } from './testbox';
import { fillData, put } from './testworld';
import { worlds } from './worlds';

const REPO = pathsIn(path.resolve(fileURLToPath(new URL('../../', import.meta.url))));
let b: Box;

const paint = (piece: string, state: string): void => {
  put(b, `public/grafik/gemalt/${piece}/manifest.json`, { animationen: { [state]: { datei: 'a.png', rahmen: [0, 0, 32, 32], frames: 1, spalten: 1 } } });
  b.image(`public/grafik/gemalt/${piece}/a.png`);
};

beforeEach(() => {
  b = box();
  fillData(b);
  put(b, 'data/paper.json', { reittiere: { horse: 'pferd', horseWalk: 'pferd', camel: 'kamel', stag: 'hirsch', whiteWolf: 'weisser-wolf' } });
  put(b, 'data/monarch.json', { sprintMultiplier: 1.8, mount: { id: 'horse', sprite: 'horse', speedFactor: 1, sprintFactor: 1 } });
  put(b, 'data/mounts.json', {
    mounts: [{ id: 'camel', sprite: 'camel', speedFactor: 1.1, sprintFactor: 1.5, price: 30, staminaMax: 130 }], stamina: { max: 100, drainPerSec: 25 },
  });
  ride('nil', 'camel');
  paint('figuren/monarch', 'stand');
  paint('figuren/monarch-kamel', 'stand');
});
afterEach(() => b.remove());

/** Die Welt nennt ihr Reittier selbst (`features.mount`). */
const ride = (world: string, mount: string): void =>
  put(b, `data/worlds/${world}.json`, { ...readData(b.paths, `worlds/${world}`), features: { mount } });

const animal = (id: string, world?: string): Mount => stable(b.paths, world).mounts.find((m) => m.id === id) as Mount;
const words = (id: string): Record<string, string> => Object.fromEntries(animal(id).facts.map((fact) => [fact.label, fact.value]));

describe('Stall', () => {
  it('zeigt jedes Tier einmal, je nach Welt hier, anderswo oder noch nirgends', () => {
    const seen = (world?: string) => stable(b.paths, world).mounts.map((m) => [m.id, m.kind, m.state]);
    expect(seen()).toEqual([
      ['pferd', 'here', 'im Spiel'], ['kamel', 'away', 'im Spiel'], ['hirsch', 'free', 'wird noch gemalt'], ['weisser-wolf', 'free', 'wird noch gemalt'],
    ]);
    expect(seen('nil').slice(0, 2)).toEqual([['kamel', 'here', 'im Spiel'], ['pferd', 'here', 'im Spiel']]);
    expect(animal('kamel').pictures[0].url).toContain('/bild/figuren/monarch-kamel/');
    expect(animal('hirsch')).toMatchObject({ title: 'Hirsch', homes: [], codes: [], facts: [], pictures: [] });
  });

  it('nennt Welt, Ort, Preis und Stärke in Worten', () => {
    expect(words('pferd')).toEqual({
      Welt: 'in jeder Welt, von Beginn an', Preis: 'kostet nichts', Galopp: '1,8-mal so schnell wie sonst', Ausdauer: 'reicht für 4 Sekunden Galopp',
    });
    expect(words('kamel')).toEqual({
      Welt: 'Nil', Steht: 'an einem Gatter im Wald, auf jeder Insel eines, abseits der Siedlung', Preis: '30 Gold, jeder Spieler kauft seines',
      Tempo: '10 % schneller in jeder Gangart', Galopp: '65 % schneller als das Pferd', Ausdauer: 'reicht für 5,2 Sekunden Galopp, 30 % mehr als beim Pferd',
    });
  });

  it('ein Entwurf erscheint von selbst mit seinem Code, abgelegt verschwindet er wieder', async () => {
    await show(b.paths, { part: 'koenig', name: 'entwurf-reittier-hirsch', group: 'Reittiere: Entwürfe', file: b.image('a.png') });
    expect(animal('hirsch')).toMatchObject({ state: 'Entwurf', codes: ['F1'] });
    expect(animal('weisser-wolf').state).toBe('wird noch gemalt');
    await show(b.paths, { part: 'koenig', name: 'entwurf-reittier-hirsch-gang', group: 'Reittiere: Entwürfe', file: b.image('b.png', 'b') });
    expect(animal('hirsch').codes).toEqual(['F1', 'F2']);
    shelve(b.paths, ['F1', 'F2'], true);
    expect(animal('hirsch')).toMatchObject({ state: 'wird noch gemalt', codes: [] });
  });

  it('ohne gemaltes Bild steht auch ein Tier des Spiels als ungemalt da, nie mit dem alten Bild', () => {
    put(b, 'data/mounts.json', { mounts: [{ id: 'deer', sprite: 'stag', price: 20 }] });
    ride('nil', 'deer');
    b.image('public/grafik/reittiere/hirsch/stand.png');
    expect(animal('hirsch', 'nil')).toMatchObject({ kind: 'here', state: 'wird noch gemalt', pictures: [] });
    expect(words('hirsch')).toMatchObject({ Welt: 'Nil', Preis: '20 Gold, jeder Spieler kauft seines', Galopp: 'so schnell wie das Pferd' });
  });

  it('zwei Einträge für dasselbe Tier bleiben beide: für die gewählte Welt zählt ihrer', () => {
    put(b, 'data/mounts.json', {
      mounts: [{ id: 'camel', sprite: 'camel', price: 30 }, { id: 'racer', sprite: 'camel', price: 90, sprintFactor: 2 }],
    });
    ride('standard', 'racer');
    const at = (world: string) => ({ ...animal('kamel', world), price: animal('kamel', world).facts.find((fact) => fact.label === 'Preis')?.value });
    expect(at('nil')).toMatchObject({ kind: 'here', homes: ['standard', 'nil'], price: '30 Gold, jeder Spieler kauft seines' });
    expect(at('standard')).toMatchObject({ kind: 'here', homes: ['standard', 'nil'], price: '90 Gold, jeder Spieler kauft seines' });
    expect(stable(b.paths).mounts.filter((m) => m.id === 'kamel')).toHaveLength(1);
  });

  it('AC-03: die echten Welten haben ihr Reittier', () => {
    const homes = Object.fromEntries(stable(REPO).mounts.filter((m) => m.homes.length > 0).map((m) => [m.id, m.homes]));
    const own = Object.fromEntries(['standard', 'britannien', 'sengoku', 'nil'].map((world) => [world, mountIn(readData(REPO, `worlds/${world}`))]));
    expect(own).toEqual({ standard: undefined, britannien: undefined, sengoku: 'sengokuHorse', nil: 'camel' });
    expect(Object.values(homes).flat().sort()).toEqual(['nil', 'sengoku']);
  });

  it('jedes echte Tier hat einen deutschen Namen, jedes Tier einer Welt seine Werte', () => {
    const ids = [...new Set(Object.values(record(readData(REPO, 'paper').reittiere)))];
    expect(ids.filter((id) => !(String(id) in MOUNT_NAMES))).toEqual([]);
    const { mounts } = stable(REPO);
    expect(mounts.map((m) => m.id).sort()).toEqual([...ids].sort());
    expect(mounts.filter((m) => m.kind !== 'free' && m.facts.length < 4).map((m) => m.id)).toEqual([]);
  });

  it('die Besonderheit der Welt nennt das Tier beim selben Namen und steht auf der Seite „Reittiere“', () => {
    paint('reittiere/kamel', 'schritt');
    const own = worlds(b.paths).worlds.find((w) => w.id === 'nil')?.specials.find((s) => s.title === 'Reittier');
    expect(own).toMatchObject({ value: 'Kamel für 30 Gold', page: 'reittiere' });
    expect(own?.file).toBeUndefined();
    expect(own?.pictures?.[1]?.url).toContain('/bild/reittiere/kamel/');
  });
});

describe('Adresse', () => {
  it('ein Reiter, der umgezogen ist, führt auf seine neue Seite', async () => {
    const { homeOf, state } = (await import(new URL('./web/data.js', import.meta.url).href)) as { homeOf: (target: object) => object; state: { pages: object[] } };
    const group = (title: string) => ({ title, pieces: [] });
    state.pages = [{ id: 'volk', groups: [group('Bauer'), group('Höhle')] }, { id: 'reittiere', groups: [group('Reittiere'), group('Höhle')] }];
    expect(homeOf({ page: 'volk', tab: 'Reittiere', rest: [] })).toEqual({ page: 'reittiere', tab: 'Reittiere', rest: [] });
    for (const target of [{ page: 'volk', tab: 'Höhle', rest: [] }, { page: 'volk', tab: 'Welt', rest: [] }, { page: 'volk', tab: '', rest: [] }]) expect(homeOf(target)).toEqual(target);
    expect(homeOf({ page: 'gibtsnicht', tab: '', rest: [] })).toEqual({ page: 'start', tab: '', rest: [] });
  });

  it('die Seite nennt keine Tiere selbst: Namen stehen nur in mounts.ts', () => {
    const web = readFileSync(new URL('./web/mounts.js', import.meta.url), 'utf8');
    expect(Object.values(MOUNT_NAMES).filter((title) => web.includes(`'${title}'`))).toEqual([]);
  });
});
