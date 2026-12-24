// Gierling: bleiches Knochengesicht mit Hörnern im Dreiviertelblick, umrahmt von der Mähne. Lokale Einheiten: (0, 0) zwischen den Augen.
import { fbm, glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Form, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from './fur';
import { PELZ, PELZ_D, SAAT, straehne } from './greedFur';
import type { Gerippe } from './greedPose';
import type { P2 } from './rig';

const KNOCHEN = hex('#dccdbd');
const HORN = hex('#4a3f49');
const HORN_H = hex('#9a8a80');
const HOHL = hex('#08040c');
const ZAHN = hex('#d4c5b0');
const ZAHN_D = hex('#7b6c66');
const GROSS = 1.02;

/** Malhilfe in Kopfeinheiten. */
class Kopf {
  readonly r = zufall(SAAT + 70);
  constructor(readonly b: Fellblatt, readonly g: Gerippe) {}
  k = (p: Pt[]): P2[] => kurve(p.map(([u, v, e]) => [...this.g.kopf(u, v), e] as Pt));
  z = (p: Gl[]): Gl[] => p.map(([u, v, w]) => [...this.g.kopf(u, v), w * GROSS] as Gl);
  /** Weltpunkt zurück in Kopfeinheiten. */
  zu = (x: number, y: number): P2 => {
    const { h } = this.g, p = (x - h.kx) / GROSS, q = (y - h.ky) / GROSS, c = Math.cos(h.kw), s = Math.sin(h.kw);
    return [p * c + q * s, -p * s + q * c];
  };
  form(p: Pt[], o: Form): void { this.b.form(this.k(p), o); }
  fein(p: Pt[], o: Form): void { this.b.feinform(this.k(p), o, 0.8); }
  /** Knochen: fleckig, zu den Rändern hin rußig. */
  knochen = (x: number, y: number): RGB => {
    const [u, v] = this.zu(x, y), fleck = klemme(fbm(u / 22 + 9, v / 30 + SAAT, 4, 6) * 1.9 - 0.55);
    const rand = glatt(34, 78, Math.abs(u - 2)) * 0.45 + glatt(34, 118, v) * 0.45 + glatt(-62, -108, v) * 0.5;
    return mix3(KNOCHEN, hex('#4a3c44'), klemme(fleck * 0.55 + rand * 0.7));
  };
}

function horn(k: Kopf, x: number, l: number, neigung: number, lk: number): void {
  const p: Gl[] = [[x, -84, 18], [x - 16 + neigung * 0.1, -84 - l * 0.42, 13], [x - 18 + neigung * 0.5, -84 - l * 0.78, 8], [x - 4 + neigung, -84 - l * 1.05, 0.8]];
  k.b.feinform(glied(k.z(p)), { f: (X, Y) => mix3(HORN, HORN_H, klemme(((-84 - k.zu(X, Y)[1]) / l) * 0.8 + 0.1)), rund: 10, ao: 0.3, lk });
}

/** Mähne, nach hinten gestrichen. */
function maehne(k: Kopf): void {
  const { r, g } = k;
  for (let i = 0; i < 26; i++) {
    const w = mix(-0.6, 3.6, (i + r() * 0.8) / 26), n: P2 = [-Math.sin(w), -Math.cos(w)];
    straehne(k.b, r, { wurzel: g.kopf(-26 - Math.sin(w) * 62, -8 - Math.cos(w) * 92), w: Math.atan2(n[1] * 0.75 + 0.18, n[0] - 0.75), l: 56 + 50 * r(), b: 11, n, zug: g.wehen, lk: 0.9, hell: 0.5 });
  }
}

function kiefer(k: Kopf, m: number): void {
  k.form([[-30, 54], [28, 54], [36, 84 + 38 * m], [8, 112 + 60 * m], [-32, 94 + 44 * m]], { f: HOHL, rund: 16, ao: 0 });
  k.fein([[-44, 60 + 12 * m], [-34, 76 + 34 * m], [-8, 90 + 56 * m], [18, 88 + 58 * m], [34, 74 + 40 * m, 1], [30, 102 + 60 * m], [8, 132 + 66 * m, 1], [-26, 112 + 52 * m], [-50, 82 + 22 * m]], { f: k.knochen, rund: 11, ao: 0.1, lk: 0.7 });
  for (const [u, l] of [[-24, 15], [-8, 23], [10, 17], [25, 24]]) k.b.haar(k.z([[u, 94 + 54 * m, 5], [u + 1, 94 + 54 * m - l * (0.4 + 0.6 * m), 0.4]]), ZAHN_D, ZAHN, { n: [0, -0.3], lk: 0.9, fein: 0.8 });
}

/** Schädelplatte: hohe Stirn, Brauenwulst, eingefallene Schläfe, schmale lange Schnauze. */
function maske(k: Kopf): void {
  const { b } = k;
  k.fein([[-54, -88], [-8, -110], [38, -88], [58, -44], [50, -18], [60, 8], [44, 36], [38, 76], [26, 104, 1], [4, 100], [-20, 106, 1], [-32, 66], [-50, 38], [-70, 12], [-62, -14], [-72, -46]], { f: k.knochen, rund: 22, ao: 0.65, aoR: 18 });
  b.wulst(glied(k.z([[-66, -44, 9], [-34, -32, 12], [0, -8, 8]])), 1.5, 7, 0.3).wulst(glied(k.z([[56, -42, 8], [32, -30, 10], [8, -8, 7]])), 1.4, 6, 0.28);
  b.wulst(glied(k.z([[-66, 20, 7], [-38, 36, 9], [-22, 62, 6]])), 1.1, 7, 0.16).wulst(glied(k.z([[6, -4, 6], [12, 30, 8]])), 0.9, 6, 0.12).wulst(glied(k.z([[-40, 58, 9], [-14, 84, 7]])), -1, 7, -0.22);
  const letzte = b.letzte;
  k.fein([[-58, -26, 1], [-32, -18], [-5, 2], [-10, 18], [-30, 22], [-50, 10]], { f: HOHL, rund: 7, ao: 0.55, aoR: 8 });
  k.fein([[54, -25, 1], [36, -17], [18, 1], [23, 14], [39, 15], [51, 4]], { f: HOHL, rund: 7, ao: 0.55, aoR: 8 });
  k.fein([[10, 30, 1], [3, 52], [9, 50], [13, 42], [18, 50], [21, 48]], { f: hex('#120810'), rund: 4, ao: 0.4, aoR: 5 });
  b.letzte = letzte;
}

/** Ungleiche Zähne, Risse und Ruß. */
function zaehne(k: Kopf): void {
  const strich = (p: Gl[]) => k.b.haar(k.z(p), hex('#160d14'), hex('#2b1c28'), { n: [0, 0], lk: 0.6, deck: 0.85, fein: 0.8 });
  for (const [u, l] of [[-18, 24], [-7, 13], [12, 17], [23, 27]]) k.b.haar(k.z([[u, 92, 6.5], [u + 1, 100 + l * 0.4, 5.4], [u + 2, 100 + l, 0.4]]), ZAHN_D, ZAHN, { n: [(u - 4) / 60, 0.1], lk: 0.95, fein: 0.8 });
  for (const u of [-13, 1, 17]) strich([[u, 76, 1], [u, 103, 2.6]]);
  strich([[-20, -106, 3], [-13, -82, 2.6], [-26, -62, 2], [-14, -44, 0.4]]);
  strich([[50, -4, 2], [36, 26, 1.6], [40, 46, 0.3]]);
}

export function kopf(b: Fellblatt, g: Gerippe): void {
  const k = new Kopf(b, g), { h } = g;
  k.form([[-128, -36], [-92, -92], [-22, -112], [36, -88], [42, 30], [0, 92], [-74, 96], [-126, 40]], { f: mix3(PELZ_D, PELZ, 0.25), rund: 40, ao: 0.5 });
  horn(k, 30, 96, 20, 0.7);
  horn(k, -44, 112, -18, 1);
  maehne(k);
  if (h.maul > 0.02) kiefer(k, h.maul);
  maske(k);
  zaehne(k);
  // Strähnen fallen hinten und oben über die Maske, nicht als Pony
  for (const [u, v, l, w] of [[-66, -76, 92, 1.5], [-72, -40, 84, 1.62], [-52, -98, 66, 1.25], [-70, 0, 74, 1.7], [-34, -108, 40, 1.05], [16, -108, 28, 1.75], [40, -94, 34, 1.9]]) {
    straehne(b, k.r, { wurzel: g.kopf(u, v), w: w + h.kw, l, b: 8, n: [-0.5, -0.3], zug: [g.wehen[0] * 0.5, g.wehen[1]], lk: 0.85, hell: 0.2 });
  }
}

/** Augen in Kopfeinheiten: nah und fern, zornig zueinander geneigt. */
export const AUGEN = [{ u: -29, v: 3, w: 0.4, l: 17 }, { u: 37, v: 1, w: -0.36, l: 13 }];
