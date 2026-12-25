// Pagode, Torii, Bogenbrücke und Steinlaternen der Welt Sengoku. Grundlinie y, Maße in Punkten.
import { Bild, fbm, glatt, klemme, mix3, reihe, strich, zug, type RGB } from '../../core';
import { flaeche, pinsle, type Bau } from './build';
import { H, W, type P2, type P3 } from './stage';

export interface Farben { lack: RGB[]; putz: RGB[]; ziegel: RGB[]; gold: RGB[]; stein: RGB[]; licht: RGB }

/** Geschwungene Dachkante: Höhe über der Traufe nach Lage u (-1..1), außen aufgebogen. */
const schwung = (u: number, hub: number) => -hub * Math.abs(u) ** 3.2;

/** Ein Dach der Pagode: Mitte, Breite der Traufe, Breite oben, Trauflinie, Höhe. */
function dach(b: Bau, f: Farben, cx: number, breit: number, schmal: number, y: number, hoch: number): void {
  const hub = breit * 0.055, n = 26, oben: P2[] = [], unten: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1;
    unten.push([cx + (u * breit) / 2, y + schwung(u, hub)]);
  }
  for (let i = 0; i <= 10; i++) { const t = i / 10; oben.push([cx + breit / 2 - ((breit - schmal) / 2) * t ** 0.62, y - hub - (hoch - hub) * t ** 1.5]); }
  for (let i = 10; i >= 0; i--) { const t = i / 10; oben.push([cx - breit / 2 + ((breit - schmal) / 2) * t ** 0.62, y - hub - (hoch - hub) * t ** 1.5]); }
  flaeche(b.z, [...unten.map(([x, Y]): P2 => [x, Y + 5]), ...oben], (x, Y) => {
    const u = ((x - cx) / breit) * 2, tief = klemme((y - Y) / hoch), rinne = Math.abs(((((x - cx) * (1 + tief * 0.9)) / 7) % 1 + 1) % 1 - 0.5) * 2, lage = ((Y / 5) % 1 + 1) % 1;
    const licht = 0.24 + klemme(u * b.lx, -1, 1) * 0.24 + glatt(0.55, 1, u * b.lx) * 0.2 + tief * 0.12;
    return reihe(f.ziegel, licht + (rinne - 0.5) * 0.2 - 0.07 * glatt(0.75, 1, lage) + (fbm(x / 14, Y / 9, 2, 5) - 0.5) * 0.16);
  });
  // Unterseite mit Sparren, Goldsaum an der Traufe
  flaeche(b.z, [...unten.map(([x, Y]): P2 => [x, Y + 4]), [cx + breit * 0.32, y + 15], [cx - breit * 0.32, y + 15]], (x) => reihe(f.lack, (Math.floor(x / 4) % 2 ? 0.26 : 0.1) + 0.12 * klemme((x - cx) / breit) * b.lx));
  for (let i = 0; i < n; i++) zug(b.z, [[unten[i][0], unten[i][1] + 3, 1.7], [unten[i + 1][0], unten[i + 1][1] + 3, 1.7]], () => reihe(f.gold, 0.42 + (i / n - 0.5) * b.lx * 0.8));
  for (const s of [-1, 1]) zug(b.z, [[cx + (s * breit) / 2, y - hub + 2, 2.4], [cx + s * (breit / 2 + 6), y - hub - 6, 1.3], [cx + s * (breit / 2 + 5), y - hub - 12, 0.6]], () => reihe(f.gold, 0.5 + s * b.lx * 0.4));
}

/** Ein Stockwerk: rote Pfosten, helle Felder, leuchtende Schiebefenster und eine Galerie. */
function stock(b: Bau, f: Farben, cx: number, breit: number, oben: number, unten: number): void {
  const h = breit / 2, feld = breit / 5;
  flaeche(b.z, [[cx - h, oben], [cx + h, oben], [cx + h, unten], [cx - h, unten]], (x, y) => {
    const q = Math.floor((x - cx + h) / feld), u = (x - cx + h) / feld - q, v = (y - oben) / (unten - oben), mitte = q === 1 || q === 2 || q === 3, schatten = 0.2 * glatt(0.42, 0, v);
    if (u < 0.1 || u > 0.9 || v > 0.92) return reihe(f.lack, 0.4 + ((x - cx) / h) * b.lx * 0.24 - schatten);
    if (!mitte || v < 0.3) return reihe(f.putz, 0.42 + ((x - cx) / h) * b.lx * 0.22 - schatten * 1.4 + (fbm(x / 12, y / 10, 2, 3) - 0.5) * 0.12);
    const gitter = Math.abs((((x - cx) / 5.4) % 1 + 1) % 1 - 0.5) > 0.4 || Math.abs((((y - oben) / 7) % 1 + 1) % 1 - 0.5) > 0.42;
    return gitter ? reihe(f.lack, 0.14) : mix3([f.licht[0] * 0.8, f.licht[1] * 0.62, f.licht[2] * 0.5], f.licht, 1 - Math.abs(v - 0.62) * 1.6);
  });
  const g = h * 1.2, y = unten;
  flaeche(b.z, [[cx - g, y - 2], [cx + g, y - 2], [cx + g, y + 5], [cx - g, y + 5]], (x) => reihe(f.lack, 0.4 + ((x - cx) / g) * b.lx * 0.26));
  for (let x = cx - g; x <= cx + g + 1; x += g / 7) zug(b.z, [[x, y, 1], [x, y - 11, 1]], () => reihe(f.lack, 0.42 + ((x - cx) / g) * b.lx * 0.3));
  zug(b.z, [[cx - g - 3, y - 10, 1.1], [cx + g + 3, y - 10, 1.1]], (t) => reihe(f.lack, 0.52 + (t - 0.5) * b.lx * 0.6));
}

/** Fünfstufige Pagode mit goldener Spitze. */
export function pagode(x: number, y: number, k: number, f: Farben, lx: number): Bild {
  const z = new Bild(W, H), b: Bau = { z, stein: f.stein, dach: f.ziegel, lx, bw: 13, bh: 8, seed: 21, fenster: f.licht };
  const lagen: [number, number, number][] = [[150, 74, 0], [136, 66, 88], [122, 62, 168], [108, 58, 244], [94, 54, 316]];
  const spitze = y - 440 * k, rute: P3[] = [[x, spitze + 70 * k, 3.4 * k], [x, spitze - 60 * k, 1 * k]];
  zug(z, rute, () => reihe(f.gold, 0.55));
  for (let i = 0; i < 7; i++) strich(z, x, spitze + (34 - i * 11) * k, 0, (13 - i * 1.3) * k, 2.1 * k, reihe(f.gold, 0.7), 1, i, { form: 1, var: 0.2 });
  strich(z, x, spitze - 58 * k, 1.57, 8 * k, 4 * k, reihe(f.gold, 0.95), 1, 9, { form: 2, var: 0.2 });
  for (const [i, [w, h, v]] of [...lagen.entries()].reverse()) {
    const unten = y - v * k, oben = unten - h * k * 0.72, traufe = oben - 2 * k;
    stock(b, f, x, w * k, oben, unten);
    dach(b, f, x, w * k * 1.92, w * k * (i === 4 ? 0.1 : 0.8), traufe + 8 * k, (i === 4 ? 66 : 38) * k);
  }
  flaeche(z, [[x - 112 * k, y + 2], [x + 112 * k, y + 2], [x + 124 * k, y + 34 * k], [x - 124 * k, y + 34 * k]], (X, Y) => reihe(f.stein, 0.36 + ((X - x) / 120 / k) * lx * 0.24 - 0.13 * Number((Y % 11) < 1.6) - 0.1 * Number(((X + (Math.floor(Y / 11) % 2) * 12) % 24) < 1.6) + (fbm(X / 9, Y / 6, 3, 8) - 0.5) * 0.24 - 0.14 * glatt(y + 14, y, Y)));
  treppe(z, f, x, y + 4, 26 * k, 34 * k);
  return pinsle(z, [x - 260 * k, spitze - 90 * k, x + 260 * k, y + 50 * k], 0.34);
}

function treppe(z: Bild, f: Farben, x: number, y: number, halb: number, hoch: number): void {
  for (let i = 0; i < 8; i++) flaeche(z, [[x - halb - i * 1.5, y + (i * hoch) / 8], [x + halb + i * 1.5, y + (i * hoch) / 8], [x + halb + i * 1.5, y + ((i + 1) * hoch) / 8], [x - halb - i * 1.5, y + ((i + 1) * hoch) / 8]], (_X, Y) => reihe(f.stein, Y - y - (i * hoch) / 8 < 1.8 ? 0.74 : 0.34));
}

/** Großes rotes Torii, steht mit den Füßen im Wasser. */
export function torii(z: Bild, x: number, y: number, k: number, f: RGB[], dunkel: RGB, lx: number): void {
  const t = new Bild(W, H), saeule = (u: number, w: number, oben: number, neig: number) => flaeche(t, [[x + (u + neig - w / 2) * k, y - oben * k], [x + (u + neig + w / 2) * k, y - oben * k], [x + (u + w * 0.6) * k, y], [x + (u - w * 0.6) * k, y]], (X, Y) => {
    const v = (X - x - (u + neig * ((y - Y) / oben / k)) * k) / ((w / 2) * k);
    return Y > y - 15 * k ? dunkel : reihe(f, 0.36 + klemme(v * lx, -1, 1) * 0.24 + glatt(0.3, 0.95, v * lx) * 0.34 + (fbm(X / 6, Y / 34, 3, 4) - 0.5) * 0.24 - 0.12 * glatt(0.25 * oben * k, 0, y - Y));
  });
  saeule(-74, 15, 178, 9);
  saeule(74, 15, 178, -9);
  const balken = (y0: number, dick: number, halb: number, hub: number, ton: number, c: RGB[] = f) => {
    const p: P2[] = [];
    for (let i = 0; i <= 24; i++) { const u = (i / 24) * 2 - 1; p.push([x + u * halb * k, y - (y0 + dick + hub * u * u) * k]); }
    for (let i = 24; i >= 0; i--) { const u = (i / 24) * 2 - 1; p.push([x + u * halb * 0.97 * k, y - (y0 + hub * u * u) * k]); }
    flaeche(t, p, (X, Y) => reihe(c, ton + ((X - x) / halb / k) * lx * 0.16 + (fbm(X / 40, Y / 4, 3, 6) - 0.5) * 0.24));
  };
  balken(126, 13, 88, 0, 0.36);
  balken(139, 28, 8, 0, 0.3);
  balken(168, 13, 104, 7, 0.4);
  balken(180, 10, 112, 10, 0.3, [dunkel, dunkel.map((c) => c * 2.2) as RGB, f[f.length - 1]]);
  const g = pinsle(t, [x - 130 * k, y - 210 * k, x + 130 * k, y + 4], 0.5);
  for (let i = 0; i < z.d.length; i++) z.d[i] = g.d[i] + z.d[i] * (1 - g.d[i - (i % 4) + 3]);
  // Strohseil mit Papierstreifen
  zug(z, Array.from({ length: 13 }, (_v, i): P3 => [x + ((i / 12) * 2 - 1) * 66 * k, y - (122 - 14 * Math.sin((i / 12) * Math.PI)) * k, 2.4 * k]), () => [0.86, 0.72, 0.46]);
  for (const u of [-0.6, -0.2, 0.2, 0.6]) zug(z, [[x + u * 66 * k, y - (110 + 6 * Math.abs(u)) * k, 2.6 * k], [x + (u * 66 + 3) * k, y - 101 * k, 2.2 * k], [x + (u * 66 - 2) * k, y - 93 * k, 2 * k]], () => [1, 0.96, 0.9]);
}

/** Steinlaterne mit warmem Licht. */
export function laterne(z: Bild, x: number, y: number, k: number, f: Farben, lx: number): void {
  const st = (p: P2[], h: number) => flaeche(z, p.map(([u, v]): P2 => [x + u * k, y + v * k]), (X, Y) => reihe(f.stein, h + ((X - x) / 14 / k) * lx * 0.24 + (fbm(X / 4, Y / 4, 2, 5) - 0.5) * 0.3));
  st([[-13, -6], [13, -6], [15, 1], [-15, 1]], 0.36);
  st([[-5, -34], [5, -34], [6, -5], [-6, -5]], 0.36);
  st([[-11, -40], [11, -40], [9, -33], [-9, -33]], 0.42);
  flaeche(z, ([[-8, -54], [8, -54], [8, -40], [-8, -40]] as P2[]).map(([u, v]): P2 => [x + u * k, y + v * k]), (X, Y) => (Math.abs(X - x) > 5.4 * k || Y < y - 52 * k ? reihe(f.stein, 0.24) : f.licht));
  st([[-18, -53], [-8, -62], [0, -68], [8, -62], [18, -53]], 0.5);
  st([[-3, -74], [3, -74], [2, -66], [-2, -66]], 0.5);
}
