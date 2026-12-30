// Änderungswünsche in der Großansicht: Stelle anklicken, Satz schreiben, Antworten lesen.

import { $, arrange, sendWish } from './data.js';
import { fieldAt } from './grid.js';
import { film, isPicture, look, ratio, showPins } from './medium.js';
import { wishPrefix } from './viewer.js';
import { wishRows } from './wishrow.js';

const HINT = 'Klick die Stelle im Bild an oder schreib direkt los.';
const SILENT = 'Dieses Bild hat noch keinen Code. Wähl unten ein anderes oder schreib es im Gespräch.';

export function clearMark() {
  look.mark = null;
  $('#spot').textContent = look.shown && !look.shown.code ? SILENT : HINT;
  showPins();
}

export function markSpot(event) {
  if (!isPicture() || !look.shown?.code) return;
  const box = $('#sheet').getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  look.mark = { x, y, field: fieldAt(x, y, ratio()), ...(film() ? { second: film().currentTime } : {}) };
  $('#spot').textContent = `Stelle gewählt: Feld ${look.mark.field}.`;
  showPins();
  $('#text').focus({ preventScroll: true });
}

export function showWishes(refresh) {
  arrange($('#wishes'), wishRows(look.shown?.code, 'viewer', refresh));
}

export async function saveWish(refresh) {
  const text = $('#text').value.trim();
  if (!text || !look.shown?.code) return $('#text').focus();
  $('#save').disabled = true;
  try {
    const { nr } = await sendWish({ ...look.shown, ...look.mark, text: `${wishPrefix()}${text}` });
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
