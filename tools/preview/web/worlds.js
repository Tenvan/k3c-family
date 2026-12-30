// Eigene Ansicht „Inseln und Ebenen“ einer Welt (B-1402): Insel auf der Route wählen, darunter der Querschnitt mit allen
// Ebenen und was in dieser Welt anders ist. Nur Ansicht.

import { el, get } from './data.js';
import { showDrawer } from './drawer.js';
import { sprite } from './sprite.js';
import { forgetLevels, openPart, showStrip } from './strip.js';

/** Antwort des Servers und die gewürfelte Beispiel-Partie. */
const model = { text: '', worlds: [], depths: [], seed: 'k3c' };

/** Lädt die Welten; liefert true, wenn sich etwas geändert hat. */
export async function loadWorlds() {
  const reply = await get('/welten');
  const text = JSON.stringify(reply);
  if (text === model.text) return false;
  Object.assign(model, reply, { text });
  forgetLevels();
  return true;
}

function showWorld(world) {
  showDrawer({ code: world.code, title: world.title, file: world.file, parts: [{ title: 'Werte', facts: world.facts }, { title: 'Geschichte', facts: world.story }] });
}

function route(world, chosen, go) {
  const sea = el('div', 'route');
  sea.append(...world.islands.map((island) => {
    const stop = el('button', 'island');
    if (island.picture) stop.append(sprite(island.picture, (island === chosen ? 210 : 150) / island.picture.box[2]));
    stop.append(el('span', '', island.title), el('small', '', `Etappe ${island.leg}`));
    if (island === chosen) stop.setAttribute('aria-current', 'true');
    stop.onclick = () => go(island.id);
    return stop;
  }));
  return sea;
}

function stageInfo(world, island, stage) {
  const depth = model.depths[stage.depth];
  const boss = [stage.boss && `Miniboss ${stage.boss}`, stage.endBoss && `Endboss ${stage.endBoss} (${stage.goal ? 'sein Sieg zählt für die Insel' : 'freiwillig'})`].filter(Boolean).join(', ');
  showDrawer({
    code: stage.code, title: `${island.title}, ${stage.title}`, lead: boss, file: `${world.file}, ${depth.file}`,
    parts: [{ title: 'Nur auf dieser Insel', facts: stage.facts }, { title: `Gilt für jede Ebene „${stage.title}“`, facts: depth.facts }],
  });
}

function stageRow(world, island, stage) {
  const row = el('div', 'stage-row');
  const info = el('button', 'stage-name');
  info.append(el('b', 'code', stage.code), el('strong', '', stage.title), el('span', '', stage.chunks ? `${stage.size}, ${stage.chunks} Abschnitte` : stage.size),
    el('span', '', stage.endBoss ?? stage.boss ?? ''));
  info.title = 'Alle Werte dieser Ebene';
  info.onclick = () => stageInfo(world, island, stage);
  // im Wald nur die Ferne: das gemalte Schloss davor sähe aus wie die eigene Burg
  const layers = stage.depth === 0 ? world.layers.slice(0, 1) : model.depths[stage.depth].layers.slice(0, 2);
  row.append(info, showStrip({ stage, layers, seed: model.seed, onSection: (section) => sectionInfo(world, island, stage, section) }));
  return row;
}

function sectionInfo(world, island, stage, section) {
  const code = section.slot === 0 ? stage.code : `${stage.code}${section.slot > 0 ? '+' : ''}${section.slot}`;
  const things = section.things.map(({ title, count }) => ({ label: title, value: String(count) }));
  showDrawer({
    code, title: section.title, lead: `${island.title}, ${stage.title}`, file: world.file,
    parts: [
      { title: 'Herkunft', facts: [{ label: 'Platz', value: section.fixed ? 'fest in der Welt-Datei' : `zufällig, hier mit dem Beispiel „${model.seed}“` }] },
      { title: 'Steht hier', facts: things },
    ],
  });
}

function crossSection(world, island, redraw) {
  const box = el('section', 'cross');
  const head = el('div', 'cross-head');
  const code = el('button', 'code', island.code);
  code.title = 'Geschichte dieser Insel';
  code.onclick = () => showDrawer({ code: island.code, title: island.title, lead: world.title, file: world.file, parts: [{ title: 'Geschichte', facts: island.story }] });
  const roll = el('button', '', 'Andere Partie würfeln');
  roll.title = 'Zufällige Abschnitte liegen in jeder Partie anders';
  roll.onclick = () => {
    model.seed = Math.random().toString(36).slice(2, 8);
    redraw();
  };
  head.append(el('h2', '', island.title), code, roll);
  box.append(head, ...island.stages.map((stage) => stageRow(world, island, stage)));
  return box;
}

/** Größte Seite eines Bildes in Bildpunkten: üblich klein, hier groß */
const SWAP = [84, 168];

function special(world, own) {
  const row = el('button', 'special');
  row.dataset.code = own.code;
  if (own.pictures?.[1]) {
    row.classList.add('swap');
    const pair = el('span', 'pair');
    pair.append(...own.pictures.map((p, i) => p && sprite(p, SWAP[i] / Math.max(p.box[2], p.box[3]))).filter(Boolean));
    row.append(pair);
  }
  const words = el('span', 'words');
  words.append(el('small', '', own.title), el('strong', '', own.value), el('small', '', own.usual ? `sonst ${own.usual}` : 'nur in dieser Welt'));
  row.append(el('b', 'code', own.code), words);
  row.onclick = () => showDrawer({ code: own.code, title: own.title, lead: world.title, file: own.file ?? world.file, parts: [{ title: 'Wert', facts: [{ label: 'hier', value: own.value, usual: own.usual }] }] });
  return row;
}

function specials(world, list) {
  if (list.length === 0) return [];
  const box = el('div', 'specials');
  // getauschte Bilder zuerst, bloße Werte darunter
  box.append(...[...list].sort((a, b) => Number(Boolean(b.pictures?.[1])) - Number(Boolean(a.pictures?.[1]))).map((own) => special(world, own)));
  return [box];
}

/** Kopf der Ansicht: Name und Code der Welt, dahinter alle ihre Werte. */
function head(world) {
  const box = el('div', 'cross-head');
  const code = el('button', 'code', world.code);
  code.title = 'Alle Werte dieser Welt';
  code.onclick = () => showWorld(world);
  box.append(el('h2', '', 'Inseln und Ebenen'), code);
  return box;
}

/** `go` wechselt die Insel, `redraw` zeichnet neu. */
export function showWorldPlan(worldId, islandId, go, redraw) {
  const world = model.worlds.find((w) => w.id === worldId);
  if (!world) return [el('p', 'empty', 'Diese Welt gibt es nicht mehr.')];
  if (world.error) return [head(world), el('p', 'empty', `${world.file} ist fehlerhaft: ${world.error}`)];
  const island = world.islands.find((i) => i.id === islandId) ?? world.islands[0];
  return [
    head(world), route(world, island, go), ...(island ? [crossSection(world, island, redraw)] : []),
    ...(world.specials.length > 0 ? [el('h2', '', 'Anders als im Königswald')] : []), ...specials(world, world.specials),
  ];
}

/** Ort nach seinem Code: Welt, Insel und was sich dort öffnet. */
export function findWorldPlace(code) {
  const [base, slot] = [code.match(/^W\d+/)?.[0], code.match(/[+-]\d+$/)?.[0]];
  for (const world of model.worlds) {
    const spot = { world: world.id, rest: [] };
    if (world.code === base) return { ...spot, show: () => showWorld(world) };
    if (world.specials.some((s) => s.code === base)) return { ...spot, show: () => document.querySelector(`main [data-code="${base}"]`)?.click() };
    for (const island of world.islands) {
      const rest = [island.id];
      if (island.code === base) return { ...spot, rest, show: () => document.querySelector('.cross .cross-head .code')?.click() };
      const stage = island.stages.find((s) => s.code === base);
      if (stage) return { ...spot, rest, show: () => (slot ? openPart(base, Number(slot)) : stageInfo(world, island, stage)) };
    }
  }
  return undefined;
}
