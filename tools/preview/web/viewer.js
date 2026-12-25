// Großansicht: ein Stück mit seinen Fassungen, Raster, Zeitlupe und den Nadeln offener Wünsche.

import { $, age, el, kind, last, openWishes, pieces } from './data.js';
import { drawGrid } from './grid.js';
import { scrollToCard } from './gallery.js';
import { hashOf, route } from './route.js';

const SLOW = 0.25;
/** Kleine Bilder werden beim Vergrößern nicht weichgezeichnet. */
const COARSE_BELOW = 400;

/** `current` ist {code, version} oder null, `mark` die gewählte Bildstelle. */
export const view = { current: null, mark: null, grid: false, slow: false, sound: false, onChange: () => {} };

export const currentPiece = () => pieces().find((p) => p.code === view.current?.code);
const medium = () => $('#sheet').firstElementChild;
export const film = () => (medium()?.tagName === 'VIDEO' ? medium() : null);
export const isPicture = () => Boolean(medium()) && medium().tagName !== 'AUDIO';

export function ratio() {
  const node = medium();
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
  if (view.grid && isPicture()) $('#sheet').append(drawGrid($('#sheet').clientWidth, $('#sheet').clientHeight, ratio()));
}

export function showPins() {
  for (const pin of document.querySelectorAll('.pin')) pin.remove();
  if (!view.current || !isPicture()) return;
  const put = ({ x, y }, className, text) => {
    const pin = el('span', className, text);
    Object.assign(pin.style, { left: `${x * 100}%`, top: `${y * 100}%` });
    $('#sheet').append(pin);
  };
  for (const wish of openWishes(view.current.code)) {
    if (wish.x !== undefined && wish.version === view.current.version) put(wish, 'pin', wish.nr);
  }
  if (view.mark) put(view.mark, 'pin new');
}

function load(url) {
  const sheet = $('#sheet');
  if (sheet.dataset.url === url) return;
  sheet.dataset.url = url;
  const type = kind(url);
  const node = el(type);
  if (type === 'video') Object.assign(node, { muted: !view.sound, loop: true, playsInline: true, autoplay: true, preload: 'auto' });
  if (type === 'audio') Object.assign(node, { controls: true, autoplay: true });
  node.addEventListener(type === 'video' ? 'loadedmetadata' : 'load', () => medium() === node && fit(), { once: true });
  node.src = url;
  if (type === 'video') node.playbackRate = node.defaultPlaybackRate = view.slow ? SLOW : 1;
  $('#pause').textContent = 'Pause';
  sheet.removeAttribute('style');
  sheet.classList.toggle('sound', type === 'audio');
  sheet.replaceChildren(node);
  $('#stage').scrollTop = 0;
}

function describe(piece, version) {
  const count = piece.versions.length > 1 ? ` von ${last(piece).nr}` : '';
  return [`Fassung ${version.nr}${count}`, age(version.time), version.note].filter(Boolean).join(', ');
}

/** Knöpfe nach der Lage der Fassung; „Neuere“ leuchtet, sobald eine neue eingetroffen ist. */
export function showButtons() {
  const piece = currentPiece();
  if (!piece) return;
  const i = piece.versions.findIndex((v) => v.nr === view.current.version);
  $('#older').disabled = i <= 0;
  $('#newer').disabled = i >= piece.versions.length - 1;
  $('#newer').classList.toggle('on', i < piece.versions.length - 1);
}

function render() {
  const piece = currentPiece();
  if (!piece) return close();
  const version = piece.versions.find((v) => v.nr === view.current.version) ?? last(piece);
  view.current.version = version.nr;
  const type = kind(version.url);
  $('#bar .code').textContent = piece.code;
  $('#title').textContent = `${piece.group}: ${piece.title}`;
  $('#place').textContent = describe(piece, version);
  $('#slow').hidden = $('#pause').hidden = $('#sound').hidden = type !== 'video';
  $('#grid-toggle').hidden = type === 'audio';
  load(version.url);
  showButtons();
  showPins();
  history.replaceState(null, '', `#${piece.code}`);
  view.onChange();
}

/** Knopf, von dem aus die Großansicht aufging; dorthin kehrt die Tastatur beim Schließen zurück. */
let opener = null;

/** Nach einem Neuzeichnen steht der Knopf vielleicht nicht mehr da: dann zählt der erste zum selben Stück. */
function giveBackFocus(code) {
  const target = opener?.isConnected ? opener : $(`main [data-code="${code}"]`);
  const button = target?.matches('button, a, input') ? target : target?.querySelector('button');
  if (opener) button?.focus({ preventScroll: true });
  opener = null;
}

export function open(code) {
  const piece = pieces().find((p) => p.code === code);
  if (!piece) return false;
  if (!view.current) opener = document.activeElement === document.body ? null : document.activeElement;
  Object.assign(view, { current: { code, version: last(piece).nr }, mark: null });
  document.body.classList.add('open');
  render();
  $('#viewer').focus({ preventScroll: true });
  return true;
}

export function close() {
  const code = view.current?.code;
  Object.assign(view, { current: null, mark: null });
  document.body.classList.remove('open');
  delete $('#sheet').dataset.url;
  $('#sheet').replaceChildren();
  history.replaceState(null, '', hashOf(route));
  view.onClose();
  giveBackFocus(code);
  if (code) scrollToCard(code);
}

/** Blättert im selben Reiter. */
export function step(offset) {
  const here = currentPiece();
  const list = pieces().filter((p) => p.page === here?.page && p.group === here.group);
  const i = list.findIndex((p) => p.code === view.current.code);
  if (i < 0) return;
  const piece = list[(i + offset + list.length) % list.length];
  Object.assign(view, { current: { code: piece.code, version: last(piece).nr }, mark: null });
  render();
}

export function stepVersion(offset) {
  const { versions } = currentPiece();
  const next = versions[versions.findIndex((v) => v.nr === view.current.version) + offset];
  if (!next) return;
  Object.assign(view, { current: { ...view.current, version: next.nr }, mark: null });
  render();
}

export function togglePause() {
  const video = film();
  if (!video) return;
  if (video.paused) video.play();
  else video.pause();
  $('#pause').textContent = video.paused ? 'Weiter' : 'Pause';
}

export function toggleSound() {
  view.sound = !view.sound;
  $('#sound').classList.toggle('on', view.sound);
  const video = film();
  if (video) video.muted = !view.sound;
}

export function toggleSlow() {
  view.slow = !view.slow;
  $('#slow').classList.toggle('on', view.slow);
  const video = film();
  if (video) video.playbackRate = video.defaultPlaybackRate = view.slow ? SLOW : 1;
}

export function toggleGrid() {
  view.grid = !view.grid;
  $('#grid-toggle').classList.toggle('on', view.grid);
  showGrid();
}
