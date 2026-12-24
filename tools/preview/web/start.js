// Startseite: das Intro ganz oben (Wunsch von Ralf), darunter das Neueste und die offenen Wünsche.

import { el, last, pieces, state } from './data.js';
import { gallery } from './gallery.js';

/** Der ganze Startfilm mit Ton. */
const INTRO = 'S208';
const NEWEST = 12;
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

function wishList(open) {
  const waiting = state.wishes.filter((w) => w.status !== 'erledigt');
  if (waiting.length === 0) return [];
  const rows = waiting.map((wish) => {
    const row = el('button', 'waiting');
    row.append(el('b', 'code', wish.code), el('span', '', wish.text), el('i', '', wish.status));
    row.onclick = () => open(wish.code);
    return row;
  });
  const list = el('div', 'waiting-list');
  list.append(...rows);
  return [el('h2', '', 'Offene Wünsche'), list];
}

/** `open` öffnet ein Stück oder einen Ort. */
export function showStart(open) {
  const newest = pieces().filter((p) => p.code !== INTRO && !p.code.startsWith('E'))
    .sort((a, b) => last(b).time - last(a).time).slice(0, NEWEST);
  return [...intro(), ...wishList(open), el('h2', '', 'Zuletzt dazugekommen'), gallery('neu', newest, false, open)];
}
