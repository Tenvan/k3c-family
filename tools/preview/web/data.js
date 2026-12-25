// Gemeinsamer Stand der Seite: Liste vom Server, kleine Helfer für Elemente, Medien und Zeiten.

export const $ = (selector) => document.querySelector(selector);

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Letzte Antwort des Servers. */
export const state = { pages: [], wishes: [] };

export const pageById = (id) => state.pages.find((page) => page.id === id);

/** Ziel einer Adresse: Ein Reiter, der auf eine andere Seite umgezogen ist, führt dorthin; Unbekanntes zum Start. */
export function homeOf(target) {
  const page = pageById(target.page);
  if (!page) return { page: 'start', tab: '', rest: [] };
  const holds = (own) => own.groups.some((group) => group.title === target.tab);
  const moved = holds(page) ? undefined : state.pages.find(holds);
  return moved ? { ...target, page: moved.id } : target;
}

/** Alle Stücke mit ihrem Platz: Seite und Reiter. */
export const pieces = () => state.pages.flatMap((page) => page.groups.flatMap((group) =>
  group.pieces.map((piece) => ({ ...piece, page: page.id, group: group.title }))));
export const last = (piece) => piece.versions.at(-1);
export const openChanges = () => state.wishes.filter((w) => w.status !== 'erledigt');
export const openWishes = (code) => state.wishes.filter((w) => w.code === code && w.status !== 'erledigt');

/** 'video', 'audio' oder 'img' nach der Endung der Adresse. */
export function kind(url) {
  if (/\.mp4(\?|$)/i.test(url)) return 'video';
  return /\.mp3(\?|$)/i.test(url) ? 'audio' : 'img';
}

export function age(time) {
  const seconds = Math.max(0, Math.round((Date.now() - time) / 1000));
  if (seconds < 60) return `vor ${seconds} s`;
  if (seconds < 3600) return `vor ${Math.round(seconds / 60)} min`;
  const date = new Date(time);
  const clock = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return date.toDateString() === new Date().toDateString() ? clock : `${date.toLocaleDateString('de-DE')}, ${clock}`;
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
