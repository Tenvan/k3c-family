// Eigene Ansicht „Bauplan der Siedlung“ (B-1403): maßstäblich, welcher Platz ab welcher Hub-Stufe frei ist. Die Gebäude
// selbst mit Stufen und Werten zeigt die Großansicht.

import { el, get } from './data.js';
import { showDrawer, table } from './drawer.js';
import { layered, place } from './sprite.js';

const model = { text: '', buildings: [], sites: [], levels: [], depths: [], rules: [], width: 100 };
const chosen = { level: 1, depth: 0 };
/** Platz über der Siedlung in Units und darunter in Bildpunkten */
const HEADROOM = 14;
const ROW = 28;

let wanted = '';

/** Lädt die Siedlung einer Welt; liefert true, wenn sich etwas geändert hat. */
export async function loadBuildings(world) {
  wanted = world;
  const reply = await get(`/gebaeude?welt=${encodeURIComponent(world)}`);
  const text = JSON.stringify(reply);
  // inzwischen eine andere Welt gewählt: deren Antwort zählt
  if (world !== wanted || text === model.text) return false;
  Object.assign(model, reply, { text, sites: reply.sites.map((site) => ({ ...site, title: site.title.split('/')[0] })) });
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
      { label: 'ab Stufe der Burg', value: fromLevel(site) },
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
  code.onclick = () => showDrawer({ code: level.code, title: `Burg Stufe ${level.nr}`, file: 'data/hub.json', parts: [{ title: 'Ausbau', facts: level.facts }] });
  head.append(
    switcher('Ausbau der Burg', model.levels.map((l) => `Burg Stufe ${l.nr}`), chosen.level - 1, (i) => { chosen.level = i + 1; redraw(); }), code,
  );
  return [head, box];
}

/** Abstände und Grenzen, zugeklappt: Man braucht sie selten. */
function rules() {
  const box = el('details', 'rules');
  box.append(el('summary', '', 'Abstände und Regeln der Siedlung'), table(model.rules));
  return box;
}

/** Bauplan einer Ebene; 0 ist die Oberfläche. */
export function showPlan(depth, redraw) {
  chosen.depth = depth;
  if (model.buildings.length === 0) return [el('p', 'empty', 'data/buildings.json enthält keine Gebäude.')];
  return [...scene(redraw), rules()];
}

/** Bild zu einem Gebäude oder einer Ausbaustufe. */
export function buildingPicture(code) {
  const own = model.buildings.find((b) => b.code === code || b.steps.some((step) => step.code === code));
  return (own?.steps.find((step) => step.code === code) ?? own?.steps[0])?.picture;
}

/** Was ein Code meint: ein Gebäude (auf Wunsch mit Stufe), einen Bauplatz oder eine Hub-Stufe. */
export function findBuilding(code) {
  const own = model.buildings.find((b) => b.code === code || b.steps.some((step) => step.code === code));
  if (own) return { building: own.id, homes: own.homes, step: own.code === code ? '' : code };
  const site = model.sites.find((s) => s.code === code);
  if (site) return { depths: site.depths, show: () => siteInfo(site) };
  const level = model.levels.find((l) => l.code === code);
  if (!level) return undefined;
  return { before: () => { chosen.level = level.nr; }, show: () => document.querySelector('.plan-head > .code')?.click() };
}
