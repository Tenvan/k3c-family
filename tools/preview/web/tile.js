// Die Kachel: ein Ding, ein Bild, ein Name, ein Code. Leere Plätze haben dieselbe Größe und nennen den Grund (B-1573).

import { age, el, kind, last, openWishes, sourceOf } from './data.js';
import { figure } from './sprite.js';

/** Breite durch Höhe je Art des Abschnitts, wie in base.css. */
const RATIO = { scene: 16 / 9, thing: 4 / 3 };
const MOST = 20;
const FRESH_MS = 60_000;

/** Filme laden erst, wenn sie zu sehen sind, und laufen nur unter der Maus: Die Seite bleibt ruhig. */
const visible = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting || target.src) continue;
    target.src = target.dataset.url;
    visible.unobserve(target);
  }
}, { rootMargin: '300px' });

function film(url) {
  const node = Object.assign(el('video'), { muted: true, loop: true, playsInline: true, preload: 'metadata' });
  // nicht das erste Bild: Viele Filme beginnen schwarz
  node.dataset.url = `${url}#t=0.6`;
  visible.observe(node);
  return node;
}

function shot(piece) {
  const version = last(piece);
  const url = version.small ?? version.url;
  if (kind(url) === 'video') return film(url);
  const image = Object.assign(el('img'), { alt: '', decoding: 'async', loading: 'lazy' });
  // sehr breite Bögen und hohe Bilder ganz zeigen statt nur ihre Mitte
  image.onload = () => image.classList.toggle('whole', image.naturalWidth > 2.3 * image.naturalHeight || image.naturalWidth < 0.9 * image.naturalHeight);
  image.src = url;
  return image;
}

/** Bild einer Kachel: das gemalte Ding vor seinem Ort, sonst Bild oder Film des ersten Stücks. */
function mediumOf({ page, section, tile }) {
  const shape = section.shape === 'thing' ? 'thing' : 'scene';
  if (tile.art) return figure(tile.art, page.backdrop, RATIO[shape], MOST);
  return tile.pieces[0] ? shot(tile.pieces[0]) : undefined;
}

const player = new Audio();
let playing;

function stop() {
  player.pause();
  playing?.classList.remove('playing');
  playing = undefined;
}
player.onended = stop;

/** Spielt einen Klang direkt auf der Kachel; immer nur einen zugleich. */
function playButton(piece, title) {
  const button = el('button', 'play');
  button.setAttribute('aria-label', `${title} anhören`);
  button.onclick = (event) => {
    event.stopPropagation();
    const again = playing === button;
    stop();
    if (again) return;
    playing = button;
    button.classList.add('playing');
    player.src = last(piece).url;
    player.play().catch(stop);
  };
  return button;
}

/** Was statt eines Bildes auf einem leeren Platz steht. */
const gap = (tile) => el('span', 'reason', tile.reason);

function screenOf(spot) {
  const { section, tile } = spot;
  const box = el('span', 'screen');
  const source = sourceOf(spot);
  if (section.shape === 'sound') {
    if (source.tile.pieces[0]) box.append(playButton(source.tile.pieces[0], tile.title));
  } else {
    const medium = mediumOf({ ...source, page: tile.state === 'shared' ? spot.page : source.page });
    if (medium) box.append(medium);
  }
  if (tile.state !== 'own') box.append(gap(tile));
  return box;
}

function captionOf({ section, tile }) {
  const caption = el('span', 'caption');
  // ein gemeinsamer Klang hat kein Bild, auf dem der Grund stehen könnte
  const hint = [tile.hint, section.shape === 'sound' && tile.state === 'shared' ? tile.reason : ''].filter(Boolean).join(', ');
  const wishes = [...new Set([tile.code, ...tile.pieces.map((piece) => piece.code)])].flatMap((code) => (code ? openWishes(code) : [])).length;
  caption.append(el('strong', '', tile.title));
  if (wishes > 0) caption.append(el('em', '', wishes === 1 ? '1 Wunsch' : `${wishes} Wünsche`));
  caption.append(el('b', 'code', tile.code ?? ''), el('small', '', hint));
  return caption;
}

const cache = new Map();
const isFresh = (tile) => tile.pieces.some((piece) => Date.now() - last(piece).time < FRESH_MS);

/** Zu öffnen ist alles mit einem Bild, einem Klang oder Werten. */
const opens = (tile) => tile.state !== 'absent' && Boolean(tile.code || tile.detail);

function build(spot, open) {
  const { section, tile } = spot;
  const node = el('article', `tile ${section.shape} ${tile.state}${tile.state === 'missing' && tile.code ? ' pale' : ''}${isFresh(tile) ? ' fresh' : ''}`);
  if (tile.code) node.dataset.code = tile.code;
  const face = el(opens(tile) ? 'button' : 'div', 'face');
  const screen = screenOf(spot);
  if (section.shape === 'sound') node.append(screen, face);
  else face.append(screen);
  face.append(captionOf(spot));
  if (opens(tile)) face.onclick = () => open(spot);
  if (tile.pieces.length > 0) face.title = `Zuletzt neu: ${age(Math.max(...tile.pieces.map((piece) => last(piece).time)))}`;
  node.append(face);
  const video = node.querySelector('video');
  if (video) {
    node.onpointerenter = () => video.play().catch(() => {});
    node.onpointerleave = () => video.pause();
  }
  return node;
}

/** Kachel eines Platzes; sie bleibt stehen, solange sich an ihr nichts ändert. */
export function tileOf(spot, open, key = `${spot.page.id}/${spot.section.id}/${spot.tile.id}`) {
  const wishes = [spot.tile.code, ...spot.tile.pieces.map((piece) => piece.code)].map((code) => openWishes(code).length);
  const text = JSON.stringify([spot.tile, sourceOf(spot).tile, wishes, isFresh(spot.tile)]);
  const known = cache.get(key);
  if (known?.text === text) return known.node;
  const node = build(spot, open);
  cache.set(key, { text, node });
  return node;
}

/** Raster gleich großer Kacheln; auch ein unbekannter Abschnitt bekommt seine Größe aus seiner Art. */
export function gridOf(spots, open, prefix = '') {
  const grid = el('div', `tiles ${spots[0]?.section.shape ?? 'scene'}`);
  grid.append(...spots.map((spot) => tileOf(spot, open, `${prefix}${spot.page.id}/${spot.section.id}/${spot.tile.id}`)));
  return grid;
}
