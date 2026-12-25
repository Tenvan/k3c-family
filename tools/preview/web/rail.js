// Menü als Querschnitt durchs Spiel: übereinander liegende gemalte Streifen, der gewählte ist groß und hell.

import { $, el, openChanges, state } from './data.js';
import { hashOf, route } from './route.js';

const strips = new Map();
/** Orte und Gebäude stehen nicht als Stück auf ihrer Seite, nur ihr Buchstabe sagt, wohin sie gehören. */
const PLACE_LETTER = { welten: 'W', gebaeude: 'G' };

function countOn(page) {
  const codes = new Set(page.groups.flatMap((group) => group.pieces.map((piece) => piece.code)));
  return openChanges().filter(({ code }) => codes.has(code) || code[0] === PLACE_LETTER[page.id]).length;
}

function createStrip(page) {
  const strip = { link: el('a', 'strip'), image: el('img'), wishes: el('i') };
  strip.link.href = hashOf({ page: page.id, tab: '', rest: [] });
  Object.assign(strip.image, { alt: '', decoding: 'async' });
  strip.image.style.objectPosition = `50% ${page.focus}%`;
  strip.link.append(strip.image, el('span', '', page.title), strip.wishes);
  strips.set(page.id, strip);
  return strip;
}

export function showRail() {
  const links = state.pages.map((page) => {
    const strip = strips.get(page.id) ?? createStrip(page);
    if (page.cover && strip.image.getAttribute('src') !== page.cover) strip.image.src = page.cover;
    const count = countOn(page);
    strip.wishes.hidden = count === 0;
    strip.wishes.textContent = count;
    strip.wishes.title = count === 1 ? '1 offener Wunsch' : `${count} offene Wünsche`;
    if (page.id === route.page) strip.link.setAttribute('aria-current', 'page');
    else strip.link.removeAttribute('aria-current');
    return strip.link;
  });
  const rail = $('#rail');
  if (rail.children.length !== links.length) rail.replaceChildren(...links);
}
