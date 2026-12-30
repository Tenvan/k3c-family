// Das große Bild der Großansicht: Bild, Film, Klang oder gemaltes Ding, dazu Raster, Zeitlupe und Nadeln offener Wünsche.

import { $, el, kind, openWishes } from './data.js';
import { drawGrid } from './grid.js';
import { figure } from './sprite.js';

const SLOW = 0.25;
/** Kleine Bilder werden beim Vergrößern nicht weichgezeichnet. */
const COARSE_BELOW = 400;
/** Fläche für gemalte Dinge */
const PAINTED = 16 / 10;
const MOST = 14;

/** `shown` ist {code, version}; ohne Code lässt sich nichts anmerken. */
export const look = { shown: null, mark: null, grid: false, slow: false, sound: false };

const medium = () => $('#sheet').firstElementChild;
export const film = () => (medium()?.tagName === 'VIDEO' ? medium() : null);
export const isPicture = () => Boolean(medium()) && !['AUDIO', 'P'].includes(medium().tagName);

export function ratio() {
  const node = medium();
  if (node?.classList.contains('figure')) return PAINTED;
  const width = node?.naturalWidth || node?.videoWidth;
  return width ? width / (node.naturalHeight || node.videoHeight) : 16 / 9;
}

/** Quer eingepasst; Hochformate laufen in voller Breite und lassen sich rollen. */
export function fit() {
  if (!isPicture()) return;
  const { clientWidth, clientHeight } = $('#stage');
  const width = ratio() < 1 ? Math.min(clientWidth - 16, 1920) : Math.min(clientWidth, clientHeight * ratio());
  Object.assign($('#sheet').style, { width: `${width}px`, height: `${width / ratio()}px` });
  $('#sheet').classList.toggle('coarse', (medium().naturalWidth || Infinity) < COARSE_BELOW);
  showGrid();
  showPins();
}

function showGrid() {
  $('#grid')?.remove();
  if (look.grid && isPicture()) $('#sheet').append(drawGrid($('#sheet').clientWidth, $('#sheet').clientHeight, ratio()));
}

export function showPins() {
  for (const pin of document.querySelectorAll('.pin')) pin.remove();
  if (!look.shown?.code || !isPicture()) return;
  const put = ({ x, y }, className, text) => {
    const pin = el('span', className, text);
    Object.assign(pin.style, { left: `${x * 100}%`, top: `${y * 100}%` });
    $('#sheet').append(pin);
  };
  for (const wish of openWishes(look.shown.code)) {
    if (wish.x !== undefined && wish.version === look.shown.version) put(wish, 'pin', wish.nr);
  }
  if (look.mark) put(look.mark, 'pin new');
}

function nodeOf(url) {
  const type = kind(url);
  const node = el(type);
  if (type === 'video') Object.assign(node, { muted: !look.sound, loop: true, playsInline: true, autoplay: true, preload: 'auto' });
  if (type === 'audio') Object.assign(node, { controls: true, autoplay: true });
  node.addEventListener(type === 'video' ? 'loadedmetadata' : 'load', () => medium() === node && fit(), { once: true });
  node.src = url;
  if (type === 'video') node.playbackRate = node.defaultPlaybackRate = look.slow ? SLOW : 1;
  return node;
}

/** Zeigt eine Adresse oder ein gemaltes Ding `{art, backdrop}`; `key` erkennt, ob es schon da ist. */
export function show(key, source) {
  const sheet = $('#sheet');
  if (sheet.dataset.key === key) return;
  sheet.dataset.key = key;
  $('#pause').textContent = 'Pause';
  sheet.removeAttribute('style');
  sheet.classList.toggle('sound', kind(source.url ?? '') === 'audio');
  const node = source.url ? nodeOf(source.url) : source.art ? figure(source.art, source.backdrop, PAINTED, MOST) : el('p', 'empty', 'Dieses Bild fehlt noch.');
  sheet.replaceChildren(node);
  $('#stage').scrollTop = 0;
  if (!source.url) fit();
  $('#slow').hidden = $('#pause').hidden = $('#sound').hidden = !film();
  $('#grid-toggle').hidden = !isPicture();
}

export function clear() {
  Object.assign(look, { shown: null, mark: null });
  delete $('#sheet').dataset.key;
  $('#sheet').replaceChildren();
}

export function togglePause() {
  const video = film();
  if (!video) return;
  if (video.paused) video.play();
  else video.pause();
  $('#pause').textContent = video.paused ? 'Weiter' : 'Pause';
}

export function toggleSound() {
  look.sound = !look.sound;
  $('#sound').classList.toggle('on', look.sound);
  const video = film();
  if (video) video.muted = !look.sound;
}

export function toggleSlow() {
  look.slow = !look.slow;
  $('#slow').classList.toggle('on', look.slow);
  const video = film();
  if (video) video.playbackRate = video.defaultPlaybackRate = look.slow ? SLOW : 1;
}

export function toggleGrid() {
  look.grid = !look.grid;
  $('#grid-toggle').classList.toggle('on', look.grid);
  showGrid();
}
