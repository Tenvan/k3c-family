// Großansicht eines Platzes: links groß ein Bild, Film oder Klang, unten alles, was zu dem Platz gehört (weitere Bilder,
// Bewegungen, Ausbaustufen), rechts Werte und Wünsche.

import { $, age, el, kind, last, sourceOf, spotAt, spots, stillOf } from './data.js';
import { valuesOf } from './details.js';
import { table } from './drawer.js';
import { clear, look, show, showPins } from './medium.js';
import { hashOf, route } from './route.js';
import { figure } from './sprite.js';

/** `spot` ist der gezeigte Platz, `key` das gewählte Bild darin, `version` seine Fassung. */
export const view = { spot: null, key: '', version: 0, onChange: () => {}, onClose: () => {} };
/** Werte und Ausbaustufen des gezeigten Platzes, sobald sie da sind. */
let detail = {};

/** Alles zu einem Platz: Stücke, danach die Ausbaustufen oder das gemalte Ding. */
function mediaOf({ page, tile }) {
  const own = tile.pieces.map((piece) => ({ key: piece.code, code: piece.code, title: piece.title.replace(`${page.title}: `, ''), piece }));
  const steps = (detail.steps ?? []).map((step) => ({ key: step.code, code: step.code, title: step.title, art: step.picture && [[step.picture]], backdrop: page.backdrop, facts: step.facts }));
  if (steps.length > 0) return [...own, ...steps];
  if (!tile.art && own.length > 0) return own;
  return [...own, { key: 'gemalt', code: own.length > 0 ? undefined : tile.code, title: 'Im Spiel', art: tile.art, backdrop: page.backdrop }];
}

const current = () => {
  const media = mediaOf(view.spot);
  return media.find((medium) => medium.key === view.key) ?? media[0];
};

/** Name des Ortes vor einem Wunsch zu einem Gebäude: Sein Code gilt in jeder Welt. */
export const wishPrefix = () => (look.shown?.code?.startsWith('G') && view.spot.page.key !== 'standard' ? `${view.spot.page.title}: ` : '');

function describe({ piece }, version) {
  if (!piece) return '';
  const count = piece.versions.length > 1 ? ` von ${last(piece).nr}` : '';
  return [`Fassung ${version.nr}${count}`, age(version.time), version.note].filter(Boolean).join(', ');
}

/** Knöpfe nach der Lage der Fassung; „Neuere“ leuchtet, sobald eine neue eingetroffen ist. */
function showButtons({ piece }) {
  $('#older').hidden = $('#newer').hidden = !piece || piece.versions.length < 2;
  if (!piece) return;
  const i = piece.versions.findIndex((v) => v.nr === view.version);
  $('#older').disabled = i <= 0;
  $('#newer').disabled = i >= piece.versions.length - 1;
  $('#newer').classList.toggle('on', i < piece.versions.length - 1);
}

function thumbOf(medium) {
  const button = el('button', 'thumb');
  const still = stillOf(medium.piece);
  const url = medium.piece && (last(medium.piece).small ?? last(medium.piece).url);
  const screen = el('span', 'screen');
  if (medium.art) screen.append(figure(medium.art, medium.backdrop, 4 / 3, 20));
  else if (still) screen.append(Object.assign(el('img'), { alt: '', src: still }));
  else if (url && kind(url) === 'video') screen.append(Object.assign(el('video'), { muted: true, preload: 'metadata', src: `${url}#t=0.6` }));
  else screen.append(el('span', 'reason', medium.piece ? '♪' : 'fehlt noch'));
  button.append(screen, el('span', '', medium.title));
  button.title = [medium.code, medium.title].filter(Boolean).join(' ');
  button.onclick = () => pick(medium.key);
  return button;
}

let strip = '';

/** Leiste nur, wenn es mehr als ein Bild gibt; neu gezeichnet nur bei Änderung. */
function showStrip(media, chosen) {
  const text = JSON.stringify(media);
  if (text !== strip) $('#strip').replaceChildren(...media.map(thumbOf));
  strip = text;
  $('#strip').hidden = media.length < 2;
  [...$('#strip').children].forEach((thumb, i) => {
    if (media[i] === chosen) thumb.setAttribute('aria-current', 'true');
    else thumb.removeAttribute('aria-current');
    if (media[i] === chosen) thumb.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  });
}

function showSide(medium) {
  const { page, section, tile } = view.spot;
  $('#where').textContent = `${page.title}, ${section.title}`;
  $('#slot-title').textContent = tile.title;
  $('#effect').textContent = detail.lead ?? tile.hint ?? '';
  const parts = [...(medium.facts?.length > 0 ? [{ title: medium.title, facts: medium.facts }] : []), ...(detail.parts ?? [])].filter((part) => part.facts.length > 0);
  $('#values').replaceChildren(...parts.flatMap((part) => [el('h3', '', part.title), table(part.facts)]));
  const silent = !medium.code;
  for (const id of ['#text', '#save']) $(id).disabled = silent;
}

const addressOf = ({ page, section, tile }) => hashOf({ page: page.id, section: section.id, rest: [tile.id] });

function render() {
  const { page, section, tile } = view.spot;
  const media = mediaOf(view.spot);
  const medium = current();
  const version = medium.piece && (medium.piece.versions.find((v) => v.nr === view.version) ?? last(medium.piece));
  Object.assign(view, { key: medium.key, version: version?.nr ?? 1 });
  look.shown = { code: medium.code, version: view.version };
  $('#bar .code').textContent = medium.code ?? '';
  $('#medium-title').textContent = medium.title;
  $('#place').textContent = describe(medium, version);
  show(version?.url ?? `${page.id}/${section.id}/${tile.id}/${medium.key}`, version ? { url: version.url } : medium);
  showButtons(medium);
  showStrip(media, medium);
  showSide(medium);
  showPins();
  history.replaceState(null, '', medium.code ? `#${medium.code}` : addressOf(view.spot));
  view.onChange();
}

/** Knopf, von dem aus die Großansicht aufging; dorthin kehrt die Tastatur beim Schließen zurück. */
let opener = null;

/** Nach einem Neuzeichnen steht der Knopf vielleicht nicht mehr da: dann zählt die Kachel desselben Platzes. */
function giveBackFocus(code) {
  const target = opener?.isConnected ? opener : $(`main [data-code="${code}"]`);
  const button = target?.matches('button, a, input') ? target : target?.querySelector('button');
  if (opener) button?.focus({ preventScroll: true });
  opener = null;
  target?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
}

/** Lädt Werte und Stufen nach; inzwischen kann ein anderer Platz offen sein. */
async function fetchDetail(spot, wanted) {
  const found = await valuesOf(spot).catch(() => ({}));
  if (view.spot !== spot) return;
  detail = found;
  if (wanted && mediaOf(spot).some((medium) => medium.key === wanted)) view.key = wanted;
  render();
}

/** Öffnet einen Platz, auf Wunsch gleich bei einem Stück oder einer Ausbaustufe; ein gemeinsames Bild zeigt seinen eigenen Platz. */
export async function open(place, key = '') {
  const spot = sourceOf(place);
  if (!view.spot) opener = document.activeElement === document.body ? null : document.activeElement;
  detail = {};
  Object.assign(view, { spot, key, version: 0 });
  look.mark = null;
  document.body.classList.add('open');
  render();
  $('#viewer').focus({ preventScroll: true });
  if (spot.tile.detail) await fetchDetail(spot, key);
}

export function close() {
  const code = view.spot?.tile.code;
  Object.assign(view, { spot: null, key: '', version: 0 });
  document.body.classList.remove('open');
  clear();
  if (route.rest[0] && spotAt(`${route.page}/${route.section}/${route.rest[0]}`)) route.rest = [];
  history.replaceState(null, '', hashOf(route));
  view.onClose();
  giveBackFocus(code);
}

/** Der Server hat Neues: derselbe Platz mit frischem Inhalt. */
export function renew() {
  const { page, section, tile } = view.spot;
  const fresh = spots().find((spot) => spot.page.id === page.id && spot.section.id === section.id && spot.tile.id === tile.id);
  if (!fresh) return close();
  view.spot = fresh;
  showButtons(current());
  showStrip(mediaOf(fresh), current());
  showPins();
}

function pick(key) {
  Object.assign(view, { key, version: 0 });
  look.mark = null;
  render();
}

const opens = (tile) => tile.state !== 'shared' && tile.state !== 'absent' && Boolean(tile.code);

/** Blättert durch die Bilder des Platzes und danach zum nächsten Platz des Abschnitts. */
export function step(offset) {
  const media = mediaOf(view.spot);
  const next = media[media.findIndex((medium) => medium.key === view.key) + offset];
  if (next) return pick(next.key);
  const { page, section, tile } = view.spot;
  const tiles = section.tiles.filter(opens);
  const i = tiles.findIndex((own) => own.id === tile.id);
  return void open({ page, section, tile: tiles[(i + offset + tiles.length) % tiles.length] ?? tile });
}

export function stepVersion(offset) {
  const { piece } = current();
  const next = piece?.versions[piece.versions.findIndex((v) => v.nr === view.version) + offset];
  if (!next) return;
  view.version = next.nr;
  look.mark = null;
  render();
}

