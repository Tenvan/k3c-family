// Menü: Welten, Tiefen und Gemeinsames in ruhigen Zeilen, jede mit einem kleinen gemalten Bild.

import { $, el, openChanges, state, stillOf } from './data.js';
import { hashOf, route } from './route.js';
import { figure } from './sprite.js';

/** Offene Wünsche je Seite; Gebäude und Orte zählen bei den gemerkten Änderungen auf der Startseite. */
function wishesOn(page) {
  if (page.id === 'start') return openChanges().length;
  const codes = new Set(page.sections.flatMap((section) => section.tiles.filter((tile) => !tile.from).flatMap((tile) => [tile.code, tile.place, ...tile.pieces.map((piece) => piece.code)])));
  return openChanges().filter(({ code }) => codes.has(code)).length;
}

/** Bild einer Zeile: das Gemälde des Ortes, sonst das erste Standbild der Seite. */
function coverOf(page) {
  if (page.backdrop) return page.backdrop.url;
  // die Startseite selbst hat keine Plätze, sie leiht sich das Zielbild der ersten Welt
  if (page.id === 'start') return stillOf(state.pages.find((own) => own.kind === 'world')?.sections[0]?.tiles[0]?.pieces[0]);
  // gemalte Dinge haben als Stück oft nur einen Bogen aller Bewegungen, darum lieber ein ganzes Bild
  const tiles = page.sections.filter((section) => section.shape !== 'sound').flatMap((section) => section.tiles).filter((tile) => !tile.from);
  return [...tiles.filter((tile) => !tile.art), ...tiles].flatMap((tile) => tile.pieces).map(stillOf).find(Boolean);
}

/** Kleines Bild einer Zeile; beim Gemeinsamen das erste gemalte Ding, sonst ein ganzes Bild. */
function thumbOf(page) {
  const [first] = page.sections;
  if (page.kind === 'shared' && first?.tiles[0]?.art) {
    const box = el('span', 'no-image');
    box.append(figure(first.tiles[0].art, undefined, 48 / 30, 20));
    return box;
  }
  const cover = coverOf(page);
  return cover ? Object.assign(el('img'), { alt: '', decoding: 'async', src: cover }) : el('span', 'no-image', first?.shape === 'sound' ? '♪' : '');
}

function rowOf(page, sectionId) {
  const link = el('a', 'rail-row');
  // zwischen Welten und zwischen Tiefen bleibt der Abschnitt stehen
  const here = state.pages.find((p) => p.id === route.page);
  const stays = here?.kind === page.kind && page.sections.some((section) => section.id === sectionId);
  link.href = hashOf({ page: page.id, section: stays ? sectionId : page.sections[0]?.id });
  if (page.id === route.page) link.setAttribute('aria-current', 'page');
  const count = wishesOn(page);
  link.append(thumbOf(page), el('span', 'name', page.title));
  if (count > 0) link.append(Object.assign(el('i', '', count), { title: count === 1 ? '1 offener Wunsch' : `${count} offene Wünsche` }));
  return link;
}

let shown = '';

export function showRail() {
  const text = JSON.stringify([route.page, route.section, state.pages.map((page) => [page.id, coverOf(page), wishesOn(page)])]);
  if (text === shown) return;
  shown = text;
  $('#rail').replaceChildren(...state.menu.map(({ kind, title }) => {
    const group = el('div', 'rail-group');
    if (title) group.append(el('h2', '', title));
    group.append(...state.pages.filter((page) => page.kind === kind).map((page) => rowOf(page, route.section)));
    return group;
  }));
}
