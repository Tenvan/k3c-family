// Boden der Höhle: vier Panoramen auf denselben Linien. Hinter den Figuren kiesiger Kalk (Art „ufer“) mit Moos und Gras (Art „gras“),
// davor die Uferbank aus geschichtetem Kalk mit überhängendem Saum. Rot trägt den Ton im Schatten, Grün was das Bodenlicht zugibt.
import { fbm, glatt, hash2, klemme, mix, ringfbm, zufall, type Ebenen, type Stueck } from '../../core';
import { Tonbild, type Werte } from '../landscape/toneImage';
import { BREITE, GEH, linie, ruhend, type Buckel } from './common';
import { maleFels, type Stelle } from './limestone';
import { Relief } from './relief';

const wellen = (tief: number, liste: readonly number[]): Buckel[] => liste.map((x, i) => [x, 70 + (i % 3) * 34, (i % 2 ? -1 : 1) * tief * (0.6 + 0.2 * (i % 3))]);
/** Oberkante des Bodens gegen die Halle, Kante des Ufers und Wasserlinie. */
export const RAND = linie(BREITE, 592, wellen(7, [200, 560, 900, 1260, 1640, 2010, 2380, 2760, 3120, 3500]), 16, 21, true);
export const KANTE = linie(BREITE, 644, wellen(6, [120, 420, 760, 1090, 1430, 1800, 2170, 2540, 2900, 3230, 3600]), 7, 31, true);
export const WASSER = linie(BREITE, 696, wellen(15, [260, 640, 960, 1320, 1700, 2080, 2440, 2800, 3160, 3560]), 12, 41, true);
const X = (x: number) => ((Math.floor(x) % BREITE) + BREITE) % BREITE;

/** Art „ufer“: Rot Ton im Schatten, Grün Zuwachs, Blau Stein (statt Erde). */
const alsBoden = (stein: number) => (q: Stelle): Werte => {
  const hell = klemme(0.4 - 0.75 * q.ny + 0.1 * q.nx);
  return [klemme(q.ton * 0.62), klemme(q.ton * 0.4 + hell * 0.4 * klemme(q.ao)), klemme(stein * (1 - q.moos * 0.35))];
};

function boden(): Ebenen {
  const oben = 566, R = new Relief(BREITE, 92, oben, true), r = zufall(71);
  R.masse((x, y) => Math.min(y - RAND[X(x)], KANTE[X(x)] + 10 - y), { rund: 5, amp: 9, sx: 44, sy: 10, seed: 72, fac: 0.45, kipp: 1.1 });
  for (let i = 0; i < 420; i++) {
    const x = r() * BREITE, t = r(), s = 1.6 + r() ** 4 * 10 * (0.5 + t);
    R.stein(x, RAND[X(x)] + 5 + t * (KANTE[X(x)] - RAND[X(x)] - 6), s * 1.4, s * 0.75, i + 71, 40 + t * 50);
  }
  return { farbe: maleFels(R, { seed: 74, moos: 0.3, strich: 0.55, zuwachs: true, werte: alsBoden(0.72) }).ebene(), fx: 0, fy: GEH - oben };
}

/** Moos und kurzes Gras in Polstern, dicht wo das Rauschen es will; dazwischen bleibt der Kalk frei. */
function moos(): Ebenen {
  const oben = 562, b = new Tonbild(BREITE, 96, true, true), r = zufall(81), dicht = (x: number, y: number) => ringfbm(x, y, BREITE, 56, 13, 3, 87);
  for (let i = 0; i < 9000; i++) {
    const x = r() * BREITE, t = r(), y = mix(RAND[X(x)] + 2, KANTE[X(x)] + 5, t), fl = dicht(x, y), [r1, r2, r3] = [r(), r(), r()];
    if (fl > 0.43 + r1 * 0.07) b.strich(x, y - oben, (r2 - 0.5) * 0.7, 3 + 5 * r3, 1.3 + 1.6 * t, [0.1 + 0.08 * r1, 0.16 + 0.34 * r2, 0.9], 0.8, i, { form: 2 });
  }
  const halme = Array.from({ length: 21000 }, (_v, i) => [r(), r() ** 0.8, r(), r(), r(), i]).sort((a, c) => a[1] - c[1]);
  for (const [u, t, r1, r2, r3, i] of halme) {
    const x = u * BREITE, y = mix(RAND[X(x)] + 1, KANTE[X(x)] + 5, t), fl = dicht(x, y);
    if (fl < 0.41 + 0.12 * r1) continue;
    const hoch = (4 + 9 * t) * (0.5 + r2 * 0.85) * (0.7 + 1.2 * klemme((fl - 0.4) * 4)), hell = 0.22 + 0.5 * fl + (r3 - 0.5) * 0.3;
    b.halm(x, y + 1 - oben, hoch, (r1 - 0.5) * 9, 0.5 + t * 0.55, (s) => [0.05 + 0.1 * s * r3, hell * (0.5 + 0.75 * s), hash2(i, 3) < 0.35 ? 0.8 : 0.15], 0.6 + 0.35 * t);
  }
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

/** Steine an der Wasserlinie: große mit kleinen daneben, in ungleichen Abständen. */
function ufersteine(R: Relief): void {
  const r = zufall(91);
  for (let x = 30, n = 0; x < BREITE - 20; x += 40 + r() ** 1.6 * 190, n++) {
    const s = 8 + r() ** 1.6 * 22, h = r() * 8;
    R.stein(x, WASSER[X(x)] + 2 - s * 0.35 - h, s * 1.25, s * 0.8, 900 + n, 30);
    for (let k = 0; k < (s > 13 ? 4 : 2); k++) {
      const d = (r() < 0.5 ? -1 : 1) * s * (1 + r()), q = s * (0.2 + 0.3 * r());
      R.stein(x + d, WASSER[X(x + d)] + 3 - q * 0.3 - r() * 3, q * 1.3, q * 0.8, 1300 + n * 5 + k, 36);
    }
  }
}

function ufer(): Ebenen {
  const oben = 630, R = new Relief(BREITE, 104, oben, true), r = zufall(95);
  R.masse((x, y) => Math.min(y - KANTE[X(x)], WASSER[X(x)] + 6 - y), { rund: 12, amp: 34, sx: 74, sy: 21, seed: 96, fac: 0.88 });
  // Sinterfahnen laufen von der Kante herab
  for (let i = 0; i < 96; i++) {
    const x = r() * BREITE, l = (WASSER[X(x)] - KANTE[X(x)]) * (0.3 + 0.6 * r()), dick = 2.5 + r() * 5, y = KANTE[X(x)];
    R.zapfen({ x0: x, y0: y + 2, x1: x + (r() - 0.5) * 3, y1: y + 4 + l, seed: 900 + i, z: 8, k: 5, krumm: 0.3, sink: 6, r: (t) => dick * (1 - t) ** 0.7 + 0.8 });
  }
  ufersteine(R);
  const tief = (x: number, y: number) => klemme((y - KANTE[X(x)]) / (WASSER[X(x)] - KANTE[X(x)])), male = maleFels(R, { seed: 97, moos: 0.5, strich: 0.55, fuge: 0.25, zuwachs: true, dunkel: (x, y) => 1 - 0.45 * tief(x, y), werte: (q) => {
    const [t, g, s] = alsBoden(0.95)(q);
    return [t * 0.8, klemme(g * 1.5 - 0.1) * mix(1.05, 0.4, tief(q.x, q.y)), s];
  } });
  return { farbe: male.ebene(), fx: 0, fy: GEH - oben };
}

/** Bewuchs der Uferkante je Spalte: Länge und Neigung; zwischen den Gruppen 40 bis 120 Punkte blanker Fels. */
function gruppen(): { lang: Float32Array; neig: Float32Array; art: Float32Array } {
  const r = zufall(701), lang = new Float32Array(BREITE), neig = new Float32Array(BREITE), art = new Float32Array(BREITE);
  for (let x = 10; x < BREITE - 60;) {
    const b = Math.min(34 + r() ** 1.5 * 150, BREITE - x), l = 9 + r() ** 1.4 * 34, n = (r() - 0.5) * 22, c = r();
    for (let i = Math.floor(x); i < Math.min(BREITE, x + b); i++) {
      lang[i] = l * Math.sin(Math.PI * klemme(((i - x) / b) * 0.94 + 0.03)) ** 0.7 * (0.55 + 0.9 * fbm(i / 11, 5, 2, 71));
      [neig[i], art[i]] = [n, c];
    }
    x += b + 40 + r() ** 1.3 * 80;
  }
  return { lang, neig, art };
}

/** Moospolster: flache Kuppe aus kurzen Tupfen, oben hell. */
function polster(b: Tonbild, x: number, y: number, breit: number, hoch: number, seed: number): void {
  const r = zufall(seed);
  for (let i = 0; i < breit * hoch * 0.6 + 30; i++) {
    const u = r() * 2 - 1, v = r(), k = 0.1 + 0.6 * v * (0.5 + 0.6 * r());
    b.strich(x + u * breit, y + 2 - v * hoch * Math.sqrt(1 - u * u), u * 0.9 + (r() - 0.5) * 0.9, 2 + r() * 2.6, 1 + r() * 0.8, [0.05 + 0.1 * v, k, 1], 0.85, i, { form: 2, var: 0.1 });
  }
}

/** Überhang der Uferkante: hängende und stehende Halme in Gruppen, Moospolster in den Lücken. */
function ufermoos(): Ebenen {
  const oben = 618, b = new Tonbild(BREITE, 92, true, true), q = gruppen(), r = zufall(741);
  for (let i = 0; i < 74; i++) {
    const x = r() * BREITE, breit = 9 + r() * 20;
    if (q.lang[X(x)] < 6) polster(b, x, KANTE[X(x)] + 3 + r() * 5 - oben, breit, 4 + breit * 0.26, i * 31);
  }
  for (let i = 0; i < 13500; i++) {
    const x = r() * BREITE, k = X(x), l0 = q.lang[k], bueschel = hash2(Math.floor(x / 5.5), 3, 7), y = KANTE[k] - oben, [r1, r2, r3, r4] = [r(), r(), r(), r()];
    if (l0 < 1 ? r1 > 0.05 : r1 > 0.35 + 0.65 * bueschel) continue;
    const hell = 0.2 + 0.55 * ringfbm(x, i % 7, BREITE, 22, 1, 2, 12) + r2 * 0.14, art = klemme(0.2 + 0.7 * q.art[k]);
    if (r3 < 0.55 && l0 >= 1) haengend(b, x, y, { l: l0 * (0.25 + 0.75 * bueschel) * (0.55 + 0.6 * r4), neig: q.neig[k] * (0.4 + r2) + (hash2(Math.floor(x / 5.5), 4, 7) - 0.5) * 9, hell, art });
    else b.halm(x, y + 3 + r4 * 5, 3 + l0 * 0.5 * r2 + r4 * 4, q.neig[k] * 0.35 + (r3 - 0.7) * 9, 0.9 + r1 * 0.5, (t) => [0.05 + 0.08 * t, hell * (0.55 + 0.8 * t), art], 0.95);
  }
  return { farbe: b.ebene(), fx: 0, fy: GEH - oben };
}

/** Ein Halm, der sich über die Kante legt und hängt. */
function haengend(b: Tonbild, x: number, y: number, o: { l: number; neig: number; hell: number; art: number }): void {
  const p = Array.from({ length: 8 }, (_v, j): [number, number, number] => {
    const t = j / 7;
    return [x + o.neig * t + o.neig * 0.3 * Math.sin(t * 3), y + 1 - Math.sin(t * 2.4) * (2 + o.l * 0.12) * (1 - t) + o.l * t ** 1.7, (0.8 + o.l * 0.018) * (1 - t) ** 0.6 + 0.2];
  });
  b.zug(p, (t) => [0.06, o.hell * (1.15 - 0.6 * t), o.art], 0.95);
}

const ring = { ring: true };
export const grund: Stueck[] = [ruhend('boden', boden, ring), ruhend('moos', moos, ring), ruhend('ufer', ufer, ring), ruhend('ufermoos', ufermoos, ring)];

/** Findlinge am Weg: Umriss, Bruchflächen, Mooskappe; Art „ufer“. */
function findling([s, flach, seed]: readonly [number, number, number]): Ebenen {
  const w = Math.ceil(s * 3.6), h = Math.ceil(s * 2 * flach + 12), R = new Relief(w, h, 0), fy = h - 5;
  R.stein(w * 0.44, fy + 3 - s * 0.72 * flach, s, s * flach, seed, 10).stein(w * 0.74, fy + 2 - s * 0.28, s * 0.5, s * 0.36, seed + 3, 16).stein(w * 0.18, fy + 2 - s * 0.14, s * 0.28, s * 0.22, seed + 5, 20);
  const oben = glatt, b = maleFels(R, { seed, moos: 0.62, strich: 0.6, zuwachs: true, fuge: 0.1, werte: (q) => [q.ton * 0.62, klemme(0.1 + q.ton * 0.4 + 0.55 * oben(0.3, -0.8, q.ny)), klemme(1 - q.moos * 0.5)] });
  return { farbe: b.ebene(), fx: w / 2, fy };
}
export const findlinge = ([[30, 0.72, 171], [21, 0.8, 182], [40, 0.62, 193]] as const).map((q, i) => ruhend(`findling-${i + 1}`, () => findling(q)));
