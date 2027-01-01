// Eine Seite (B-1573): Kopf mit Stand, Abschnitte als Reiter, darunter ein Raster gleich großer Kacheln. Welten, Tiefen und
// Gemeinsames benutzen alle dieselbe Darstellung.

import { $, countOf, el } from './data.js';
import { hashOf, route } from './route.js';
import { gridOf } from './tile.js';

/** Balken: eigene Bilder hell, gemeinsame gedämpft, Fehlendes leer. */
export function bar({ own, shared, all }) {
  const box = el('span', 'bar');
  for (const [name, count] of [['own', own], ['shared', shared]]) {
    const part = el('i', name);
    part.style.width = `${all > 0 ? (count / all) * 100 : 0}%`;
    box.append(part);
  }
  return box;
}

/** „54 von 63 Plätzen gefüllt: 35 eigene, 19 gemeinsame, 9 fehlen noch“ */
export function countWords({ own, shared, missing, all }) {
  const parts = [...(shared > 0 ? [`${own} eigene`, `${shared} gemeinsame`] : []), missing > 0 ? `${missing} ${missing === 1 ? 'fehlt' : 'fehlen'} noch` : 'nichts fehlt'];
  return `${own + shared} von ${all} Plätzen gefüllt: ${parts.join(', ')}`;
}

function showHead(page) {
  $('#page-title').textContent = page.title;
  $('#lead').textContent = page.lead;
  document.title = `${page.title}, K3C Vorschau`;
  const count = countOf(page.sections.flatMap((section) => section.tiles));
  const counted = ['world', 'depth', 'shared'].includes(page.kind);
  $('#stand').hidden = !counted;
  if (counted) $('#stand').replaceChildren(bar(count), el('span', '', countWords(count)));
}

function tabOf(page, section, current) {
  const link = el('a', '', section.title);
  link.href = hashOf({ page: page.id, section: section.id });
  if (current) link.setAttribute('aria-current', 'true');
  const { missing, all } = countOf(section.tiles);
  if (section.tiles.length > 0) link.append(el('small', '', page.kind === 'bench' ? all : `${all - missing}/${all}`));
  return link;
}

/** Abschnitte; am Ende der Knopf zur eigenen Ansicht, auf jeder Seite an derselben Stelle. */
function showTabs(page) {
  const views = page.sections.filter((section) => section.view).map((section) => {
    const link = el('a', 'view', section.view.title);
    link.href = hashOf({ page: page.id, section: section.id, rest: [section.view.id] });
    if (route.section === section.id && route.rest[0] === section.view.id) link.setAttribute('aria-current', 'true');
    return link;
  });
  const inView = views.some((view) => view.hasAttribute('aria-current'));
  $('#tabs').replaceChildren(...page.sections.map((section) => tabOf(page, section, !inView && section.id === route.section)), el('span', 'gap'), ...views);
}

export function showFrame(page) {
  showHead(page);
  showTabs(page);
}

/** Kacheln eines Abschnitts. */
export function showSection(page, section, open) {
  if (section.tiles.length === 0) return [el('p', 'empty', 'Hier ist noch nichts.')];
  return [gridOf(section.tiles.map((tile) => ({ page, section, tile })), open)];
}
