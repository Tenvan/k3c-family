// Eine Ebene als Streifen: gemalter Hintergrund, darauf die Abschnitte an ihrer Stelle und was in ihnen steht. Bilder sind
// größer als maßstäblich, damit man sie erkennt; die Lage stimmt.

import { el, get } from './data.js';
import { layered, place } from './sprite.js';

const HEIGHT = 176;
const GROUND = 54;
/** Bildpunkte je Unit für Bilder und die kleinste Höhe, mit der etwas noch zu erkennen ist */
const SCALE = 6;
const MIN_HEIGHT = 32;
const MIN_UNIT_PX = 1.5;

const cache = new Map();

function level(code, seed) {
  const key = `${code}/${seed}`;
  if (!cache.has(key)) {
    cache.set(key, get(`/ebene?code=${code}&seed=${seed}`).catch((e) => {
      cache.delete(key);
      throw e;
    }));
  }
  return cache.get(key);
}

/** Vergisst alle Ebenen, zum Beispiel nach einer Änderung an den Welten. */
export const forgetLevels = () => cache.clear();

function sectionButton(section, unit, onSection) {
  const button = el('button', section.fixed ? 'part fixed' : 'part');
  Object.assign(button.style, { left: `${section.from * unit}px`, width: `${(section.to - section.from) * unit}px` });
  button.dataset.slot = section.slot;
  button.title = section.fixed ? `${section.title}, fest in der Welt-Datei` : section.title;
  const number = section.slot === 0 ? '' : String(Math.abs(section.slot));
  button.append(el('span', '', section.title), el('small', '', section.slot < 0 ? `−${number}` : number && `+${number}`));
  button.onclick = () => onSection(section);
  return button;
}

function fill(box, data, onSection) {
  const unit = Math.max(MIN_UNIT_PX, box.clientWidth / data.width);
  const inner = el('div', 'parts');
  inner.style.width = `${data.width * unit}px`;
  inner.append(...data.sections.map((section) => sectionButton(section, unit, onSection)));
  for (const { picture, x, title } of data.things) {
    if (!picture) continue;
    const scale = Math.max(SCALE, MIN_HEIGHT / picture.box[3]);
    inner.append(place(picture, scale, x * unit, HEIGHT - GROUND, title));
  }
  box.replaceChildren(inner);
  const castle = data.things.find((thing) => thing.kind === 'castle');
  if (castle) box.scrollLeft = castle.x * unit - box.clientWidth / 2;
}

/** Abschnitt, der sich öffnen soll, sobald das Spiel seine Ebene gebaut hat */
let wanted;

export function openPart(level, slot) {
  const box = document.querySelector(`[data-level="${level}"]`);
  wanted = box ? undefined : { level, slot };
  box?.querySelector(`[data-slot="${slot}"]`)?.click();
}

/** Streifen einer Ebene; `onSection` bekommt den angeklickten Abschnitt. */
export function showStrip({ stage, layers, seed, onSection }) {
  const box = layered(layers, 'strip-view');
  box.style.height = `${HEIGHT}px`;
  const scroll = el('div', 'strip-scroll');
  scroll.append(el('p', '', 'Das Spiel baut die Ebene …'));
  box.append(scroll);
  level(stage.code, seed).then((data) => {
    if (!box.isConnected) return;
    fill(scroll, data, onSection);
    scroll.dataset.level = stage.code;
    if (wanted?.level === stage.code) openPart(wanted.level, wanted.slot);
  }, (e) => scroll.replaceChildren(el('p', '', e.message)));
  return box;
}
