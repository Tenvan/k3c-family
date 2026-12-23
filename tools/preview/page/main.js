// Start der Seite: lädt die Liste alle paar Sekunden nach und verteilt Tasten und Klicks.

import { $, load, pieces, state } from './data.js';
import { showOverview } from './overview.js';
import { close, fit, open, showButtons, showPins, step, stepVersion, toggleGrid, togglePause, toggleSlow, view } from './viewer.js';
import { clearMark, markSpot, saveWish, showWishes } from './wishes.js';

const POLL_MS = 3000;
const CODE = /^#[A-Z]\d+$/;
let stamp = '';

async function refresh() {
  try {
    await load();
  } catch {
    $('#status').textContent = 'Vorschau nicht erreichbar, neuer Versuch …';
    return;
  }
  if (stamp && state.stamp !== stamp && !view.current) return location.reload();
  stamp ||= state.stamp;
  showOverview(open);
  if (view.current) {
    showWishes(refresh);
    showPins();
    showButtons();
  } else if (CODE.test(location.hash)) {
    open(location.hash.slice(1));
  }
}

/** Springt zu einem Code; die Nummer allein genügt, weil es sie nur einmal gibt. */
function jump(input) {
  const wanted = input.value.trim().toUpperCase().replace(/\s/g, '');
  const digits = wanted.replace(/^\D+/, '');
  const list = pieces();
  const piece = list.find((p) => p.code === wanted) ?? list.find((p) => p.code.slice(1) === digits);
  if (piece && open(piece.code)) {
    input.value = '';
    return;
  }
  input.select();
  $('#status').textContent = `${wanted || 'Leer'}: gibt es nicht`;
}

function escape(typing) {
  if (!typing && !view.mark) return close();
  clearMark();
  $('#viewer').focus({ preventScroll: true });
}

const KEYS = {
  ArrowLeft: () => step(-1),
  ArrowRight: () => step(1),
  ArrowUp: () => stepVersion(1),
  ArrowDown: () => stepVersion(-1),
  ' ': togglePause,
  r: toggleGrid,
  l: toggleSlow,
};

function onKey(event) {
  if (!view.current) return;
  const typing = event.target.tagName === 'TEXTAREA';
  if (event.key === 'Escape') {
    event.preventDefault();
    return escape(typing);
  }
  if (typing) {
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    return void saveWish(refresh);
  }
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.target.tagName === 'BUTTON' && (event.key === ' ' || event.key === 'Enter')) return;
  const act = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
  if (!act) return;
  event.preventDefault();
  act();
}

view.onChange = () => {
  clearMark();
  showWishes(refresh);
};
$('#sheet').onclick = markSpot;
$('#older').onclick = () => stepVersion(-1);
$('#newer').onclick = () => stepVersion(1);
$('#grid-toggle').onclick = toggleGrid;
$('#slow').onclick = toggleSlow;
$('#pause').onclick = togglePause;
$('#close').onclick = close;
$('#save').onclick = () => saveWish(refresh);
$('#search').onkeydown = (event) => {
  if (event.key !== 'Enter') return;
  event.stopPropagation(); // sonst landet das Enter in der eben geöffneten Großansicht
  jump(event.target);
};
addEventListener('keydown', onKey);
addEventListener('resize', fit);
addEventListener('hashchange', () => {
  if (CODE.test(location.hash) && location.hash.slice(1) !== view.current?.code) open(location.hash.slice(1));
});

async function poll() {
  await refresh();
  setTimeout(poll, POLL_MS);
}
void poll();
