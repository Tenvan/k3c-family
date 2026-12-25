// Seite „Welten“ (B-1402): Welt wählen, Insel auf der Route wählen, darunter der Querschnitt mit allen Ebenen. Nur Ansicht.

import { el, get } from './data.js';
import { showDrawer } from './drawer.js';
import { gallery } from './gallery.js';
import { layered, sprite } from './sprite.js';
import { openPart, showStrip } from './strip.js';

const PARALLAX_PX = [6, 14, 26];
/** Antwort des Servers und die gewürfelte Beispiel-Partie. */
const model = { text: '', worlds: [], depths: [], seed: 'k3c' };

export const allWorlds = () => model.worlds;
export const worldById = (id) => model.worlds.find((world) => world.id === id);

/** Lädt die Welten; liefert true, wenn sich etwas geändert hat. */
export async function loadWorlds() {
  const reply = await get('/welten');
  const text = JSON.stringify(reply);
  if (text === model.text) return false;
  Object.assign(model, reply, { text });
  return true;
}

/** Umschalter der Welt für die Kopfzeile; `choose` bekommt die Kennung. */
export function worldSwitch(current, choose) {
  return model.worlds.map((world) => {
    const button = el('button', 'world');
    if (world.card) button.append(sprite(world.card, 30 / world.card.box[2]));
    button.append(el('span', '', world.title));
    button.setAttribute('aria-pressed', world.id === current);
    button.onclick = () => choose(world.id);
    return button;
  });
}

function worldCard(world, chosen, go) {
  const card = el('button', 'world-card');
  if (world.card) card.append(sprite(world.card, 176 / world.card.box[2]));
  card.append(el('span', '', world.title));
  if (chosen) card.setAttribute('aria-current', 'true');
  card.onclick = () => go([world.id]);
  return card;
}

function hero(world, go) {
  const box = layered(world.layers, 'hero');
  const images = [...box.querySelectorAll('img')];
  box.onpointermove = (event) => {
    const shift = event.clientX / innerWidth - 0.5;
    images.forEach((image, i) => { image.style.translate = `${-shift * (PARALLAX_PX[i] ?? 0)}px 0`; });
  };
  const title = el('div', 'hero-title');
  const more = el('button', 'code', world.code);
  more.title = 'Alle Werte dieser Welt';
  more.onclick = () => showWorld(world);
  const name = el('div', 'hero-name');
  name.append(el('h2', '', world.title), more);
  title.append(name, el('p', '', `${world.islands.length} Inseln am Wasser „${world.water || 'ohne Namen'}“`));
  const cards = el('div', 'world-cards');
  cards.append(...model.worlds.map((w) => worldCard(w, w.id === world.id, go)));
  box.append(title, cards);
  return box;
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
    stop.onclick = () => go([world.id, island.id]);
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

export const specialsOn = (world, page) => (world?.specials ?? []).filter((own) => own.page === page);

/** Wesen, die es so nur in dieser Welt gibt. */
export const subjectsOn = (world, page) => [...new Set(specialsOn(world, page).map((own) => own.subject).filter(Boolean))];

/** Was auf einer Seite in dieser Welt anders ist: getauschte Bilder, Werte und eigene Stücke; mit `subject` nur ein Wesen. */
export function showOwn(world, page, pieces, open, subject) {
  if (subject) {
    const own = pieces.filter((piece) => piece.title.startsWith(subject));
    return [...specials(world, specialsOn(world, page).filter((s) => s.subject === subject)), ...(own.length > 0 ? [gallery(`${page}/${world.id}/${subject}`, own, true, open)] : [])];
  }
  // zu einem getauschten Bild gehört der Name schon dazu
  const list = specialsOn(world, page);
  const swapped = new Set(list.filter((own) => own.pictures?.[0]).map((own) => own.subject));
  const news = list.filter((own) => !own.subject || own.pictures || !swapped.has(own.subject));
  return [
    ...(page === 'landschaft' && world.layers.length > 0 ? [layered(world.layers, 'hero')] : []),
    ...specials(world, news),
    ...(pieces.length > 0 ? [gallery(`${page}/${world.id}`, pieces, true, open)] : []),
  ];
}

/** `rest` ist [Welt, Insel], `go` wechselt die Auswahl, `redraw` zeichnet neu. */
export function showWorlds([worldId, islandId], go, redraw) {
  const world = model.worlds.find((w) => w.id === worldId) ?? model.worlds[0];
  if (!world) return [el('p', 'empty', 'Unter data/worlds liegt keine Welt.')];
  if (world.error) return [hero(world, go), el('p', 'empty', `${world.file} ist fehlerhaft: ${world.error}`)];
  const island = world.islands.find((i) => i.id === islandId) ?? world.islands[0];
  return [
    hero(world, go), route(world, island, go), ...(island ? [crossSection(world, island, redraw)] : []),
    ...(world.specials.length > 0 ? [el('h2', '', `Anders in ${world.title}`)] : []), ...specials(world, world.specials),
  ];
}

/** Öffnet einen Ort nach seinem Code; liefert die Auswahl der Seite oder undefined. */
export function findWorldPlace(code) {
  const [base, slot] = [code.match(/^W\d+/)?.[0], code.match(/[+-]\d+$/)?.[0]];
  for (const world of model.worlds) {
    if (world.code === base) return { rest: [world.id], show: () => showWorld(world) };
    if (world.specials.some((s) => s.code === base)) return { rest: [world.id], show: () => document.querySelector(`[data-code="${base}"]`)?.click() };
    for (const island of world.islands) {
      const rest = [world.id, island.id];
      if (island.code === base) return { rest, show: () => document.querySelector('.cross-head .code')?.click() };
      const stage = island.stages.find((s) => s.code === base);
      if (stage) return { rest, show: () => (slot ? openPart(base, Number(slot)) : stageInfo(world, island, stage)) };
    }
  }
  return undefined;
}
