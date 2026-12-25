// Start der Seite: Adresse und Menüpunkt, Nachladen, Tasten und Klicks.

import { findBuilding, loadBuildings, showBuildings } from './buildings.js';
import { $, age, el, homeOf, last, load, pageById, pieces, state } from './data.js';
import { closeDrawer, drawer } from './drawer.js';
import { arrange, gallery, refreshAges } from './gallery.js';
import { loadMounts, showMounts } from './mounts.js';
import { showRail } from './rail.js';
import { chooseWorld, hashOf, parse, PIECE, PLACE, route } from './route.js';
import { showChanges, showStart } from './start.js';
import { forgetLevels } from './strip.js';
import { close, fit, open, showButtons, showPins, step, stepVersion, toggleGrid, togglePause, toggleSlow, toggleSound, view } from './viewer.js';
import { ALL, CHANGES, groupsOf, hasOwn, isOther, OWN, ownPieces, showTabs, tabsOf } from './tabs.js';
import { clearMark, markSpot, saveWish, showWishes } from './wishes.js';
import { allWorlds, findWorldPlace, loadWorlds, showOwn, showWorlds, subjectsOn, worldById, worldSwitch } from './worlds.js';

const POLL_MS = 3000;
let stamp = '';
/** Hinter Großansicht oder Detailfeld hat sich etwas geändert, die Seite ist noch nicht neu gezeichnet. */
let stale = false;

/** Ansichten aus den Spieldaten: laden, zeichnen und Codes finden; Tiere haben keine eigenen Codes. */
const PLANS = {
  welten: { letter: 'W', load: loadWorlds, show: () => showWorlds([route.world, ...route.rest.slice(1)], pickPlace, draw), find: findWorldPlace, changed: forgetLevels },
  gebaeude: { letter: 'G', load: loadBuildings, show: () => showBuildings(draw), find: findBuilding, changed: () => {} },
  reittiere: { load: loadMounts, show: () => showMounts(open), changed: () => {} },
};

const onPlan = () => Boolean(PLANS[route.page]) && route.tab === pageById(route.page)?.plan?.title;

/** Schaltet die Welt um; Seiten mit Bildern zeigen dann zuerst, was dort anders ist. */
function pickWorld(id) {
  chooseWorld(id);
  const page = pageById(route.page);
  void go({ page: page.id, tab: !page.plan && hasOwn(page) ? OWN : route.tab, rest: page.id === 'welten' ? [id] : [] });
}

function pickPlace(rest) {
  chooseWorld(rest[0]);
  void go({ ...route, rest });
}

function content(page) {
  if (page.id === 'start' && route.tab === page.plan.title) return showStart(openCode, refresh);
  if (page.id === 'start' && route.tab === CHANGES) return showChanges(openCode, refresh);
  if (onPlan()) return PLANS[page.id].show();
  const world = worldById(route.world);
  if (route.tab === OWN) return showOwn(world, page.id, ownPieces(page), open);
  if (hasOwn(page) && subjectsOn(world, page.id).includes(route.tab)) return showOwn(world, page.id, ownPieces(page), open, route.tab);
  const groups = groupsOf(page).filter((g) => route.tab === ALL || g.title === route.tab);
  return groups.flatMap((g) => [
    ...(route.tab === ALL ? [el('h2', '', g.title)] : []), gallery(`${page.id}/${g.title}`, g.pieces, g.wide, open),
  ]);
}

/** Zeichnet Kopf, Reiter und Inhalt der gewählten Seite. */
function draw() {
  stale = false;
  const page = pageById(route.page) ?? state.pages[0];
  route.page = page.id;
  if (allWorlds().length > 0 && !worldById(route.world)) chooseWorld(allWorlds()[0]?.id ?? 'standard');
  if (!tabsOf(page).includes(route.tab)) Object.assign(route, { tab: tabsOf(page)[0] ?? '', rest: [] });
  $('#page-title').textContent = page.title;
  $('#lead').textContent = page.lead;
  document.title = `${page.title}, K3C Vorschau`;
  showTabs(page);
  $('#worlds').hidden = !page.worlds;
  $('#worlds').replaceChildren(...worldSwitch(route.world, pickWorld));
  showRail();
  arrange($('main'), content(page));
}

/** Wechselt die Seite; ein neuer Menüpunkt blendet weich über. */
async function go(target) {
  const moved = target.page !== route.page || target.tab !== route.tab;
  const turned = target.page !== route.page;
  Object.assign(route, target);
  showNewest();
  if (route.page === 'welten' && worldById(route.rest[0])) chooseWorld(route.rest[0]);
  history.replaceState(null, '', hashOf(route));
  if (moved) closeDrawer();
  await Promise.all(plansOf(route.page).map(loadPlan));
  const render = () => {
    draw();
    if (moved) scrollTo({ top: 0, behavior: 'instant' });
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!turned || calm || document.hidden || !document.startViewTransition || !$('main').firstChild) return render();
  const change = document.startViewTransition(render);
  change.ready.catch(() => {}); // nur die Überblendung entfiel, etwa bei verdecktem Fenster
  change.finished.catch(() => {});
  await change.updateCallbackDone;
}

/** Spieldaten, die eine Seite braucht. */
function plansOf(id) {
  const buildings = id === 'start' && state.wishes.some((w) => w.code.startsWith('G'));
  return [...new Set([...(pageById(id)?.worlds ? ['welten'] : []), ...(PLANS[id] ? [id] : []), ...(buildings ? ['gebaeude'] : [])])];
}

async function loadPlan(id) {
  try {
    if (await PLANS[id].load()) {
      PLANS[id].changed();
      return true;
    }
  } catch (e) {
    $('#status').textContent = `Daten nicht lesbar: ${e.message}`;
  }
  return false;
}

/** Öffnet einen Ort oder ein Gebäude; false, wenn es den Code nicht gibt. */
async function openPlace(code) {
  const id = Object.keys(PLANS).find((key) => PLANS[key].letter === code[0]);
  await loadPlan(id);
  const found = PLANS[id].find(code);
  if (!found) return false;
  if (view.current) close();
  // ein Gebäude, das es nur in anderen Welten gibt, zeigt seine eigene
  if (found.homes?.length > 0 && route.world !== 'standard' && !found.homes.includes(route.world)) chooseWorld(found.homes[0]);
  found.before?.();
  await go({ page: id, tab: pageById(id).plan.title, rest: found.rest });
  found.show();
  return true;
}

/** Öffnet ein Stück, einen Ort oder ein Gebäude; false, wenn es den Code nicht gibt. */
async function openCode(code) {
  if (PLACE.test(`#${code}`)) return openPlace(code);
  const piece = pieces().find((p) => p.code === code);
  if (!piece) return false;
  const stays = !isOther(piece);
  if (!stays && pageById(piece.page).worlds) chooseWorld(piece.world);
  const shown = piece.page === route.page && content(pageById(route.page)).some((part) => part.querySelector?.(`[data-code="${code}"]`));
  if (!stays || !shown) {
    if (pageById(piece.page).worlds) await loadPlan('welten');
    await go({ page: piece.page, tab: hasOwn(pageById(piece.page)) && piece.world === route.world ? OWN : piece.group, rest: [] });
  }
  return open(code);
}

/** Folgt der Adresse beim Start und bei jedem Klick auf einen Verweis. */
async function follow() {
  const { hash } = location;
  if (PLACE.test(hash) || PIECE.test(hash)) {
    if (hash.slice(1) === view.current?.code) return;
    if (!(await openCode(hash.slice(1)))) {
      await go({ ...route });
      $('#status').textContent = `${hash.slice(1)}: gibt es nicht`;
    }
    return;
  }
  if (view.current) close();
  await go(homeOf(parse(hash)));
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
  if (!first && state.stamp !== stamp && !view.current) return location.reload();
  stamp ||= state.stamp;
  if (first) return follow();
  if (!$('#status').textContent.includes('gibt es nicht')) showNewest();
  if (view.current) {
    stale ||= changed;
    showWishes(refresh);
    showPins();
    showButtons();
    return;
  }
  // nur bei Neuem zeichnen: Sonst verlöre die Tastatur alle drei Sekunden ihren Platz
  for (const id of plansOf(route.page)) changed = (await loadPlan(id)) || changed;
  drawer.showWishes();
  if (changed || stale) draw();
  else refreshAges();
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
  if (!typing && !view.mark) return close();
  clearMark();
  $('#viewer').focus({ preventScroll: true });
}

const KEYS = {
  ArrowLeft: () => step(-1), ArrowRight: () => step(1), ArrowUp: () => stepVersion(1), ArrowDown: () => stepVersion(-1),
  ' ': togglePause, r: toggleGrid, l: toggleSlow, t: toggleSound,
};

function onKey(event) {
  if (!view.current) {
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
  clearMark();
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
