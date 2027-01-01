// Welten und Gebäude: vollständig, mit festen Codes und Fundstelle (B-1402, B-1403).

import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { settlement } from './buildings';
import { at } from './facts';
import { list, readData, record } from './gamedata';
import { level, shared, slotsOf } from './level';
import { lookup } from './lookup';
import { picture } from './pictures';
import { readPlaces } from './places';
import { show } from './show';
import { pathsIn } from './store';
import { box, type Box } from './testbox';
import { fillData, island, LEVEL, put } from './testworld';
import { worlds } from './worlds';

const REPO = pathsIn(path.resolve(fileURLToPath(new URL('../../', import.meta.url))));
let b: Box;
beforeEach(() => {
  b = box();
  fillData(b);
});
afterEach(() => b.remove());

const codeOf = (key: string): string => Object.entries(readPlaces(b.paths)).find(([, value]) => value === key)?.[0] ?? '';

describe('Welten (B-1402)', () => {
  it('AC-01: jede Welt mit Inseln, Ebenen und Endgegnern; eine neue Datei genügt', () => {
    const shape = () => worlds(b.paths).worlds.map((w) => [w.title, w.islands.map((i) => i.stages.map((s) => [s.title, s.size, s.boss, s.endBoss, s.goal && 'zählt'].filter(Boolean).join(' ')))]);
    const both = ['Wald klein Troll Häuptling', 'Höhle nach Biom Koloss zählt'];
    expect(shape()).toEqual([['Standard', [both, both]], ['Nil', [['Wald klein Troll Häuptling zählt']]]]);
    put(b, 'data/worlds/atlantis.json', { id: 'atlantis', name: 'Atlantis', islands: [island('x', [0])] });
    expect(shape().map(([title]) => title)).toEqual(['Standard', 'Atlantis', 'Nil']);
  });

  it('AC-01: die echten Daten erscheinen vollständig', () => {
    const known = JSON.parse(readFileSync(new URL('./places.json', import.meta.url), 'utf8')) as Record<string, string>;
    const keys = new Set(Object.values(known));
    // eigene Welten sind nicht eingecheckt (.gitignore) und zählen hier nicht
    for (const id of ['standard', 'britannien', 'nil', 'sengoku']) {
      const file = readData(REPO, `worlds/${id}`);
      const wanted = list(file.islands).flatMap((i) => (i.depths as number[]).map((depth) => `${id}/${String(i.id)}/${depth}`));
      expect([id, ...wanted].filter((key) => !keys.has(key)), 'fehlt in places.json: Vorschau einmal öffnen').toEqual([]);
    }
  });

  it('AC-02: Codes bleiben nach Umsortieren, Umbenennen und Entfernen', () => {
    worlds(b.paths);
    const before = { a: codeOf('standard/a'), b: codeOf('standard/b'), deep: codeOf('standard/a/1') };
    put(b, 'data/worlds/standard.json', { id: 'standard', name: 'Neu', islands: [island('c'), island('b')] });
    const [world] = worlds(b.paths).worlds;
    expect(world.islands.map((i) => i.code)).toEqual([codeOf('standard/c'), before.b]);
    expect(Object.keys(readPlaces(b.paths)).filter((code) => code === codeOf('standard/c'))).toHaveLength(1);
    expect([codeOf('standard/a'), codeOf('standard/a/1')]).toEqual([before.a, before.deep]);
    put(b, 'data/worlds/standard.json', { id: 'standard', name: 'Neu', islands: [island('a')] });
    expect(worlds(b.paths).worlds[0].islands[0].code).toBe(before.a);
  });

  it('AC-02: fehlt places.json nach einem Zweigwechsel, behalten alle Orte ihren Code', () => {
    worlds(b.paths);
    const before = readPlaces(b.paths);
    const file = path.join(path.dirname(b.paths.codes), 'places.json');
    writeFileSync(file, JSON.stringify({ W1: 'nil', W2: 'nil/n' }));
    put(b, 'data/worlds/nil.json', { id: 'nil', name: 'Nil', islands: [island('neu', [0])] });
    worlds(b.paths);
    const after = readPlaces(b.paths);
    const moved = Object.keys(before).filter((code) => !['W1', 'W2'].includes(code) && after[code] !== before[code]);
    expect(moved).toEqual([]);
    expect(after.W1).toBe('nil');
    expect(new Set(Object.values(JSON.parse(readFileSync(file, 'utf8')) as object)).has('nil/neu')).toBe(true);
  });

  it('AC-03: Reittier und Licht lösen sich auf, eine halbe Datei kostet nur den Namen', () => {
    put(b, 'data/mounts.json', { mounts: [{ id: 'camel', price: { gold: 3 } }] });
    put(b, 'data/worlds/nil.json', { ...readData(b.paths, 'worlds/nil'), features: { mounts: ['camel'] } });
    worlds(b.paths);
    expect(lookup(b.paths, codeOf('nil/reittier'))).toMatchObject({ title: 'Nil: Reittier', file: 'data/worlds/nil.json' });
    settlement(b.paths);
    put(b, 'data/buildings.json', '{ "wall": ');
    expect(lookup(b.paths, codeOf('bau/wall') || 'G1')?.file).toMatch(/^data/);
    expect(lookup(b.paths, 'constructor')).toBeUndefined();
  });

  it('das Spiel läuft höchstens dreimal zugleich, gleiche Anfragen teilen sich einen Lauf', async () => {
    const open: (() => void)[] = [];
    let most = 0;
    let runs = 0;
    const engine = shared(() => new Promise((done) => {
      runs++;
      open.push(() => done({}));
      most = Math.max(most, open.length);
    }));
    const all = [1, 2, 3, 4, 5, 5].map((stage) => engine({ stage }));
    while (open.length > 0) {
      open.shift()?.();
      await new Promise((go) => setTimeout(go, 0));
    }
    await Promise.all(all);
    expect([most, runs]).toEqual([3, 5]);
  });

  it('AC-03: ein Code nennt Welt, Insel, Ebene, Platz und Datei', async () => {
    worlds(b.paths);
    const deep = codeOf('standard/b/1');
    expect(lookup(b.paths, `${deep}-6`)).toEqual({ code: `${deep}-6`, title: 'Standard, Insel 2, Insel b, Höhle, Platz -6', file: 'data/worlds/standard.json' });
    expect(lookup(b.paths, 'W999')).toBeUndefined();
    await show(b.paths, { part: 'gegner', name: 'wolf', title: 'Lauf', group: 'Wolf', file: b.image('a.png') });
    expect(lookup(b.paths, 'F1')).toMatchObject({ title: 'Wolf: Lauf' });
  });

  it('Abweichungen zeigen den Wert der Welt und den üblichen', () => {
    const nil = worlds(b.paths).worlds.find((w) => w.id === 'nil');
    expect(nil?.specials.map((s) => [s.title, s.value, s.usual])).toEqual([
      ['Wirtschaft: Lager der Landstreicher, je Tag', '2', '3'], [expect.stringContaining('Mauer'), '400 HP', '300 HP'], ['Anderes Aussehen', 'Skorpion', 'Wolf'],
    ]);
  });

  it('eine kaputte Datei meldet sich, die übrigen Welten bleiben', () => {
    put(b, 'data/worlds/nil.json', '{ kaputt');
    expect(worlds(b.paths).worlds.map((w) => [w.id, Boolean(w.error), w.islands.length])).toEqual([['standard', false, 2], ['nil', true, 0]]);
    expect(settlement(b.paths).buildings).toHaveLength(2);
  });
});

describe('Aufbau einer Ebene', () => {
  it('eine Siedlung, Plätze links und rechts davon, Festes ist gekennzeichnet', async () => {
    const asked: unknown[] = [];
    const engine = (request: unknown) => {
      asked.push(request);
      return Promise.resolve(LEVEL);
    };
    const built = await level(b.paths, engine, { world: 'standard', island: 'a', depth: 1, seed: 'probe' });
    expect(asked).toEqual([{ op: 'level', world: 'standard', island: 'a', stage: 1, seed: 'probe' }]);
    expect(built.sections.map((s) => [s.slot, s.from, s.to, s.title, s.fixed])).toEqual([
      [-1, 0, 50, 'Portal', false], [0, 50, 150, 'Siedlung', false], [1, 150, 200, 'Wald', true], [2, 200, 250, 'Gebiet des Endbosses', false],
    ]);
    expect(built.sections[2].things).toEqual([{ title: 'Bäume', count: 2 }]);
    expect(built.things.map((t) => [t.title, t.x])).toEqual([['Portal', 20], ['Burg', 100], ['Endboss', 205]]);
    expect(slotsOf(['forest', 'forest'])).toEqual([1, 2]);
  });

  it('B-1385, B-1419: jede Ebene endet am Gebiet ihres Endbosses, den alten Eingang nennt keine', async () => {
    for (const [depth, boss] of [[0, 'wald-haeuptling'], [1, 'hoehlen-koloss']] as const) {
      put(b, `public/grafik/gemalt/bosse/${boss}/manifest.json`, { animationen: { idle: { datei: 'a.png', rahmen: [0, 0, 32, 32], frames: 1, spalten: 1 } } });
      b.image(`public/grafik/gemalt/bosse/${boss}/a.png`);
      const built = await level(b.paths, () => Promise.resolve(LEVEL), { world: 'standard', island: 'a', depth, seed: 'probe' });
      expect(built.sections.at(-1)).toMatchObject({ title: 'Gebiet des Endbosses', things: [{ title: 'Endboss', count: 1 }] });
      expect(built.things.at(-1)?.picture?.url).toContain(`/bosse/${boss}/`);
    }
    // links am Ende liegt der Bau genau auf der Grenze zum Nachbarn und gehört trotzdem zum Gebiet
    const left = { ...LEVEL, chunks: ['exit', 'forest', 'hub'].map((kind, i) => ({ index: i, kind, startUnits: i * 50 })), entities: [{ kind: 'exit', x: 25 }, { kind: 'lair', x: 50 }] };
    const built = await level(b.paths, () => Promise.resolve(left), { world: 'standard', island: 'a', depth: 1, seed: 'probe' });
    expect(built.sections.map((s) => s.things)).toEqual([[{ title: 'Endboss', count: 1 }], [], []]);
  });

  it('Bilder kommen mit Maß und Raster aus dem Manifest', () => {
    expect(picture(b.paths, 'objekte/portal')).toMatchObject({ box: [-1, -2, 2, 2], columns: 2, rows: 2 });
    expect(picture(b.paths, 'objekte/fehlt')).toBeUndefined();
    rmSync(path.join(b.root, 'public/grafik/gemalt/objekte/portal/stand.png'));
    expect(picture(b.paths, 'objekte/portal')).toBeUndefined();
  });
});

describe('Gebäude (B-1403)', () => {
  /** Alle Blätter eines Datensatzes als Pfade. */
  const leaves = (value: unknown, above = ''): string[] =>
    (typeof value === 'object' && value !== null ? Object.entries(value).flatMap(([k, v]) => leaves(v, above ? `${above}.${k}` : k)) : [above]);

  it('AC-01: jedes Feld jedes echten Gebäudes ist zu sehen', () => {
    const view = settlement({ ...REPO, codes: b.paths.codes, state: b.paths.state, lock: b.paths.lock });
    for (const [id, value] of Object.entries(readData(REPO, 'buildings'))) {
      const own = view.buildings.find((x) => x.id === id);
      const paths = [...(own?.facts ?? []), ...(own?.steps ?? []).flatMap((s) => s.facts.map((f) => ({ ...f, path: `levels.${s.nr - 1}.${f.path}` })))].map((f) => f.path);
      const first = record(list(record(value).levels)[0] ?? value);
      const missing = leaves(value).filter((leaf) => leaf !== 'name' && !leaf.endsWith('notes'))
        .filter((leaf) => ![leaf, ...(at(first, leaf) === at(value, leaf) ? [`levels.0.${leaf}`] : [])]
          .some((p) => paths.some((shown) => p === shown || p.startsWith(`${shown}.`))));
      expect(missing, id).toEqual([]);
    }
    expect(view.sites.length).toBeGreaterThan(10);
    expect(view.buildings.flatMap((x) => x.steps).filter((step) => !step.code)).toEqual([]);
  });

  it('AC-02: Codes sind einmalig, Mauern beider Seiten teilen sich ihren', () => {
    const view = settlement(b.paths);
    const codes = [...view.buildings.flatMap((x) => [x.code, ...x.steps.map((s) => s.code)]), ...view.levels.map((l) => l.code), ...new Set(view.sites.map((s) => s.code))];
    expect(new Set(codes).size).toBe(codes.length);
    expect(view.sites.filter((s) => s.building === 'wall').map((s) => s.offset)).toEqual([-44, 44]);
    expect(view.sites.find((s) => s.building === 'workshop')?.depths).toEqual([0]);
    expect(lookup(b.paths, codeOf('gebaeude/wall/2'))).toMatchObject({ title: 'Mauer, Ausbaustufe 2', file: 'data/buildings.json' });
    expect(lookup(b.paths, codeOf('hubstufe/2'))).toMatchObject({ title: 'Hub-Stufe 2', file: 'data/hub.json' });
  });

  it('B-1385: ein Platz mit eigener Hub-Stufe an der Oberfläche nennt sie je Ebene', () => {
    const hub = readData(b.paths, 'hub');
    put(b, 'data/hub.json', { ...hub, sites: [...list(hub.sites), { kind: 'stairsDown', offsetUnits: 8, needsDeeper: true, hubLevel: 2, topHubLevel: 1 }] });
    const levels = (building: string) => settlement(b.paths).sites.find((s) => s.building === building)?.hubLevels;
    expect(levels('stairsDown')).toEqual([1, 2, 2, 2, 2]);
    expect(levels('workshop')).toEqual([1, 1, 1, 1, 1]);
  });

  it('AC-03: mit einer Welt gelten ihre Werte und Bilder, der übliche Wert steht daneben', () => {
    for (const piece of ['mauer', 'pagode']) {
      put(b, `public/grafik/gemalt/gebaeude-paper/${piece}/manifest.json`, { animationen: { stand: { datei: 'a.png', rahmen: [0, 0, 32, 32], frames: 1, spalten: 1 } } });
      b.image(`public/grafik/gemalt/gebaeude-paper/${piece}/a.png`);
    }
    const file = readData(b.paths, 'worlds/nil');
    put(b, 'data/worlds/nil.json', { ...file, skins: { 'gebaeude-paper/mauer': 'gebaeude-paper/pagode' } });
    const wall = (world?: string) => settlement(b.paths, world).buildings[0];
    expect([wall().steps[0].picture?.url, wall('nil').steps[0].picture?.url].map((url) => url?.split('/')[3])).toEqual(['mauer', 'pagode']);
    expect(wall('nil').facts.find((f) => f.path === 'hp')).toMatchObject({ value: '400 HP', usual: '300 HP' });
    expect(wall('nil').code).toBe(wall().code);
    expect(wall('../../geheim').steps).toHaveLength(2);
  });

  it('B-1414/AC-01, AC-02: anders gemalt, nur in einer Welt und gemeinsam sind getrennt', () => {
    const file = readData(b.paths, 'worlds/nil');
    put(b, 'data/worlds/nil.json', {
      ...file, skins: { 'gebaeude-paper/mauer': 'gebaeude-paper/pagode' }, overrides: { buildings: { wall: { hp: 400 }, temple: { name: 'Tempel', cost: { stone: 50 } } } },
    });
    const kinds = (world?: string) => settlement(b.paths, world).buildings.map((x) => [x.id, x.kind, x.world, x.looks.map((l) => `${l.world}: ${l.title}`)]);
    expect(kinds('nil')).toEqual([['wall', 'look', undefined, ['Nil: Pagode']], ['workshop', 'same', undefined, []], ['temple', 'only', 'Nil', []]]);
    expect(kinds()).toEqual([['wall', 'same', undefined, ['Nil: Pagode']], ['workshop', 'same', undefined, []], ['temple', 'only', 'Nil', []]]);
    const temple = settlement(b.paths).buildings[2];
    expect(temple).toMatchObject({ file: 'data/worlds/nil.json', code: settlement(b.paths, 'nil').buildings[2].code });
    expect(lookup(b.paths, temple.code)).toMatchObject({ title: 'Tempel', file: 'data/worlds/nil.json' });
  });

  it('B-1414/AC-01: haben zwei Welten dasselbe eigene Gebäude, nennt es beide und zeigt die Werte der gewählten', () => {
    for (const [id, hp] of [['nil', 100], ['rom', 200]] as const) {
      put(b, `data/worlds/${id}.json`, { id, name: id === 'nil' ? 'Nil' : 'Rom', islands: [], overrides: { buildings: { temple: { name: 'Tempel', hp } } } });
    }
    const temple = (world?: string) => settlement(b.paths, world).buildings.find((x) => x.id === 'temple');
    expect(temple()).toMatchObject({ kind: 'only', homes: ['nil', 'rom'], world: 'Nil und Rom', file: 'data/worlds/nil.json' });
    expect(temple('rom')).toMatchObject({ code: temple()?.code, file: 'data/worlds/rom.json' });
    expect(temple('rom')?.steps[0].facts).toMatchObject([{ value: '200 HP' }]);
    expect(lookup(b.paths, temple()?.code ?? '')).toMatchObject({ file: 'data/worlds/nil.json' });
  });

  it('die Standard-Welt nennt bei keinem echten Gebäude einen „sonst“-Wert', () => {
    const view = settlement({ ...REPO, codes: b.paths.codes, state: b.paths.state, lock: b.paths.lock });
    expect(view.buildings.flatMap((x) => x.facts).filter((f) => f.usual)).toEqual([]);
  });

  it('AC-03: weicht eine Welt ab, stehen beide Werte da', () => {
    expect(settlement(b.paths).buildings[0].differs).toEqual([{ world: 'Nil', label: 'Lebenspunkte', value: '400 HP', usual: '300 HP' }]);
  });
});
