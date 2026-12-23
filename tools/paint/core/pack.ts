// Packt die Einzelbilder einer Bewegung in ein Raster und beschreibt sie fürs Manifest.
import type { Ebenen } from './bake';
import { Bild } from './image';

/** Rand um jedes Bild, damit verkleinerte Stufen nicht in den Nachbarn greifen. */
const RAND = 4;
const BREITE = 4096;

/** Raster einer Bewegung; `rahmen` in 1/32 Unit wie bei allen Manifesten, Fußpunkt bei (0, 0). */
export interface Raster { frameW: number; frameH: number; spalten: number; rahmen: [number, number, number, number]; bilder: Record<string, Bild> }

interface Kasten { x0: number; y0: number; x1: number; y1: number }

/** Ob der Punkt i zu sehen ist; Glut zählt auch ohne Deckkraft. */
const sichtbar = (d: Float32Array, i: number, glut: boolean) => d[i + 3] >= 0.01 || (glut && Math.max(d[i], d[i + 1], d[i + 2]) >= 0.01);

/** Erweitert den Kasten um das Sichtbare eines Bildes, gemessen vom Fußpunkt. */
function weite(k: Kasten, b: Bild, [fx, fy]: [number, number], glut: boolean): void {
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    if (!sichtbar(b.d, (y * b.w + x) * 4, glut)) continue;
    k.x0 = Math.min(k.x0, Math.floor(x - fx));
    k.x1 = Math.max(k.x1, Math.ceil(x + 1 - fx));
    k.y0 = Math.min(k.y0, Math.floor(y - fy));
    k.y1 = Math.max(k.y1, Math.ceil(y + 1 - fy));
  }
}

/** Sichtbarer Bereich aller Bilder um den Fußpunkt. */
function umriss(alle: Ebenen[]): Kasten {
  const k: Kasten = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
  for (const e of alle) {
    weite(k, e.farbe, [e.fx, e.fy], false);
    if (e.glut) weite(k, e.glut, [e.fx, e.fy], true);
  }
  if (k.x1 <= k.x0) throw new Error('leere Bewegung');
  return k;
}

/** Raster aus allen Bildern; `masstab` = Bildpunkte je Unit. `ring`: Panorama, bleibt unbeschnitten und ohne Rand. */
export function packe(alle: Ebenen[], masstab: number, ring = false): Raster {
  if (ring) return panorama(alle[0], masstab);
  const k = umriss(alle), w = k.x1 - k.x0 + RAND * 2, h = k.y1 - k.y0 + RAND * 2;
  const spalten = Math.max(1, Math.min(alle.length, Math.floor(BREITE / w))), zeilen = Math.ceil(alle.length / spalten), bilder: Raster['bilder'] = {};
  for (const art of ['farbe', 'normal', 'glut'] as const) {
    if (!alle.some((e) => e[art])) continue;
    const z = (bilder[art] = new Bild(spalten * w, zeilen * h));
    alle.forEach((e, i) => {
      const q = e[art];
      if (q) kopiere(z, q, (i % spalten) * w + RAND - k.x0, Math.floor(i / spalten) * h + RAND - k.y0, e);
    });
  }
  const e = 32 / masstab, rahmen: Raster['rahmen'] = [(k.x0 - RAND) * e, (k.y0 - RAND) * e, w * e, h * e];
  return { frameW: w, frameH: h, spalten, rahmen, bilder };
}

function panorama(b: Ebenen, masstab: number): Raster {
  const e = 32 / masstab, { w, h } = b.farbe, bilder: Raster['bilder'] = { farbe: b.farbe };
  if (b.normal) bilder.normal = b.normal;
  if (b.glut) bilder.glut = b.glut;
  return { frameW: w, frameH: h, spalten: 1, rahmen: [-b.fx * e, -b.fy * e, w * e, h * e], bilder };
}

/** Kopiert ein Einzelbild so, dass sein Fußpunkt genau auf (fx, fy) des Rasters liegt. */
function kopiere(z: Bild, q: Bild, fx: number, fy: number, e: Ebenen): void {
  const x0 = Math.floor(fx - e.fx), y0 = Math.floor(fy - e.fy), dx = fx - e.fx - x0, dy = fy - e.fy - y0, genau = dx + dy < 0.01;
  for (let y = 0; y <= q.h; y++) for (let x = 0; x <= q.w; x++) {
    const X = x0 + x, Y = y0 + y;
    if (X < 0 || Y < 0 || X >= z.w || Y >= z.h || (genau && (x === q.w || y === q.h))) continue;
    const i = (y * q.w + x) * 4, c = genau ? q.d.subarray(i, i + 4) : q.lies(x + 0.5 - dx, y + 0.5 - dy);
    if (c[3] > 0 || c[0] + c[1] + c[2] > 0) z.d.set(c, (Y * z.w + X) * 4);
  }
}
