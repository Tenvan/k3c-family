// Änderungswünsche in der Großansicht: Stelle anklicken, Satz schreiben, Antworten lesen.

import { $, el, sendWish, state } from './data.js';
import { fieldAt } from './grid.js';
import { film, isPicture, ratio, showPins, view } from './viewer.js';

const HINT = 'Klick die Stelle im Bild an oder schreib direkt los.';

export function clearMark() {
  view.mark = null;
  $('#spot').textContent = HINT;
  showPins();
}

export function markSpot(event) {
  if (!isPicture()) return;
  const box = $('#sheet').getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  view.mark = { x, y, field: fieldAt(x, y, ratio()), ...(film() ? { second: film().currentTime } : {}) };
  $('#spot').textContent = `Stelle gewählt: Feld ${view.mark.field}.`;
  showPins();
  $('#text').focus({ preventScroll: true });
}

function wishRow(wish, refresh) {
  const row = el('div', wish.status === 'erledigt' ? 'wish done' : 'wish');
  const head = el('div');
  const field = wish.field === undefined ? '' : `, Feld ${wish.field}`;
  head.append(el('b', '', `Wunsch ${wish.nr}`), el('span', '', `${wish.status}, Fassung ${wish.version}${field}`));
  if (wish.status === 'offen') {
    const back = el('button', '', 'Zurückziehen');
    back.onclick = () => sendWish({ withdraw: wish.nr }).then(refresh, (e) => ($('#spot').textContent = e.message));
    head.append(back);
  }
  row.append(head, el('span', '', wish.text));
  if (wish.answer) row.append(el('p', '', wish.answer));
  return row;
}

/** Wünsche zu einem Code, der neueste oben. */
export const wishRows = (code, refresh) =>
  state.wishes.filter((w) => w.code === code).sort((a, b) => b.nr - a.nr).map((wish) => wishRow(wish, refresh));

export function showWishes(refresh) {
  $('#wishes').replaceChildren(...wishRows(view.current?.code, refresh));
}

export async function saveWish(refresh) {
  const text = $('#text').value.trim();
  if (!text || !view.current) return $('#text').focus();
  $('#save').disabled = true;
  try {
    const { nr } = await sendWish({ ...view.current, ...view.mark, text });
    $('#text').value = '';
    clearMark();
    $('#spot').textContent = `Wunsch ${nr} ist gemerkt.`;
    $('#viewer').focus({ preventScroll: true });
    await refresh();
  } catch (e) {
    $('#spot').textContent = `Nicht gemerkt: ${e.message}`;
  } finally {
    $('#save').disabled = false;
  }
}
