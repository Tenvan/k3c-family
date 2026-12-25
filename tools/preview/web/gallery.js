// Bilder, Filme und Klänge eines Reiters als Karten. Karten bleiben beim Nachladen erhalten, damit Filme nicht neu anlaufen.

import { age, el, kind, last, openWishes } from './data.js';

const FRESH_MS = 60_000;
const cards = new Map();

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

const loose = new Map();

/** Bild oder Film eines Stücks ohne Karte; bleibt beim Nachladen stehen. */
export function moving(piece) {
  const version = last(piece);
  if (loose.get(piece.code)?.url !== version.url) loose.set(piece.code, { url: version.url, node: preview(version) });
  return loose.get(piece.code).node;
}

function createCard(piece, open) {
  const card = { box: el('figure'), medium: el('div', 'medium'), title: el('i'), wishes: el('em'), info: el('span'), url: '' };
  const caption = el('button', 'caption');
  caption.append(el('b', 'code', piece.code), card.title, card.wishes, card.info);
  caption.onclick = () => open(piece.code);
  if (kind(last(piece).url) !== 'audio') {
    card.box.classList.add('picture');
    card.medium.onclick = () => open(piece.code);
  }
  card.box.append(card.medium, caption);
  card.box.dataset.code = piece.code;
  cards.set(piece.code, card);
  return card;
}

function showAge(box, info, piece) {
  const version = last(piece);
  info.textContent = (piece.versions.length > 1 ? `Fassung ${version.nr}, ` : '') + age(version.time);
  box.classList.toggle('fresh', Date.now() - version.time < FRESH_MS);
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
  card.piece = piece;
  showAge(card.box, card.info, piece);
  return card.box;
}

/** Frischt nur die Zeitangaben auf; alles andere bleibt samt Fokus stehen. */
export function refreshAges() {
  for (const { box, info, piece } of cards.values()) if (box.isConnected) showAge(box, info, piece);
}

/** Tauscht Kinder nur aus, wenn sich die Reihe wirklich geändert hat; ein Feld, in dem jemand schreibt, behält die Tastatur. */
export function arrange(parent, wanted) {
  const same = parent.children.length === wanted.length && wanted.every((node, i) => parent.children[i] === node);
  if (same) return;
  const active = document.activeElement;
  parent.replaceChildren(...wanted);
  if (active !== document.activeElement && parent.contains(active)) active.focus({ preventScroll: true });
}

const grids = new Map();

/** Raster mit Karten; `key` hält es über das Nachladen hinweg. */
export function gallery(key, list, wide, open) {
  const grid = grids.get(key) ?? el('div', wide ? 'cards wide' : 'cards');
  grids.set(key, grid);
  arrange(grid, list.map((piece) => updateCard(piece, open)));
  return grid;
}

export function scrollToCard(code) {
  const box = cards.get(code)?.box;
  if (box?.isConnected) box.scrollIntoView({ block: 'nearest', behavior: 'instant' });
}
