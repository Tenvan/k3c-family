// Ruhige Fernmotive zwischen den beiden Hallen: Turmruine mit gebrochener Bogenbrücke (Art „fern“) und ein Wasserfall in Bildern.
import { fbm, glatt, hash2, klemme, mix, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { Bild, strich } from '../../core';
import { pm, Tonbild } from '../landscape/toneImage';
import { ruhend } from './common';
import { alsFerne, maleFels } from './limestone';
import { Relief } from './relief';

/** Höhe des Turms über dem Hügelfuß und Lage des Turms im Bild. */
const H = 176, TURM = 150, BREIT = 460, FUSS = 34, R0 = H * 0.115, JOCH = H * 0.3, DECK = -H * 0.5, SEED = 6;
const zacke = (x: number) => (fbm(x / 6, 2, 2, SEED + 4) - 0.5) * 5;

/** Brücke in Bögen nach rechts, das vierte Joch ist gebrochen; `y` zählt vom Hügelfuß. */
function bruecke(X: number, y: number): number {
  const u = (X - R0 * 0.6) / JOCH, f = (u - Math.floor(u) - 0.5) * JOCH, w = JOCH * 0.36, bogen = DECK + H * 0.07 + w;
  if (u < 0 || u > 4.6) return -9;
  let d = Math.min(y - DECK - zacke(X) * 0.4, FUSS - y);
  d = Math.min(d, y > bogen ? Math.abs(f) - w : Math.hypot(f, y - bogen) - w);
  const bruch = u - 2.95 - ((y - DECK) / H) * 0.4 - zacke(y * 3 + 40) * 0.02;
  return u > 2.4 && u < 3.8 ? Math.min(d, Math.max(-bruch * JOCH, (u - 3.62 + ((y - DECK) / H) * 0.5) * JOCH)) : d;
}

/** Runder Turm mit Kranz und ausgebrochener Krone. */
function turm(X: number, y: number): number {
  const krone = -H + (X > R0 * 0.25 ? H * 0.13 : 0) + (X > R0 * 0.7 ? H * 0.08 : 0) + Math.floor(hash2(Math.floor(X / 4.2), 1, SEED) * 2.2) * 4.5, kranz = y < -H * 0.8 ? (y > -H * 0.86 ? 2.6 : 1.6) : 0;
  return Math.min(R0 * (1 + 0.16 * klemme((y + H) / H)) + kranz - Math.abs(X), y - krone);
}

/** Hügel unter Turm und rechtem Brückenkopf. */
const huegel = (X: number) => -H * 0.34 * Math.exp(-((X / (H * 0.42)) ** 2)) - H * 0.16 * Math.exp(-(((X - H * 1.42) / (H * 0.26)) ** 2)) + (fbm(X / 19, 3, 3, SEED) - 0.5) * 9;

function ruine(): Ebenen {
  const h = Math.ceil(H * 1.05) + FUSS, R = new Relief(BREIT, h, FUSS - h), um = (f: (x: number, y: number) => number) => (x: number, y: number) => f(x - TURM, y), stein = { fac: 0.85, amp: 4, sx: 9, sy: 7 };
  R.masse(um(bruecke), { ...stein, rund: 5, seed: SEED + 2 });
  R.masse(um(turm), { ...stein, rund: R0, seed: SEED + 5, z: 6 });
  R.masse(um((X, y) => Math.min(R0 * 1.7 - Math.abs(X + R0 * 2.1), y + H * 0.5 - Math.max(0, -R0 * 1.6 - X) * 1.1 - zacke(X))), { ...stein, rund: 5, seed: SEED + 6 });
  R.masse(um((X, y) => y - huegel(X)), { rund: 18, amp: 14, sx: 26, sy: 14, seed: SEED + 7, fac: 0.4, kipp: 0.6, z: 8 });
  const b = maleFels(R, { seed: SEED + 8, moos: 0.4, strich: 0.42, form: 0.5, werte: alsFerne((_x, y) => klemme(0.42 + 0.5 * glatt(-H * 0.5, 6, y))) });
  fenster(b, h - FUSS);
  const farbe = b.ebene(), rand = (x: number, y: number) => (1 - glatt(-4, FUSS - 4, y)) * glatt(0, 60, x) * glatt(BREIT, BREIT - 60, x);
  for (let i = 0; i < farbe.d.length; i++) farbe.d[i] *= rand((i >> 2) % BREIT, Math.floor((i >> 2) / BREIT) + FUSS - h);
  return { farbe, fx: TURM, fy: h - FUSS };
}

/** Fensterschlitze und Bewuchs, der von Krone und Brücke hängt. */
function fenster(b: Tonbild, fy: number): void {
  for (const [u, v, w] of [[-0.2, 0.3, 2.2], [0.28, 0.46, 1.9], [-0.1, 0.6, 1.9]]) b.zug([[TURM + u * R0, fy - H + v * H - 5, w * 0.8], [TURM + u * R0, fy - H + v * H + 5, w]], () => [0.05, 0.5, 0.4], 0.9);
  const r = zufall(SEED + 30);
  for (let i = 0; i < 40; i++) {
    const a = r(), X = i < 12 ? (a - 0.5) * R0 * 1.8 : R0 + a * JOCH * 2.7, y = i < 12 ? -H + 14 + r() * 10 : DECK + 1, l = 5 + 16 * r() ** 2;
    b.zug([[TURM + X, fy + y, 1.6], [TURM + X + (a - 0.5) * 3, fy + y + l, 0.4]], () => [0.2, pm(0), 0.5], 0.75);
  }
}

/** Bilder je Umlauf und Weg der Striche in Punkten. */
const BILDER = 4, WEG = 64;
/** Drei Fäden: Lage, Stärke, Streuung. */
const FAEDEN = [[-0.62, 1, 0.3], [0.12, 1.5, 0.42], [0.78, 0.6, 0.2]] as const;

/** Maße eines Falls: Fallhöhe, Bildbreite, halbe Breite des Strahls, Zahl der Striche. */
interface Fall { hoch: number; weit: number; breit: number; striche: number; seed: number }

/** Ein Bild des Falls. Jeder Strich rutscht ein Stück und blendet dabei ein und aus, darum läuft die Folge ohne Sprung um. */
const fall = (q: Fall) => (bild: number, bilder: number): Ebenen => {
  const { hoch, weit, breit } = q, b = new Bild(weit, hoch + 50), r = zufall(q.seed), fy = hoch + 30, kalt: RGB = [0.87, 0.97, 0.98], dunkel: RGB = [0.5, 0.68, 0.7];
  for (let i = 0; i < q.striche; i++) {
    const wahl = r(), [u, stark, streu] = FAEDEN[wahl < 0.3 ? 0 : wahl < 0.82 ? 1 : 2], t0 = r() ** 0.9, s = r() + r() - 1, l = 6 + r() ** 2 * 28, [r1, r2, r3] = [r(), r(), r()], phase = (r3 + bild / bilder) % 1;
    const y = t0 * hoch + phase * WEG, t = klemme(y / hoch), x = weit / 2 + u * breit * (0.6 + 1.2 * t ** 1.3) + s * streu * breit * (0.5 + 1.8 * t) + (fbm(t * 5, u * 9 + 40, 2, 3) - 0.5) * 5;
    if (y + l > hoch + 4 || (t > 0.15 && fbm(t0 * 13, u * 7 + 60, 2, 5) < 0.38)) continue;
    const licht = r1 * 0.8 + 0.2, a = stark * (0.3 + 0.5 * r2) * (0.8 - 0.42 * t) * Math.sin(Math.PI * phase);
    strich(b, x, y, 1.57 - u * 0.05, l, (0.5 + r1 * 1.3) * (1 + 0.5 * t), [mix(dunkel[0], kalt[0], licht), mix(dunkel[1], kalt[1], licht), mix(dunkel[2], kalt[2], licht)], a, i, { form: 1, var: 0.06 });
  }
  // Gischt am Fuß
  for (let i = 0; i < 150; i++) {
    const a = r() * 3.14, d = r() ** 0.7, phase = (r() + bild / bilder) % 1, x = weit / 2 + Math.cos(a) * d * breit * (3.4 + phase), y = hoch + 6 - Math.sin(a) * d * (22 + 18 * phase);
    strich(b, x, y, (r() - 0.5) * 1.4, 7 + r() * 9, 4 + r() * 4, kalt, 0.16 * (1.2 - d) * Math.sin(Math.PI * phase), i, { form: 2, var: 0.03 });
  }
  return { farbe: b, fx: weit / 2, fy };
};

/** Ein Wasserfall als Stück in vier Bildern. */
export const wasserfall = (id: string, q: Fall): Stueck => ({ id: `hoehle/${id}`, bewegungen: { ruhe: { frames: BILDER, fps: 9, male: fall(q) } } });

export const ferne: Stueck[] = [ruhend('ruine', ruine), wasserfall('wasserfall', { hoch: 470, weit: 150, breit: 13, striche: 2300, seed: 33 })];
