// „Waldwand“ der Welt Britannien: uralter Eichenwald mit dicken, bemoosten Stämmen und Misteln in den Kronen, dahinter helle Birken.
import { fbm, klemme, zufall, type Ebenen, type Stueck } from '../../core';
import { ballen, lichtpunkte, zweig } from '../landscape/foliage';
import { Tonbild } from '../landscape/toneImage';
import { stamm, type Stamm } from '../landscape/trunks';
import { reihe, type Macher } from '../landscape-nil/kit/world';

/** Birke: heller Stamm mit dunklen Querrissen; Form vom gewöhnlichen Stamm, nur die Töne werden getauscht. */
function birke(q: Stamm): Ebenen {
  const e = stamm(q), { d, w } = e.farbe;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a <= 0) continue;
    const x = (i / 4) % w, y = Math.floor(i / 4 / w), riss = fbm(x / 11, y / 2.6, 2, q.seed) + fbm(x / 20, y / 60, 2, q.seed + 1) * 0.5, unten = klemme((y - (e.farbe.h - 110)) / 90), nah = Math.abs(x - e.fx) < q.b * 0.9;
    d[i] = klemme(nah ? 0.68 + (d[i] / a - 0.25) * 0.5 - (riss > 0.88 ? 0.42 : 0) - unten * 0.34 : 0.2) * a;
  }
  return e;
}

const TIEF: Stamm[] = [
  { b: 15, neigung: 16, seed: 41, aeste: [{ y: 180, s: 1, l: 90, dick: 0.24 }] }, { b: 12, neigung: -20, seed: 99, aeste: [{ y: 220, s: -1, l: 80, dick: 0.24 }] }, { b: 17, neigung: 26, seed: 157, aeste: [{ y: 150, s: -1, l: 100, dick: 0.22 }] },
  { b: 13, neigung: -12, seed: 219, aeste: [{ y: 240, s: 1, l: 80, dick: 0.24 }] }, { b: 14, neigung: 34, seed: 325 },
];
/** Eichen: dicker als im Königswald, krummer, mit schweren Ästen. */
const MITTE: Stamm[] = [
  { b: 40, neigung: 34, seed: 418, wurzeln: 6, moos: 0.7, wetter: 1, aeste: [{ y: 270, s: -1, l: 210, dick: 0.34 }, { y: 190, s: 1, l: 180, dick: 0.3 }] }, { b: 34, neigung: -52, seed: 400, wurzeln: 5, moos: 0.6, aeste: [{ y: 310, s: 1, l: 200, dick: 0.34 }] },
  { b: 44, neigung: -20, seed: 470, wurzeln: 6, moos: 0.8, aeste: [{ y: 240, s: 1, l: 200, dick: 0.34 }, { y: 320, s: -1, l: 160, dick: 0.26 }] }, { b: 31, neigung: 58, seed: 422, wurzeln: 5, moos: 0.6, aeste: [{ y: 280, s: -1, l: 190, dick: 0.34 }] },
];
const VORN: Stamm[] = [
  { b: 84, neigung: -62, seed: 523, wurzeln: 9, moos: 0.9, aeste: [{ y: 330, s: 1, l: 290, dick: 0.34 }, { y: 220, s: -1, l: 250, dick: 0.28 }] }, { b: 70, neigung: 78, seed: 529, wurzeln: 8, moos: 0.7, wetter: 1, aeste: [{ y: 350, s: -1, l: 270, dick: 0.34 }] },
  { b: 104, neigung: 28, seed: 531, wurzeln: 11, moos: 1, aeste: [{ y: 280, s: -1, l: 310, dick: 0.3 }, { y: 350, s: 1, l: 250, dick: 0.24 }] }, { b: 128, neigung: -30, seed: 537, wurzeln: 12, moos: 1, wetter: 1, aeste: [{ y: 310, s: 1, l: 330, dick: 0.28 }, { y: 360, s: -1, l: 260, dick: 0.22 }] },
  { b: 76, neigung: 54, seed: 553, wurzeln: 8, moos: 0.8, aeste: [{ y: 300, s: 1, l: 260, dick: 0.34 }] },
];

/** Dreifache Spirale, vor langer Zeit in die älteste Eiche geritzt. */
function gezeichnet(q: Stamm): Ebenen {
  const e = stamm(q), { d, w } = e.farbe, mx = e.fx - 6, my = 470 + 60, setze = (x: number, y: number, r: number, wert: number, k: number) => {
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const o = ((Math.floor(y) + j) * w + Math.floor(x) + i) * 4, a = klemme(r - Math.hypot(i, j) + 0.5) * k; if (a > 0 && d[o + 3] > 0.9) { d[o] = d[o] * (1 - a) + wert * a; d[o + 2] *= 1 - a; } }
  };
  for (const [dx, dy, wert, r] of [[1.3, 1.5, 0.78, 1.6], [0, 0, 0.03, 2]]) for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 260; i++) {
    const t = i / 260, c = arm * 2.094 - 1.57, zx = mx + Math.cos(c) * 13, zy = my + Math.sin(c) * 13, a = c + Math.PI + t * 11, R = 12.5 * (1 - t * 0.9);
    setze(zx + Math.cos(a) * R + dx, zy + Math.sin(a) * R + dy, r, wert, 0.8);
  }
  return e;
}

/** Kronendach: Breite, Höhe, Blattgröße, Helligkeit, hängende Zweige, Misteln. */
interface Dach { w: number; h: number; blatt: number; seed: number; hell: number; zipfel: number; misteln: number }
const RAND = 140;

/** Mistel: heller, fast runder Ball aus kleinen Blättern. */
function mistel(b: Tonbild, x: number, y: number, g: number, seed: number): void {
  for (let k = 0; k < 7; k++) zweig(b, x, y, k * 0.9, g * 0.9, 3, seed + k);
  ballen(b, [x, y, g, g * 0.95], Math.round(g * g * 1.1), 2.7, seed, { hell: 1.3, haengt: 0.1, tiefen: 0.2 });
}

function dach(q: Dach): Ebenen {
  const b = new Tonbild(q.w + RAND * 2, q.h + RAND * 2), r = zufall(q.seed), lagen: [number, number, number][] = [];
  for (let j = 0; j < 4; j++) {
    const n = Math.round(q.w / 104) + (j % 2);
    for (let i = 0; i < n; i++) { const u = (i + 0.5 + (r() - 0.5) * 0.7) / n, seite = Math.abs(u - 0.5) * 2; lagen.push([u * q.w, ((j + 0.55 + (r() - 0.5) * 0.7) / 4) * q.h * 0.56 + seite ** 2 * 26, q.blatt * (9.6 + r() * 4) * (1 - 0.25 * seite ** 3)]); }
  }
  // Eichen hängen nicht: Unter dem Dach stehen kurze, breite Laubstufen.
  for (let z = 0; z < q.zipfel; z++) {
    const x = ((z + 0.5 + (r() - 0.5) * 0.6) / q.zipfel) * q.w, tief = q.h * (0.5 + (z % 2 ? 0.1 : 0.26) + r() * 0.12), breit = 60 + r() * 50;
    for (let i = 0; i < 4; i++) lagen.push([x + (i / 3 - 0.5) * breit * 2, tief + Math.abs(i / 3 - 0.5) * 20 + (r() - 0.5) * 16, q.blatt * (6 + r() * 2.4)]);
  }
  for (const [i, [x, y, s]] of lagen.entries()) if (r() < 0.6) zweig(b, RAND + x + (r() - 0.5) * s * 1.5, RAND + y + s * 0.3, Math.PI / 2 + (r() - 0.5) * 2.8, s * (0.6 + r() * 0.4), q.blatt * 1.15, q.seed + i * 5);
  for (const [x, y, s] of lagen.sort((p, s) => s[1] - p[1])) ballen(b, [RAND + x, RAND + y, s * 1.45, s * 0.7], Math.round((s * s * 0.36) / (q.blatt / 5) ** 1.4), q.blatt, Math.floor(x * 7 + y * 3), { hell: q.hell * (0.92 + 0.16 * r()), haengt: 0.35 });
  for (let i = 0; i < q.misteln; i++) mistel(b, RAND + q.w * ((i + 0.3 + r() * 0.4) / q.misteln), RAND + q.h * (0.62 + r() * 0.14), 17 + r() * 8, q.seed + 80 + i);
  lichtpunkte(b, Math.round((q.w * q.h) / 110), q.blatt, q.seed + 5);
  return { farbe: b.ebene(), fx: b.w / 2, fy: b.h / 2 };
}

const KRONEN: Dach[] = [
  { w: 390, h: 320, blatt: 6.6, seed: 321, hell: 1.04, zipfel: 4, misteln: 1 }, { w: 370, h: 330, blatt: 6.6, seed: 332, hell: 1, zipfel: 3, misteln: 0 }, { w: 420, h: 300, blatt: 6.4, seed: 323, hell: 1.06, zipfel: 4, misteln: 2 },
  { w: 360, h: 330, blatt: 6.6, seed: 324, hell: 0.98, zipfel: 3, misteln: 1 }, { w: 400, h: 340, blatt: 7, seed: 325, hell: 1.02, zipfel: 4, misteln: 0 }, { w: 350, h: 310, blatt: 6.2, seed: 336, hell: 1, zipfel: 3, misteln: 1 },
];
const BIRKENDACH: Dach[] = [{ w: 330, h: 230, blatt: 3.8, seed: 301, hell: 1.02, zipfel: 4, misteln: 0 }, { w: 300, h: 245, blatt: 3.8, seed: 302, hell: 1, zipfel: 3, misteln: 0 }, { w: 350, h: 220, blatt: 4, seed: 303, hell: 1.04, zipfel: 4, misteln: 0 }];

export const hain = (ruhend: Macher): Stueck[] => [
  ...reihe(ruhend, 'stamm-tief', TIEF, birke), ...reihe(ruhend, 'stamm-mitte', MITTE, stamm), ...reihe(ruhend, 'stamm-vorn', VORN, (q) => (q.b === 128 ? gezeichnet(q) : stamm(q))),
  ...reihe(ruhend, 'krone', KRONEN, dach), ...reihe(ruhend, 'krone-tief', BIRKENDACH, dach),
];
