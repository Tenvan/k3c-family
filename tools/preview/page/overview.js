// Übersicht: Teile und Gruppen mit Karten. Karten bleiben beim Nachladen erhalten, damit Filme nicht neu anlaufen.

import { $, age, el, kind, last, openWishes, pieces, state } from './data.js';

const FRESH_MS = 60_000;
const cards = new Map();
const sections = new Map();

/** Filme laden und laufen nur, solange sie zu sehen sind. */
const visible = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) {
      target.pause();
      continue;
    }
    if (!target.src) target.src = target.dataset.url;
    target.play().catch(() => {});
  }
}, { rootMargin: '200px' });

function preview(version) {
  const url = version.small ?? version.url;
  const node = el(kind(url));
  if (node.tagName === 'VIDEO') {
    Object.assign(node, { muted: true, loop: true, playsInline: true, preload: 'none' });
    node.dataset.url = url;
    visible.observe(node);
    return node;
  }
  if (node.tagName === 'AUDIO') Object.assign(node, { controls: true, preload: 'none' });
  else Object.assign(node, { alt: '', decoding: 'async', loading: 'lazy' });
  node.src = url;
  return node;
}

function createCard(piece, open) {
  const card = { box: el('figure'), medium: el('div', 'medium'), title: el('i'), wishes: el('em'), info: el('span'), url: '' };
  const caption = el('figcaption');
  caption.append(el('b', 'code', piece.code), card.title, card.wishes, card.info);
  caption.onclick = () => open(piece.code);
  if (kind(last(piece).url) !== 'audio') {
    card.box.classList.add('picture');
    card.medium.onclick = () => open(piece.code);
  }
  card.box.append(card.medium, caption);
  cards.set(piece.code, card);
  return card;
}

function updateCard(piece, open) {
  const card = cards.get(piece.code) ?? createCard(piece, open);
  const version = last(piece);
  if (card.url !== version.url) {
    card.url = version.url;
    card.medium.replaceChildren(preview(version));
  }
  const count = openWishes(piece.code).length;
  card.title.textContent = piece.title;
  card.wishes.hidden = count === 0;
  card.wishes.textContent = count === 1 ? '1 Wunsch' : `${count} Wünsche`;
  card.info.textContent = (piece.versions.length > 1 ? `Fassung ${version.nr}, ` : '') + age(version.time);
  card.box.classList.toggle('fresh', Date.now() - version.time < FRESH_MS);
  return card.box;
}

/** Tauscht Kinder nur aus, wenn sich die Reihe wirklich geändert hat. */
function arrange(parent, wanted) {
  const same = parent.children.length === wanted.length && wanted.every((node, i) => parent.children[i] === node);
  if (!same) parent.replaceChildren(...wanted);
}

function updateSection(part, open) {
  let section = sections.get(part.id);
  if (!section) {
    section = { box: el('section', part.wide ? 'wide' : ''), heading: el('h2', '', part.title), groups: new Map() };
    section.box.id = part.id;
    sections.set(part.id, section);
  }
  const content = [section.heading];
  for (const name of new Set(part.pieces.map((p) => p.group ?? ''))) {
    const group = section.groups.get(name) ?? { heading: el('h3', '', name), cards: el('div', 'cards') };
    section.groups.set(name, group);
    if (name) content.push(group.heading);
    content.push(group.cards);
    arrange(group.cards, part.pieces.filter((p) => (p.group ?? '') === name).map((p) => updateCard(p, open)));
  }
  arrange(section.box, content);
  return section.box;
}

export function showOverview(open) {
  arrange($('main'), state.parts.map((part) => updateSection(part, open)));
  $('#jump').replaceChildren(...state.parts.map((part) => {
    const link = el('a', '', part.title);
    link.href = `#${part.id}`;
    link.append(el('span', '', part.pieces.length));
    return link;
  }));
  const newest = pieces().reduce((time, piece) => Math.max(time, last(piece).time), 0);
  $('#status').textContent = newest > 0 ? `Zuletzt neu: ${age(newest)}` : 'Noch nichts eingestellt';
}

export function scrollToCard(code) {
  cards.get(code)?.box.scrollIntoView({ block: 'nearest', behavior: 'instant' });
}
