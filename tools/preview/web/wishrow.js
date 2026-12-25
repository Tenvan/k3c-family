// Ein gemerkter Wunsch als Zeile: lesen, ändern, zurückziehen. Dieselbe Zeile steht auf der Startseite, in der Großansicht
// und bei Orten und Gebäuden (B-1415).

import { el, sendWish, state } from './data.js';

/** Zeilen je Ansicht und Wunsch. Sie bleiben beim Nachladen stehen, damit niemand beim Schreiben unterbrochen wird. */
const rows = new Map();

/** Die Zeile steht auch in einem Formular: Ohne `type` schickte jeder Klick dessen angefangenen Text mit ab. */
function button(className, text, onclick) {
  const node = el('button', className, text);
  Object.assign(node, { type: 'button', onclick });
  return node;
}

/** true, solange jemand in dieser Ansicht an dem Wunsch schreibt. */
export const isEditing = (nr, place) => Boolean(rows.get(`${place}/${nr}`)?.editing);

async function send(entry, change) {
  try {
    await sendWish(change);
    entry.editing = false;
    entry.text = '';
    await entry.refresh();
    // der regelmäßige Abruf kann den neuen Stand schon geholt haben, dann zeichnet hier niemand mehr
    if (!entry.text) fill(entry);
    entry.row.querySelector('button.change')?.focus({ preventScroll: true });
  } catch (e) {
    entry.note.textContent = `Nicht geändert: ${e.message.replace('🚫 ', '')}`;
  }
}

function editor(entry) {
  const text = el('textarea');
  Object.assign(text, { maxLength: 2000, value: entry.wish.text });
  text.setAttribute('aria-label', `Wunsch ${entry.wish.nr} ändern`);
  const save = () => (text.value.trim() ? send(entry, { edit: entry.wish.nr, text: text.value.trim() }) : text.focus());
  const cancel = () => {
    entry.editing = false;
    fill(entry);
    entry.row.querySelector('button.change')?.focus();
  };
  text.onkeydown = (event) => {
    event.stopPropagation(); // Großansicht und Seite haben eigene Tasten
    if (event.key === 'Escape') cancel();
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    void save();
  };
  const buttons = el('div', 'buttons');
  buttons.append(button('on', 'Änderung speichern', save), button('', 'Abbrechen', cancel));
  return { text, parts: [text, buttons] };
}

function reader(entry) {
  const { wish } = entry;
  const parts = [el('p', 'words', wish.text), ...(wish.answer ? [el('p', 'answer', `Antwort: ${wish.answer}`)] : [])];
  if (wish.status !== 'offen') return parts;
  const change = () => {
    entry.editing = true;
    fill(entry);
  };
  const buttons = el('div', 'buttons');
  buttons.append(button('change', 'Ändern', change), button('', 'Zurückziehen', () => send(entry, { withdraw: wish.nr })));
  return [...parts, buttons];
}

/** Baut die Zeile neu auf. */
function fill(entry) {
  const { wish, row, note } = entry;
  row.className = wish.status === 'erledigt' ? 'wish done' : 'wish';
  note.textContent = '';
  const field = wish.field === undefined ? '' : `, Feld ${wish.field}`;
  const head = el('div', 'wish-head');
  head.append(el('b', '', `Wunsch ${wish.nr}`), el('span', '', `${wish.status}${/^[WG]/.test(wish.code) ? '' : `, Fassung ${wish.version}`}${field}`));
  const edit = entry.editing ? editor(entry) : undefined;
  row.replaceChildren(head, ...(edit?.parts ?? reader(entry)), note);
  edit?.text.focus({ preventScroll: true });
}

/** Zeile eines Wunsches; `place` ist die Ansicht, `refresh` holt nach einer Änderung den neuen Stand. */
export function wishRow(wish, place, refresh) {
  const key = `${place}/${wish.nr}`;
  const entry = rows.get(key) ?? { row: el('div'), note: el('p', 'note'), editing: false, text: '' };
  entry.note.setAttribute('role', 'status');
  rows.set(key, entry);
  Object.assign(entry, { wish, refresh });
  const text = JSON.stringify(wish);
  if (text !== entry.text && !entry.editing) {
    entry.text = text;
    fill(entry);
  }
  return entry.row;
}

/** Wünsche zu einem Code, der neueste oben. */
export const wishRows = (code, place, refresh) =>
  state.wishes.filter((w) => w.code === code).sort((a, b) => b.nr - a.nr).map((wish) => wishRow(wish, place, refresh));
