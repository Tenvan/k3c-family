// Kirschbäume, freistehend: Blütenkrone in der Farbreihe „cloth“, dazu je Baum das Holz als zweites Bild. Eine Trauerkirsche lässt ihre Zweige hängen.
import { klemme, zufall, type Ebenen } from '../../core';
import { holz, rohr, type Knoten, type Rindenwert } from '../landscape/bark';
import { pm, Tonbild } from '../landscape/toneImage';
import { bluetenballen, bluetenzweig } from './blossom';

/** Höhe, Stammbreite, Lehnung, Äste, Größe der Tupfen; `haengt` macht eine Trauerkirsche. */
export interface Kirsche { h: number; stamm: number; neig: number; aeste: number; weit: number; tupfen: number; seed: number; haengt?: boolean }

const holzpflaume: Rindenwert = (ton, nx, hoch) => [klemme(ton * 0.3), pm(nx * 0.5), pm(-hoch * 0.3)];

function rahmen(q: Kirsche): { w: number; h: number; fx: number; fy: number } {
  const weit = Math.ceil(q.h * q.weit + Math.abs(q.neig) + q.h * 0.2) + 16;
  return { w: weit * 2, h: Math.ceil(q.h * 1.06) + 30, fx: weit, fy: Math.ceil(q.h * 1.06) + 16 };
}

/** Geäst: kurzer, krummer Stamm, der sich früh in weit ausladende Äste teilt. Liefert die Enden. */
function geaest(b: Tonbild, q: Kirsche, f: Rindenwert): [number, number, number][] {
  const { fx, fy } = rahmen(q), r = zufall(q.seed), gabel = q.h * 0.3, p: Knoten[] = [], enden: [number, number, number][] = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; p.push([fx + q.neig * t * t + Math.sin(t * 4 + q.seed) * q.stamm * 0.3, fy + 3 - gabel * t, (q.stamm / 2) * (1 - 0.25 * t) + q.stamm * 0.36 * Math.exp((-t * gabel) / (q.stamm * 0.4))]); }
  const zweige: [Knoten[], number][] = [];
  for (let i = 0; i < q.aeste; i++) {
    const u = q.aeste > 1 ? (i / (q.aeste - 1)) * 2 - 1 : 0, von = p[7 + (i % 4)], hoch = q.h * (0.86 - 0.36 * u * u) * (0.92 + r() * 0.12), zx = fx + q.neig + u * q.h * q.weit * 0.82, zy = fy - hoch, a: Knoten[] = [];
    for (let k = 0; k <= 10; k++) { const t = k / 10; a.push([von[0] + (zx - von[0]) * t ** 1.15 + Math.sin(t * 7 + i) * q.stamm * 0.24, von[1] + (zy - von[1]) * t ** 0.82, q.stamm * 0.24 * (1 - t) ** 0.8 + 0.9]); }
    zweige.push([a, i]);
    enden.push([a[10][0], a[10][1], 1], [a[7][0], a[7][1], 0.8]);
    for (const k of [4, 6, 8]) {
      const s = r() < 0.5 ? -1 : 1, l = q.h * (0.1 + r() * 0.1), e: Knoten = [a[k][0] + s * l, a[k][1] - l * (0.2 + r() * 0.6), 0.6];
      zweige.push([[[a[k][0], a[k][1], a[k][2] * 0.5], [(a[k][0] + e[0]) / 2, a[k][1] - l * 0.12, a[k][2] * 0.35], e], i * 9 + k]);
      enden.push([e[0], e[1], 0.75]);
    }
  }
  for (const [a, i] of zweige) rohr(b, a, 0.2, q.seed + i, f);
  for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, l = q.stamm * (0.5 + r() * 0.7); rohr(b, [[fx + s * q.stamm * 0.3, fy - q.stamm * 0.2, q.stamm * 0.12], [fx + s * (q.stamm * 0.4 + l * 0.5), fy + 1, q.stamm * 0.08], [fx + s * (q.stamm * 0.4 + l), fy + 4, 0.6]], 0.18, q.seed + i, f); }
  rohr(b, p, 0.22, q.seed, f);
  return enden;
}

function blueten(b: Tonbild, q: Kirsche, enden: [number, number, number][]): void {
  const r = zufall(q.seed + 40), { fx } = rahmen(q);
  if (q.haengt) {
    for (const [x, y, g] of enden) for (let k = 0; k < 4; k++) bluetenzweig(b, x + (r() - 0.5) * q.h * 0.1, y, (x > fx ? 0.1 : 3.04) + (r() - 0.5) * 1.6, q.h * (0.3 + r() * 0.34) * g, q.tupfen, 0.34, r, -0.03 + r() * 0.06);
    for (const [x, y] of enden) bluetenballen(b, x, y, q.h * 0.075, q.h * 0.05, q.tupfen, Math.floor(x * 7 + y), 0.05);
    return;
  }
  const lagen = enden.flatMap(([x, y, g]) => Array.from({ length: 3 }, (_v, k): [number, number, number] => [x + (r() - 0.5) * q.h * 0.17, y + (r() - 0.5) * q.h * 0.11, g * q.h * (0.085 + r() * 0.045) * (k ? 0.85 : 1.1)]));
  for (const [x, y, g] of lagen.sort((p, s) => s[1] - p[1])) {
    if (r() < 0.4) bluetenzweig(b, x, y, r() * 6.283, g * 1.7, q.tupfen, 0.08, r);
    bluetenballen(b, x, y, g * 1.25, g * 0.8, q.tupfen, Math.floor(x * 5 + y * 3), 0.05 - klemme((y - 40) / q.h) * 0.08);
  }
}

export function kirschbaum(q: Kirsche): Ebenen {
  const { w, h, fx, fy } = rahmen(q), b = new Tonbild(w, h);
  blueten(b, q, geaest(b, q, holzpflaume));
  return { farbe: b.ebene(), fx, fy };
}

/** Nur das Holz zwischen den Blüten, in der Farbreihe der Rinde. */
export function kirschholz(q: Kirsche): Ebenen {
  const { w, h, fx, fy } = rahmen(q), z = new Tonbild(w, h), l = new Tonbild(w, h), enden = geaest(z, q, holz(0.12));
  blueten(l, q, enden);
  const bild = z.ebene(), d = l.ton.d;
  for (let i = 0; i < bild.d.length; i++) bild.d[i] *= 1 - d[i - (i % 4) + 3];
  return { farbe: bild, fx, fy };
}
