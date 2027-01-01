// Adresse der Seite: `#/aegypten/gebaeude` für Seite und Abschnitt, dahinter ein Platz (`/castle`) oder eine eigene Ansicht
// (`/inseln/island1`, `/bauplan`). `#F14` meint ein Stück, `#W3-6` oder `#G7` einen Ort oder ein Gebäude. Adressen aus der
// Zeit vor dem Umbau führen an die neue Stelle (B-1573).

import { pageById, sectionById, spotAt, state } from './data.js';

export const PIECE = /^#[A-Z]\d+$/;
export const PLACE = /^#[WG]\d+([+-]\d+)?$/;
const WORLD = 'k3c-welt';

/** Wo die Seite gerade steht; `rest` ist die Auswahl innerhalb eines Abschnitts. */
export const route = { page: 'start', section: '', rest: [] };

export function parse(hash) {
  const [page = '', section = '', ...rest] = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  return { page, section, rest };
}

export const hashOf = ({ page, section, rest = [] }) => `#/${[page, section, ...rest].filter(Boolean).map(encodeURIComponent).join('/')}`;

/** Welt, die zuletzt offen war; alte Adressen ohne Welt meinen sie. */
export const lastWorld = () => state.pages.find((page) => page.kind === 'world' && page.key === localStorage.getItem(WORLD)) ?? state.pages.find((page) => page.kind === 'world');
export function rememberWorld(page) {
  if (page.kind === 'world') localStorage.setItem(WORLD, page.key);
}

/** Frühere Menüpunkte, die heute Abschnitte jeder Welt sind. */
const OLD_PAGES = { welten: 'ueberblick', landschaft: 'landschaft', gebaeude: 'gebaeude', gegner: 'gegner', reittiere: 'reittiere' };
const OLD_VIEWS = { 'gebaeude/Bauplan': ['bauplan'], 'start/Gemerkte Änderungen': [] };

function oldHome({ page, section, rest }) {
  if (page === 'welten' && section === 'Aufbau') {
    const world = state.pages.find((p) => p.kind === 'world' && p.key === rest[0]) ?? lastWorld();
    return { page: world?.id, section: 'ueberblick', rest: ['inseln', ...rest.slice(1)] };
  }
  const moved = state.moved[`${page}/${section}`] ?? state.moved[section];
  if (moved) return { ...parse(moved), rest: [] };
  if (OLD_PAGES[page]) return { page: lastWorld()?.id, section: OLD_PAGES[page], rest: OLD_VIEWS[`${page}/${section}`] ?? [] };
  return { page, section: page === 'start' && section === 'Gemerkte Änderungen' ? 'wuensche' : '', rest: [] };
}

/** Ziel einer Adresse; Unbekanntes führt zum Start. */
export function homeOf(target) {
  const known = (t) => sectionById(pageById(t.page), t.section);
  const home = known(target) || (pageById(target.page) && !target.section) ? target : oldHome(target);
  const page = pageById(home.page);
  if (!page) return { page: 'start', section: state.pages[0]?.sections[0]?.id ?? '', rest: [] };
  return { page: page.id, section: known(home) ? home.section : page.sections[0].id, rest: known(home) ? home.rest : [] };
}

/** Platz der Adresse, wenn sie einen nennt. */
export const chosenSpot = () => (route.rest[0] ? spotAt(`${route.page}/${route.section}/${route.rest[0]}`) : undefined);
