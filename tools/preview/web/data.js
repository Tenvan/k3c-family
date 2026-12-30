// Gemeinsamer Stand der Seite: Liste vom Server, kleine Helfer für Elemente, Medien und Zeiten.

export const $ = (selector) => document.querySelector(selector);

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Letzte Antwort des Servers. */
export const state = { menu: [], pages: [], wishes: [], moved: {} };

export const pageById = (id) => state.pages.find((page) => page.id === id);
export const sectionById = (page, id) => page?.sections.find((section) => section.id === id);

/** Alle Plätze: Seite, Abschnitt und Kachel. */
export const spots = () => state.pages.flatMap((page) => page.sections.flatMap((section) => section.tiles.map((tile) => ({ page, section, tile }))));

/** Platz zu einer Adresse wie `koenigswald/gebaeude/castle`. */
export function spotAt(address) {
  const [pageId, sectionId, slot] = address.split('/');
  const page = pageById(pageId);
  const section = sectionById(page, sectionId);
  const tile = section?.tiles.find((t) => t.id === slot);
  return tile && { page, section, tile };
}

/** Platz, auf dem ein Stück steht oder dessen Kachel den Code trägt; wer nur ein gemeinsames Bild zeigt, zählt nicht. */
export const spotOf = (code) => spots().find(({ tile }) => !tile.from && (tile.code === code || tile.place === code || tile.pieces.some((piece) => piece.code === code)));

/** Zeigt ein Platz nur ein gemeinsames Bild, dessen eigener Platz. */
export const sourceOf = (spot) => (spot.tile.from ? spotAt(spot.tile.from) ?? spot : spot);

export const pieces = () => spots().flatMap(({ tile }) => tile.pieces);
export const last = (piece) => piece.versions.at(-1);
export const openChanges = () => state.wishes.filter((w) => w.status !== 'erledigt');
export const openWishes = (code) => state.wishes.filter((w) => w.code === code && w.status !== 'erledigt');

/** Wie viele Plätze einer Reihe von Kacheln belegt sind; was es dort nicht gibt, zählt nicht. */
export function countOf(tiles) {
  const of = (wanted) => tiles.filter((tile) => tile.state === wanted).length;
  return { own: of('own'), shared: of('shared'), missing: of('missing'), all: tiles.length - of('absent') };
}

/** 'video', 'audio' oder 'img' nach der Endung der Adresse. */
export function kind(url) {
  if (/\.mp4(\?|$)/i.test(url)) return 'video';
  return /\.mp3(\?|$)/i.test(url) ? 'audio' : 'img';
}

/** Adresse des Standbilds; Filme und Klänge ohne Standbild haben keins. */
export function stillOf(piece) {
  const version = piece && last(piece);
  return version && [version.small, version.url].find((address) => address && kind(address) === 'img');
}

export function age(time) {
  const seconds = Math.max(0, Math.round((Date.now() - time) / 1000));
  if (seconds < 60) return `vor ${seconds} s`;
  if (seconds < 3600) return `vor ${Math.round(seconds / 60)} min`;
  const date = new Date(time);
  const clock = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return date.toDateString() === new Date().toDateString() ? clock : `${date.toLocaleDateString('de-DE')}, ${clock}`;
}

/** Tauscht Kinder nur aus, wenn sich die Reihe wirklich geändert hat; ein Feld, in dem jemand schreibt, behält die Tastatur. */
export function arrange(parent, wanted) {
  const same = parent.children.length === wanted.length && wanted.every((node, i) => parent.children[i] === node);
  if (same) return;
  const active = document.activeElement;
  parent.replaceChildren(...wanted);
  if (active !== document.activeElement && parent.contains(active)) active.focus({ preventScroll: true });
}

let text = '';

/** Holt die Liste; true, wenn sich etwas geändert hat. Wirft, wenn der Server nicht antwortet. */
export async function load() {
  const reply = await get('/list');
  const now = JSON.stringify(reply);
  if (now === text) return false;
  text = now;
  Object.assign(state, reply);
  return true;
}

/** Antwort des Servers als Objekt; eine Absage kommt als Fehler mit ihrem Satz. */
export async function get(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(await reply.text());
  return reply.json();
}

export async function sendWish(wish) {
  const reply = await fetch('/wish', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(wish),
  });
  if (!reply.ok) throw new Error(await reply.text());
  return reply.json();
}
