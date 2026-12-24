// Gemeinsamer Stand der Seite: Liste vom Server, kleine Helfer für Elemente, Medien und Zeiten.

export const $ = (selector) => document.querySelector(selector);

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Letzte Antwort des Servers. */
export const state = { parts: [], wishes: [] };

export const pieces = () => state.parts.flatMap((part) => part.pieces.map((piece) => ({ ...piece, part: part.title })));
export const last = (piece) => piece.versions.at(-1);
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

/** Der ganze Startfilm; er steht als eigener Teil ganz oben (Wunsch von Ralf). */
const INTRO = 'S208';

/** Zieht das Intro aus seinem Teil nach vorn; ohne Intro bleibt die Liste, wie sie ist. */
export function introFirst(parts) {
  const intro = parts.flatMap((part) => part.pieces).find((piece) => piece.code === INTRO);
  if (!intro) return parts;
  const rest = parts.map((part) => ({ ...part, pieces: part.pieces.filter((piece) => piece !== intro) }));
  const top = { id: 'intro', title: 'Intro', wide: true, pieces: [{ ...intro, group: undefined }] };
  return [top, ...rest.filter((part) => part.pieces.length > 0)];
}

/** Holt die Liste; wirft, wenn der Server nicht antwortet. */
export async function load() {
  const reply = await fetch('/list');
  if (!reply.ok) throw new Error(`Status ${reply.status}`);
  const list = await reply.json();
  Object.assign(state, list, { parts: introFirst(list.parts) });
}

export async function sendWish(wish) {
  const reply = await fetch('/wish', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(wish),
  });
  if (!reply.ok) throw new Error(await reply.text());
  return reply.json();
}
