// Start der Seite: Adresse, Nachladen, Tasten und Klicks.

import { findBuilding, loadBuildings, showPlan } from './buildings.js';
import { $, age, arrange, last, load, openChanges, pageById, pieces, sectionById, spotOf, spots, state } from './data.js';
import { closeDrawer, drawer } from './drawer.js';
import { fit, look, toggleGrid, togglePause, toggleSlow, toggleSound } from './medium.js';
import { showFrame, showSection } from './page.js';
import { showRail } from './rail.js';
import { chosenSpot, hashOf, homeOf, lastWorld, parse, PIECE, PLACE, rememberWorld, route } from './route.js';
import { showChanges, showStart } from './start.js';
import { close, open, renew, step, stepVersion, view } from './viewer.js';
import { clearMark, markSpot, saveWish, showWishes } from './wishes.js';
import { findWorldPlace, loadWorlds, showWorldPlan } from './worlds.js';

const POLL_MS = 3000;
let stamp = '';
/** Hinter Großansicht oder Detailfeld hat sich etwas geändert, die Seite ist noch nicht neu gezeichnet. */
let stale = false;

const worldOf = (page) => (page.kind === 'world' ? page.key : 'standard');

/** Eigene Ansichten aus den Spieldaten; sie stehen auf jeder Seite an derselben Stelle. */
const VIEWS = {
  inseln: { load: () => loadWorlds(), show: (page) => showWorldPlan(page.key, route.rest[1], (island) => void go({ ...route, rest: ['inseln', island] }), draw) },
  bauplan: { load: (page) => loadBuildings(worldOf(page)), show: (page) => showPlan(page.depth, draw) },
};
const viewOf = () => VIEWS[route.rest[0]];

function content(page, section) {
  if (page.id === 'start') return section.id === 'wuensche' ? showChanges(openCode, refresh) : showStart(openCode, refresh);
  return viewOf()?.show(page) ?? showSection(page, section, (spot) => void open(spot));
}

/** Zeichnet Kopf, Abschnitte und Inhalt der gewählten Seite. */
function draw() {
  stale = false;
  Object.assign(route, homeOf(route));
  const page = pageById(route.page);
  rememberWorld(page);
  showRail();
  showFrame(page);
  const section = sectionById(page, route.section);
  $('main').dataset.section = section.id;
  arrange($('main'), content(page, section));
}

/** Holt die Spieldaten der Seite; true, wenn sich etwas geändert hat. */
async function loadView() {
  const page = pageById(route.page);
  const wishes = page?.id === 'start' && openChanges().some((w) => w.code.startsWith('G'));
  try {
    if (wishes) return await loadBuildings('standard');
    return Boolean(await viewOf()?.load(page));
  } catch (e) {
    $('#status').textContent = `Daten nicht lesbar: ${e.message}`;
    return false;
  }
}

/** Wechselt Seite, Abschnitt oder Ansicht. */
async function go(target) {
  const next = homeOf(target);
  const moved = next.page !== route.page || next.section !== route.section || next.rest[0] !== route.rest[0];
  Object.assign(route, next);
  showNewest();
  history.replaceState(null, '', hashOf(route));
  if (moved) closeDrawer();
  await loadView();
  draw();
  if (moved) scrollTo({ top: 0, behavior: 'instant' });
}

const goTo = ({ page, section }, rest = []) => go({ page: page.id, section: section.id, rest });

/** Platz eines Gebäudes: auf der offenen Seite, sonst in der letzten Welt, sonst dort, wo es steht. */
function buildingSpot({ building, homes }) {
  const slot = building === 'foundation' ? 'castle' : building;
  const all = spots().filter(({ tile }) => tile.detail?.building === slot && tile.state !== 'absent');
  const on = (key) => all.find(({ page }) => page.key === key);
  return on(pageById(route.page)?.key) ?? on(homes[0]) ?? on(lastWorld()?.key) ?? all[0];
}

/** Öffnet ein Gebäude oder einen Bauplatz. */
async function openBuilding(code) {
  const here = pageById(route.page);
  await loadBuildings(here?.kind === 'world' ? here.key : 'standard');
  let found = findBuilding(code);
  if (!found) {
    await loadBuildings('standard');
    found = findBuilding(code);
  }
  if (!found) return false;
  if (found.building) {
    const spot = buildingSpot(found);
    if (!spot) return false;
    await goTo(spot);
    await open(spot, found.step);
    return true;
  }
  if (view.spot) close();
  found.before?.();
  const depth = here?.depth ?? 0;
  const page = found.depths && !found.depths.includes(depth) ? state.pages.find((p) => p.depth === found.depths[0]) : here?.depth === undefined ? lastWorld() : here;
  await go({ page: page.id, section: 'gebaeude', rest: ['bauplan'] });
  found.show();
  return true;
}

/** Öffnet Welt, Insel, Ebene oder eine Besonderheit. */
async function openWorldPlace(code) {
  await loadWorlds();
  const found = findWorldPlace(code);
  const page = state.pages.find((p) => p.key === found?.world);
  if (!page) return false;
  if (view.spot) close();
  await go({ page: page.id, section: 'ueberblick', rest: ['inseln', ...found.rest] });
  found.show();
  return true;
}

/** Öffnet ein Stück, einen Ort oder ein Gebäude an seinem Platz; false, wenn es den Code nicht gibt. */
async function openCode(code) {
  const spot = spotOf(code);
  if (!spot) return PLACE.test(`#${code}`) && (code[0] === 'G' ? openBuilding(code) : openWorldPlace(code));
  await goTo(spot);
  await open(spot, spot.tile.pieces.some((piece) => piece.code === code) ? code : '');
  return true;
}

/** Folgt der Adresse beim Start und bei jedem Klick auf einen Verweis. */
async function follow() {
  const { hash } = location;
  if (PLACE.test(hash) || PIECE.test(hash)) {
    if (hash.slice(1) === look.shown?.code) return;
    if (await openCode(hash.slice(1))) return;
    await go({ ...route });
    $('#status').textContent = `${hash.slice(1)}: gibt es nicht`;
    return;
  }
  if (view.spot) close();
  await go(parse(hash));
  const spot = chosenSpot();
  if (spot) await open(spot);
}

async function refresh() {
  let changed;
  try {
    changed = await load();
  } catch {
    $('#status').textContent = 'Vorschau nicht erreichbar, neuer Versuch …';
    return;
  }
  const first = !stamp;
  if (!first && state.stamp !== stamp && !view.spot) return location.reload();
  stamp ||= state.stamp;
  if (first) return follow();
  if (!$('#status').textContent.includes('gibt es nicht')) showNewest();
  if (view.spot) {
    stale ||= changed;
    if (changed) renew();
    if (view.spot) showWishes(refresh);
    return;
  }
  // nur bei Neuem zeichnen: Sonst verlöre die Tastatur alle drei Sekunden ihren Platz
  changed = (await loadView()) || changed;
  drawer.showWishes();
  if (changed || stale) draw();
}

function showNewest() {
  const newest = pieces().reduce((time, piece) => Math.max(time, last(piece).time), 0);
  $('#status').textContent = newest > 0 ? `Zuletzt neu: ${age(newest)}` : '';
}

/** Springt zu einem Code; bei Bildern genügt die Nummer, weil es sie nur einmal gibt. */
async function jump(input) {
  const wanted = input.value.trim().toUpperCase().replace(/\s/g, '').replace('−', '-');
  const digits = wanted.replace(/^\D+/, '');
  const known = PLACE.test(`#${wanted}`) ? wanted : (pieces().find((p) => p.code === wanted) ?? pieces().find((p) => p.code.slice(1) === digits))?.code;
  if (known && (await openCode(known))) {
    input.value = '';
    return;
  }
  input.select();
  $('#status').textContent = `${wanted || 'Leer'}: gibt es nicht`;
}

function escape(typing) {
  if (!typing && !look.mark) return close();
  clearMark();
  $('#viewer').focus({ preventScroll: true });
}

const KEYS = {
  ArrowLeft: () => step(-1), ArrowRight: () => step(1), ArrowUp: () => stepVersion(1), ArrowDown: () => stepVersion(-1),
  ' ': togglePause, r: toggleGrid, l: toggleSlow, t: toggleSound,
};

function onKey(event) {
  if (!view.spot) {
    if (event.key === 'Escape') closeDrawer();
    return;
  }
  const typing = event.target.tagName === 'TEXTAREA';
  if (event.key === 'Escape') {
    event.preventDefault();
    return escape(typing);
  }
  if (typing) {
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    return void saveWish(refresh);
  }
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.target.tagName === 'BUTTON' && (event.key === ' ' || event.key === 'Enter')) return;
  const act = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
  if (!act) return;
  event.preventDefault();
  act();
}

view.onChange = () => {
  if (!look.mark) clearMark();
  showWishes(refresh);
};
view.onClose = () => {
  if (stale) draw();
};
drawer.refresh = async () => {
  if (await load()) draw();
};
$('#sheet').onclick = markSpot;
$('#older').onclick = () => stepVersion(-1);
$('#newer').onclick = () => stepVersion(1);
$('#grid-toggle').onclick = toggleGrid;
$('#sound').onclick = toggleSound;
$('#slow').onclick = toggleSlow;
$('#pause').onclick = togglePause;
$('#close').onclick = close;
$('#save').onclick = () => saveWish(refresh);
$('#search').onkeydown = (event) => {
  if (event.key !== 'Enter') return;
  event.stopPropagation(); // sonst landet das Enter in der eben geöffneten Großansicht
  void jump(event.target);
};
addEventListener('keydown', onKey);
addEventListener('resize', fit);
addEventListener('hashchange', () => void follow());

async function poll() {
  try {
    await refresh();
  } finally {
    setTimeout(poll, POLL_MS);
  }
}
void poll();
