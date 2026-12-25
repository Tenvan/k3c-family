// Reiter einer Seite. Volle Seiten ordnen sie in Zeilen mit Überschrift, die letzte Zeile gehört der gewählten Welt.

import { $, el, openChanges } from './data.js';
import { hashOf, route } from './route.js';
import { specialsOn, subjectsOn, worldById } from './worlds.js';

export const ALL = 'Alle';
/** Reiter mit allem, was es nur in der gewählten Welt gibt */
export const OWN = 'Welt';

/** Reiter der Startseite mit allen Wünschen von Ralf */
export const CHANGES = 'Gemerkte Änderungen';

export const isOther = (piece) => piece.world && piece.world !== route.world;
export const ownPieces = (page) => page.groups.flatMap((group) => group.pieces).filter((piece) => piece.world === route.world);
export const hasOwn = (page) => page.worlds && page.id !== 'welten' && route.world !== 'standard' && Boolean(worldById(route.world))
  && (specialsOn(worldById(route.world), page.id).length > 0 || ownPieces(page).length > 0);

/** Gruppen einer Seite ohne Stücke anderer Welten; eigene Stücke der gewählten Welt stehen in ihrer Zeile. */
export function groupsOf(page) {
  if (!page.worlds) return page.groups;
  const own = hasOwn(page) ? route.world : undefined;
  return page.groups.map((group) => ({ ...group, pieces: group.pieces.filter((piece) => !isOther(piece) && !(own && piece.world === own)) }))
    .filter((group) => group.pieces.length > 0);
}

/** Zeilen mit ihren Reitern; ohne Einteilung steht alles in einer Zeile ohne Überschrift. */
function rowsOf(page) {
  const groups = groupsOf(page).map((group) => group.title);
  const all = groups.length > 1 && !page.plan ? [ALL] : [];
  const own = hasOwn(page) ? [OWN, ...subjectsOn(worldById(route.world), page.id)] : [];
  const plan = page.plan ? [page.plan.title] : [];
  if (!page.rows) return [{ title: '', tabs: [...plan, ...(page.id === 'start' ? [CHANGES] : []), ...own, ...groups, ...all] }];
  const sorted = new Set(page.rows.flatMap((row) => row.groups));
  const rows = page.rows.map((row) => ({ title: row.title, tabs: row.groups.filter((title) => groups.includes(title)) }));
  rows[0].tabs = [...plan, ...rows[0].tabs, ...all];
  return [
    ...rows, { title: 'Weiteres', tabs: groups.filter((title) => !sorted.has(title)) },
    { title: own.length > 0 ? `Nur in ${worldById(route.world).title}` : '', tabs: own },
  ].filter((row) => row.tabs.length > 0);
}

export const tabsOf = (page) => rowsOf(page).flatMap((row) => row.tabs);

function labelOf(page, title) {
  if (title === CHANGES) return openChanges().length > 0 ? `${title} (${openChanges().length})` : title;
  if (title !== OWN) return title;
  return page.rows ? 'Alles auf einen Blick' : `Nur in ${worldById(route.world).title}`;
}

function tabLink(page, title) {
  const link = el('a', '', labelOf(page, title));
  link.href = hashOf({ page: page.id, tab: title, rest: [] });
  if (title === route.tab) link.setAttribute('aria-current', 'true');
  return link;
}

export function showTabs(page) {
  const rows = tabsOf(page).length < 2 ? [] : rowsOf(page);
  $('#tabs').classList.toggle('rows', Boolean(page.rows));
  $('#tabs').replaceChildren(...rows.map(({ title, tabs }) => {
    const row = el('nav');
    if (title) row.append(el('span', '', title));
    if (title) row.setAttribute('aria-label', title);
    const links = el('div');
    links.append(...tabs.map((tab) => tabLink(page, tab)));
    row.append(links);
    return row;
  }));
}
