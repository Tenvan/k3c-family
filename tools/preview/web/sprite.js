// Gemaltes Bild des Spiels als Element: gezeigt wird das erste Bild des Blatts, Größe in Bildpunkten je Unit.

import { el } from './data.js';

export function sprite(picture, scale, title = '') {
  const [, , width, height] = picture.box;
  const node = el('span', 'sprite');
  Object.assign(node.style, { width: `${width * scale}px`, height: `${height * scale}px`, ...sheet(picture) });
  if (title) node.title = title;
  return node;
}

const sheet = (picture) => ({ backgroundImage: `url("${picture.url}")`, backgroundSize: `${picture.columns * 100}% ${picture.rows * 100}%` });

/** Setzt ein Bild mit seinem Fußpunkt an eine Stelle; `x` und `y` in Bildpunkten des Elternteils. */
export function place(picture, scale, x, y, title) {
  const node = sprite(picture, scale, title);
  const [left, top] = picture.box;
  Object.assign(node.style, { position: 'absolute', left: `${x + left * scale}px`, top: `${y + top * scale}px` });
  return node;
}

/** Übereinander liegende Ebenen eines Bildes, alle auf die Fläche der ersten gerechnet. */
export function layered(layers, className) {
  const box = el('div', className);
  const [x, y, width, height] = layers[0]?.box ?? [0, 0, 1, 1];
  const frame = el('div', 'layers');
  frame.style.aspectRatio = `${width} / ${height}`;
  for (const { url, box: own } of layers) {
    const image = el('img');
    Object.assign(image, { alt: '', decoding: 'async', src: url });
    Object.assign(image.style, {
      left: `${((own[0] - x) / width) * 100}%`, top: `${((own[1] - y) / height) * 100}%`, width: `${(own[2] / width) * 100}%`,
    });
    frame.append(image);
  }
  box.append(frame);
  return box;
}

/** Fläche aller Schichten eines Teils: links, oben, rechts, unten in Units. */
const boundsOf = (layers) => layers.reduce(([l, t, r, b], { box: [x, y, w, h] }) => [Math.min(l, x), Math.min(t, y), Math.max(r, x + w), Math.max(b, y + h)], [Infinity, Infinity, -Infinity, -Infinity]);

const WIDE = 84;
const HIGH = 78;
const FLOOR = 91;

/**
 * Gemaltes Ding mittig auf dem Hintergrund seines Ortes, unabhängig von der Größe des Elternteils. `parts` stehen nebeneinander,
 * jedes aus Schichten; `ratio` ist Breite durch Höhe, `most` die größte Breite einer Unit in Prozent, damit Kleines nicht verschwimmt.
 */
export function figure(parts, backdrop, ratio, most) {
  const box = el('div', 'figure');
  if (backdrop) box.append(Object.assign(el('img', 'backdrop'), { alt: '', decoding: 'async', loading: 'lazy', src: backdrop.url }));
  const bounds = parts.map(boundsOf);
  const gap = parts.length > 1 ? 0.12 * Math.max(...bounds.map(([l, , r]) => r - l)) : 0;
  const width = bounds.reduce((sum, [l, , r]) => sum + r - l, gap * (parts.length - 1));
  const bottom = Math.max(...bounds.map((b) => b[3]));
  const height = bottom - Math.min(...bounds.map((b) => b[1]));
  const unit = Math.min(WIDE / width, HIGH / ratio / height, most);
  let x = 50 - (width * unit) / 2;
  parts.forEach((layers, i) => {
    const [left, , right] = bounds[i];
    for (const picture of layers) {
      const [px, py, w, h] = picture.box;
      const node = el('span', 'sprite');
      Object.assign(node.style, {
        ...sheet(picture), position: 'absolute', left: `${x + (px - left) * unit}%`, top: `${FLOOR + (py - bottom) * unit * ratio}%`, width: `${w * unit}%`, height: `${h * unit * ratio}%`,
      });
      box.append(node);
    }
    x += (right - left + gap) * unit;
  });
  return box;
}
