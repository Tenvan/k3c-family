// Zahlenraster: rund 99 nahezu quadratische Felder, von links oben zeilenweise nummeriert. Reine Rechnung und Zeichnung.

const FIELDS = 99;
const SVG = 'http://www.w3.org/2000/svg';

/** Spalten und Zeilen zu einem Seitenverhältnis (Breite durch Höhe). */
export function gridSize(ratio) {
  const columns = Math.max(1, Math.min(FIELDS, Math.round(Math.sqrt(FIELDS * ratio))));
  return { columns, rows: Math.max(1, Math.floor(FIELDS / columns)) };
}

/** Feldnummer ab 1 zu einer Lage im Bild (x und y von 0 bis 1). */
export function fieldAt(x, y, ratio) {
  const { columns, rows } = gridSize(ratio);
  const column = Math.min(columns - 1, Math.floor(x * columns));
  const row = Math.min(rows - 1, Math.floor(y * rows));
  return row * columns + column + 1;
}

function svg(tag, attributes, text) {
  const node = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Heller Strich mit dunklem Rand: auf jedem Bild zu sehen. */
function line(x1, y1, x2, y2) {
  return [['#0009', 3], ['#fff9', 1]].map(([stroke, width]) => svg('line', { x1, y1, x2, y2, stroke, 'stroke-width': width }));
}

export function drawGrid(width, height, ratio) {
  const { columns, rows } = gridSize(ratio);
  const cell = { w: width / columns, h: height / rows };
  const grid = svg('svg', { id: 'grid', viewBox: `0 0 ${width} ${height}` });
  for (let i = 1; i < columns; i++) grid.append(...line(i * cell.w, 0, i * cell.w, height));
  for (let j = 1; j < rows; j++) grid.append(...line(0, j * cell.h, width, j * cell.h));
  const look = { fill: '#fff', stroke: '#000c', 'stroke-width': 4, 'paint-order': 'stroke', 'font-size': 16, 'font-weight': 700 };
  for (let field = 0; field < columns * rows; field++) {
    const x = (field % columns) * cell.w + 6;
    const y = Math.floor(field / columns) * cell.h + 20;
    grid.append(svg('text', { x, y, ...look }, field + 1));
  }
  return grid;
}
