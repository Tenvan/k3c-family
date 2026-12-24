// Gemaltes Bild des Spiels als Element: gezeigt wird das erste Bild des Blatts, Größe in Bildpunkten je Unit.

import { el } from './data.js';

export function sprite(picture, scale, title = '') {
  const [, , width, height] = picture.box;
  const node = el('span', 'sprite');
  Object.assign(node.style, {
    width: `${width * scale}px`,
    height: `${height * scale}px`,
    backgroundImage: `url("${picture.url}")`,
    backgroundSize: `${picture.columns * 100}% ${picture.rows * 100}%`,
  });
  if (title) node.title = title;
  return node;
}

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
