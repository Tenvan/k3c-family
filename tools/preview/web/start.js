// Startseite: das Intro ganz oben (Wunsch von Ralf), darunter die offenen Änderungen, der Stand der Welten und das Neueste.
// Alle gemerkten Änderungen haben ihren eigenen Abschnitt (B-1415).

import { buildingPicture } from './buildings.js';
import { arrange, countOf, el, last, openChanges, pieces, spotOf, spots, state, stillOf } from './data.js';
import { bar, countWords } from './page.js';
import { hashOf } from './route.js';
import { sprite } from './sprite.js';
import { gridOf } from './tile.js';
import { isEditing, wishRow } from './wishrow.js';

/** Der ganze Startfilm mit Ton. */
const INTRO = 'S208';
const NEWEST = 8;
let film;

function intro() {
  const piece = pieces().find((p) => p.code === INTRO);
  if (!piece) return [];
  const { url } = last(piece);
  if (film?.dataset.url !== url) {
    film = el('video', 'intro');
    Object.assign(film, { controls: true, autoplay: true, muted: true, loop: true, playsInline: true, src: url });
    film.dataset.url = url;
    film.setAttribute('aria-label', 'Startfilm');
  }
  return [film];
}

/** Kleines Bild der Stelle. */
function thumb(picture, url) {
  if (picture) return sprite(picture, Math.min(132 / picture.box[2], 84 / picture.box[3]));
  if (!url) return el('span');
  const image = el('img');
  Object.assign(image, { alt: '', loading: 'lazy', src: url });
  return image;
}

const cards = new Map();

/** Karte mit Bild, Ort und bearbeitbarer Zeile; sie bleibt beim Nachladen stehen. */
function changeCard(place, wish, open, refresh) {
  const spot = spotOf(wish.code);
  const piece = spot?.tile.pieces.find((p) => p.code === wish.code);
  const title = piece ? `${spot.page.title}, ${spot.tile.title}: ${piece.title}` : (wish.title ?? 'gibt es nicht mehr');
  const key = `${place}/${wish.nr}`;
  const row = wishRow(wish, place, refresh);
  const card = cards.get(key) ?? { box: el('article', 'change-card'), spot: el('button', 'spot'), shown: '' };
  if (!cards.has(key)) card.box.append(card.spot, row);
  cards.set(key, card);
  const picture = piece ? undefined : buildingPicture(wish.code);
  const url = stillOf(piece);
  const shown = [title, picture?.url, url].join('|');
  if (card.shown !== shown) {
    card.shown = shown;
    const words = el('span');
    words.append(el('b', 'code', wish.code), el('small', '', title));
    card.spot.replaceChildren(thumb(picture, url), words);
  }
  card.spot.onclick = () => open(wish.code);
  return card.box;
}

const lists = new Map();

/** Liste einer Ansicht; `key` hält sie über das Nachladen hinweg. `place` ist auf einem Abschnitt gleich: Wechselt ein Wunsch die Liste, wandert seine Zeile mit. */
function changes(key, place, list, open, refresh) {
  const box = lists.get(key) ?? el('div', 'changes');
  lists.set(key, box);
  arrange(box, [...list].sort((a, b) => b.nr - a.nr).map((wish) => changeCard(place, wish, open, refresh)));
  return box;
}

/** Abschnitt „Gemerkte Änderungen“: alles, was Ralf sich notiert hat. `refresh` holt nach einer Änderung den neuen Stand. */
export function showChanges(open, refresh) {
  const done = state.wishes.filter((w) => w.status === 'erledigt');
  const waiting = openChanges();
  if (state.wishes.length === 0) return [el('p', 'empty', 'Noch nichts gemerkt. Öffne ein Bild, einen Ort oder ein Gebäude und schreib dazu, was anders werden soll.')];
  return [
    ...(waiting.length > 0 ? [el('h2', '', 'Offen'), changes('open', 'list', waiting, open, refresh)] : [el('p', 'empty', 'Alle Änderungen sind erledigt.')]),
    ...(done.length > 0 ? [el('h2', '', 'Erledigt'), changes('done', 'list', done, open, refresh)] : []),
  ];
}

/** Je Welt und Tiefe eine Zeile: wie weit ihre Plätze gefüllt sind. */
function progress() {
  const box = el('div', 'progress');
  box.append(...state.pages.filter((page) => ['world', 'depth'].includes(page.kind)).map((page) => {
    const count = countOf(page.sections.flatMap((section) => section.tiles));
    const row = el('a');
    row.href = hashOf({ page: page.id, section: page.sections[0].id });
    row.append(el('strong', '', page.title), bar(count), el('small', '', countWords(count)));
    return row;
  }));
  return box;
}

/** Zuletzt eingestellte Stücke als Kacheln; ein Klick öffnet sie an ihrem Platz. */
function newest(open) {
  const list = spots().filter(({ page, section }) => section.shape !== 'sound' && !(page.kind === 'bench' && ['skizzen', 'abgelegt'].includes(section.id)))
    .flatMap((spot) => spot.tile.pieces.map((piece) => ({ spot, piece }))).filter(({ piece }) => piece.code !== INTRO)
    .sort((a, b) => last(b.piece).time - last(a.piece).time).slice(0, NEWEST);
  return gridOf(list.map(({ spot, piece }) => ({
    page: spot.page, section: { ...spot.section, shape: 'scene' }, tile: { id: piece.code, code: piece.code, title: piece.title, hint: spot.page.title, state: 'own', pieces: [piece] },
  })), ({ tile }) => open(tile.code), 'neu/');
}

/** `open` öffnet ein Stück oder einen Ort. */
export function showStart(open, refresh) {
  // ein eben erledigter Wunsch bleibt stehen, solange Ralf an ihm schreibt
  const waiting = state.wishes.filter((w) => w.status !== 'erledigt' || isEditing(w.nr, 'start'));
  return [
    ...intro(), ...(waiting.length > 0 ? [el('h2', '', 'Gemerkte Änderungen'), changes('start', 'start', waiting, open, refresh)] : []),
    el('h2', '', 'Stand der Welten'), progress(), el('h2', '', 'Zuletzt dazugekommen'), newest(open),
  ];
}
