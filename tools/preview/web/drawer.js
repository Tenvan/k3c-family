// Einzelheiten zu einem Ort oder Gebäude: Code, alle Werte, Fundstelle und ein Feld für Wünsche. Werte sind nur zu sehen.

import { $, el, sendWish } from './data.js';
import { arrange } from './gallery.js';
import { wishRows } from './wishrow.js';

/** `code` des gezeigten Ortes oder ''. */
export const drawer = { code: '', refresh: () => {}, onClose: () => {}, showWishes: () => {} };

/** Werte als Tabelle; ohne Werte nichts. */
export function table(facts) {
  const list = el('dl', 'facts');
  for (const { label, value, usual } of facts) {
    const entry = el('dd', '', value);
    if (usual) entry.append(el('small', '', `sonst ${usual}`));
    list.append(el('dt', '', label), entry);
  }
  return list;
}

function wishForm(code) {
  const box = el('form', 'wish-form');
  const text = el('textarea');
  Object.assign(text, { maxLength: 2000, placeholder: 'Zum Beispiel: hier mehr Eisen' });
  text.setAttribute('aria-label', `Wunsch zu ${code}`);
  const note = el('p');
  const rows = el('div', 'wish-rows');
  const show = () => arrange(rows, wishRows(code, 'drawer', async () => { await drawer.refresh(); show(); }));
  box.append(el('h3', '', 'Was soll anders werden?'), text, el('button', '', 'Wunsch merken'), note, rows);
  box.onsubmit = async (event) => {
    event.preventDefault();
    if (!text.value.trim()) return text.focus();
    try {
      const { nr } = await sendWish({ code, text: text.value.trim() });
      text.value = '';
      note.textContent = `Wunsch ${nr} ist gemerkt.`;
      await drawer.refresh();
      show();
    } catch (e) {
      note.textContent = `Nicht gemerkt: ${e.message}`;
    }
  };
  show();
  drawer.showWishes = show;
  return box;
}

/** Zeigt einen Ort: `{code, title, lead, file, parts: [{title, facts}]}`; `picture` ist ein fertiges Element. */
export function showDrawer({ code, title, lead, file, parts = [], picture }) {
  drawer.code = code;
  const close = el('button', 'close', 'Schließen');
  close.onclick = closeDrawer;
  const head = el('div', 'head');
  head.append(el('b', 'code', code.replace('-', '−')), close);
  const body = parts.filter((part) => part.facts.length > 0).flatMap((part) => [el('h3', '', part.title), table(part.facts)]);
  $('#drawer').replaceChildren(
    head, el('h2', '', title), ...(lead ? [el('p', 'lead', lead)] : []), ...(picture ? [picture] : []), ...body, wishForm(code), el('p', 'file', `Steht in ${file}`),
  );
  $('#drawer').hidden = false;
  $('#drawer').scrollTop = 0;
  document.body.classList.add('with-drawer');
}

export function closeDrawer() {
  if (!drawer.code) return;
  drawer.code = '';
  drawer.showWishes = () => {};
  $('#drawer').hidden = true;
  document.body.classList.remove('with-drawer');
  drawer.onClose();
}
