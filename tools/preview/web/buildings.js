// Seite „Gebäude“ (B-1403): die Siedlung je Hub-Stufe und Ebene maßstäblich, darunter jedes Gebäude mit allen Stufen.

import { el, get } from './data.js';
import { worldById } from './worlds.js';
import { route as selection } from './route.js';
import { showDrawer, table } from './drawer.js';
import { layered, place, sprite } from './sprite.js';

const model = { text: '', buildings: [], sites: [], levels: [], depths: [], rules: [], width: 100 };
const chosen = { level: 1, depth: 0 };
/** Platz über der Siedlung in Units und darunter in Bildpunkten */
const HEADROOM = 14;
const ROW = 28;
/** größtes Bild einer Reihe Ausbaustufen in Bildpunkten */
const STEP_WIDTH = 142;
const STEP_HEIGHT = 140;
const STEP_SCALE = 22;

export async function loadBuildings() {
  const { world } = selection;
  const reply = await get(`/gebaeude?welt=${encodeURIComponent(world)}`);
  const text = JSON.stringify(reply);
  // inzwischen eine andere Welt gewählt: deren Antwort zählt
  if (world !== selection.world || text === model.text) return false;
  Object.assign(model, reply, { text });
  return true;
}

const building = (id) => model.buildings.find((b) => b.id === id);

function switcher(name, entries, current, onPick) {
  const box = el('div', 'switch');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', name);
  box.append(...entries.map((entry, i) => {
    const button = el('button', '', entry);
    button.setAttribute('aria-pressed', i === current);
    button.onclick = () => onPick(i);
    return button;
  }));
  return box;
}

/** Bild eines Platzes: die Burg wächst mit der Hub-Stufe, alles andere steht in seiner ersten Stufe. */
const sitePicture = (site) => building(site.building)?.steps[site.building === 'castle' ? chosen.level - 1 : 0]?.picture;

/** Ab welcher Hub-Stufe der Platz frei ist; gilt sie nicht überall gleich, je Ebene. */
function fromLevel({ depths, hubLevels }) {
  const own = depths.map((depth) => hubLevels[depth]);
  return new Set(own).size === 1 ? String(own[0]) : depths.map((depth, i) => `${model.depths[depth].title} ${own[i]}`).join(', ');
}

function siteInfo(site) {
  const own = building(site.building);
  const where = site.depths.length === model.depths.length ? 'auf allen Ebenen' : site.depths.map((d) => model.depths[d].title).join(', ');
  showDrawer({
    code: site.code, title: `Bauplatz ${site.title}`, lead: own?.effect, file: site.file,
    parts: [{ title: 'Platz', facts: [
      { label: 'ab Hub-Stufe', value: fromLevel(site) },
      { label: 'Abstand zur Burg', value: `${Math.abs(site.offset)} Units ${site.offset < 0 ? 'links' : 'rechts'}` },
      { label: 'Ebenen', value: where },
      { label: 'Gebäude', value: own ? `${own.title} (${own.code})` : 'unbekannt' },
    ] }],
  });
}

/** Rückt Schilder, die sich überdecken würden, in die nächste Reihe; liefert die Zahl der Reihen. */
function spread(labels) {
  const ends = [];
  for (const label of labels) {
    const { left, right } = label.getBoundingClientRect();
    const free = ends.findIndex((end) => end + 4 < left);
    const row = free < 0 ? ends.length : free;
    ends[row] = right;
    label.style.marginTop = `${row * ROW}px`;
  }
  return ends.length;
}

function drawSites(ground, width) {
  const unit = width / (model.width + 6);
  const floor = HEADROOM * unit;
  const sites = model.sites.filter((site) => site.depths.includes(chosen.depth)).sort((a, b) => a.offset - b.offset);
  const labels = [];
  ground.replaceChildren(...sites.flatMap((site) => {
    const x = width / 2 + site.offset * unit;
    const from = site.hubLevels[chosen.depth];
    const later = from > chosen.level;
    const picture = sitePicture(site);
    const label = el('button', later ? 'site later' : 'site');
    Object.assign(label.style, { left: `${x}px`, top: `${floor + 8}px` });
    label.append(el('span', '', later ? `${site.title} ab ${from}` : site.title));
    label.onclick = () => siteInfo(site);
    labels.push(label);
    const image = picture && place(picture, unit, x, floor, site.title);
    if (image && later) image.classList.add('later');
    if (image) image.onclick = () => siteInfo(site);
    return image ? [image, label] : [label];
  }));
  ground.style.height = `${floor + 14 + spread(labels) * ROW}px`;
}

function scene(redraw) {
  const layers = (model.depths[chosen.depth]?.layers ?? []).slice(0, chosen.depth === 0 ? 1 : 2);
  const box = layered(layers, 'settlement');
  const ground = el('div', 'ground');
  box.append(ground);
  new ResizeObserver(([entry]) => drawSites(ground, entry.contentRect.width)).observe(box);
  const level = model.levels[chosen.level - 1];
  const head = el('div', 'plan-head');
  const code = el('button', 'code', level?.code ?? '');
  code.title = 'Was dieser Ausbau kostet';
  code.onclick = () => showDrawer({ code: level.code, title: `Hub-Stufe ${level.nr}`, file: 'data/hub.json', parts: [{ title: 'Ausbau', facts: level.facts }] });
  head.append(
    switcher('Hub-Stufe', model.levels.map((l) => `Hub-Stufe ${l.nr}`), chosen.level - 1, (i) => { chosen.level = i + 1; redraw(); }), code,
    switcher('Ebene', model.depths.map((d) => d.title), chosen.depth, (i) => { chosen.depth = i; redraw(); }),
  );
  return [head, box];
}

/** Alle Stufen eines Gebäudes im selben Maßstab, damit man sieht, wie es wächst. */
function scaleOf({ steps }) {
  const boxes = steps.filter((step) => step.picture).map((step) => step.picture.box);
  return Math.min(STEP_SCALE, ...boxes.map(([, , width, height]) => Math.min(STEP_WIDTH / width, STEP_HEIGHT / height)));
}

function stepView(own, step, scale) {
  const box = el('button', 'step');
  if (step.picture) box.append(sprite(step.picture, scale));
  else box.append(el('em', '', 'noch nicht gemalt'));
  box.append(el('b', 'code', step.code), el('span', '', step.facts[0]?.path === 'cost' ? step.facts[0].value : `Stufe ${step.nr}`));
  box.onclick = () => showDrawer({
    code: step.code, title: `${own.title}, Stufe ${step.nr}`, lead: own.effect, file: own.id === 'castle' ? 'data/hub.json' : own.file,
    parts: [{ title: 'Werte dieser Stufe', facts: step.facts }],
  });
  return box;
}

/** Wie das Gebäude in anderen Welten aussieht. */
function looks(own) {
  const box = el('div', 'looks');
  box.append(...own.looks.map((look) => {
    const item = el('span', 'look');
    if (look.picture) item.append(sprite(look.picture, Math.min(STEP_SCALE, 84 / Math.max(look.picture.box[2], look.picture.box[3]))));
    item.append(el('small', '', `${look.world}: ${look.title}`));
    return item;
  }));
  return box;
}

const nameOf = (own) => (own.kind === 'look' ? `${own.title} als ${own.looks[0].title}` : own.title);

function buildingRow(own) {
  const row = el('article', 'building');
  row.id = `bau-${own.code}`;
  const head = el('div', 'building-head');
  const code = el('button', 'code', own.code);
  const info = () => showDrawer({
    code: own.code, title: own.title, lead: own.effect, file: own.file,
    parts: [{ title: 'Werte', facts: own.facts }, ...own.differs.map((d) => ({ title: `Anders in ${d.world}`, facts: [d] }))],
  });
  code.onclick = info;
  head.append(el('h3', '', nameOf(own)), code, el('p', '', own.effect), table(own.facts));
  if (selection.world === 'standard') head.append(...(own.looks.length > 0 ? [looks(own)] : []), ...own.differs.map((d) => el('p', 'differs', `${d.world}: ${d.label} ${d.value}${d.usual ? ` statt ${d.usual}` : ''}`)));
  const steps = el('div', 'steps');
  steps.append(...own.steps.map((step) => stepView(own, step, scaleOf(own))));
  row.append(head, steps);
  return row;
}

const section = (title, list) => (list.length > 0 ? [el('h2', '', title), ...list.map(buildingRow)] : []);

/** Erst, was die gewählte Welt eigenes hat, dann das Gemeinsame. */
function sections() {
  const of = (kind) => model.buildings.filter((own) => own.kind === kind);
  if (selection.world === 'standard') {
    const homes = [...new Set(of('only').map((own) => own.world))];
    return [...section('In allen Welten', of('same')), ...homes.flatMap((home) => section(`Nur in ${home}`, of('only').filter((own) => own.world === home)))];
  }
  const world = worldById(selection.world)?.title ?? selection.world;
  const only = of('only').filter((own) => own.homes.includes(selection.world));
  const own = only.length + of('look').length;
  return [
    ...(own === 0 ? [el('p', 'empty', `${world} hat noch keine eigenen Gebäude, alles sieht aus wie in der Standard-Welt.`)] : []),
    ...section(`Nur in ${only[0]?.world}`, only), ...section(`In ${world} anders gebaut`, of('look')), ...section('In allen Welten gleich', of('same')),
  ];
}

export function showBuildings(redraw) {
  if (model.buildings.length === 0) return [el('p', 'empty', 'data/buildings.json enthält keine Gebäude.')];
  return [...scene(redraw), ...sections(), el('h2', '', 'Regeln der Siedlung'), table(model.rules)];
}

/** Bild zu einem Gebäude oder einer Ausbaustufe. */
export function buildingPicture(code) {
  const own = model.buildings.find((b) => b.code === code || b.steps.some((step) => step.code === code));
  return (own?.steps.find((step) => step.code === code) ?? own?.steps[0])?.picture;
}

/** Öffnet Gebäude, Stufe, Bauplatz oder Hub-Stufe nach dem Code. */
export function findBuilding(code) {
  const own = model.buildings.find((b) => b.code === code || b.steps.some((step) => step.code === code));
  const site = model.sites.find((s) => s.code === code);
  const level = model.levels.find((l) => l.code === code);
  if (own) {
    const at = own.steps.findIndex((step) => step.code === code);
    return { rest: [], homes: own.homes, show: () => {
      const row = document.getElementById(`bau-${own.code}`);
      row?.scrollIntoView({ block: 'center', behavior: 'instant' });
      row?.querySelectorAll('.step, .building-head > .code')[at + 1]?.click();
    } };
  }
  if (site) return { rest: [], show: () => siteInfo(site) };
  if (level) return { rest: [], before: () => { chosen.level = level.nr; }, show: () => document.querySelector('.plan-head > .code')?.click() };
  return undefined;
}
