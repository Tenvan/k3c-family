// Änderungswünsche in der Großansicht: Stelle anklicken, Satz schreiben, Antworten lesen.

import { $, sendWish } from './data.js';
import { arrange } from './gallery.js';
import { fieldAt } from './grid.js';
import { wishRows } from './wishrow.js';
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

export function showWishes(refresh) {
  arrange($('#wishes'), wishRows(view.current?.code, 'viewer', refresh));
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
