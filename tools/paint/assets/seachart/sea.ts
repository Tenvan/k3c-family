// Das Meer der scrollenden Karte in Schichten: Himmel, Abendlicht und Sonnenbahn stehen fest im Bild, das Wasser ist eine waagerecht
// nahtlose Kachel und läuft mit den Inseln.
import { Bild, fbm, glatt, hex, klemme, mix, mix3, rausch, ringfbm, uebermale, zufall, type Ebenen, type RGB } from '../../core';
import { norm, punkt, type V3 } from './mesh';
import { himmel, himmelsbild, saumfarbe } from './sky';

/** Bildformat: Größe, Höhe des Horizonts, Lage der Sonne. */
export interface Rahmen { w: number; h: number; hh: number; sx: number }
export const BREIT: Rahmen = { w: 1920, h: 1080, hh: 150, sx: 330 };
/** Breite der nahtlosen Kacheln: breiter als die 3200 Punkte einer Bildhälfte, damit nie dieselbe Welle zweimal im Bild steht. */
export const KACHELBREITE = 3264;
/** So weit reicht das Abendlicht als Dunst über den Horizont. */
export const DUNSTHOEHE = 62;
/** Dichte des Abendlichts: lauter weiche Verläufe, darum genügt ein Viertel. */
export const LICHTDICHTE = 0.25;

const NAHT = 320, TIEFE = hex('#0b3a4a'), GRUEN = hex('#1f7a78'), NACHT = hex('#0a2438');

/** Wellenhöhe um 0: Dünung, Wellen, Kräuselung; lang quer zum Wind. */
function welle(X: number, Z: number, fein: number): number {
  const a = X * 0.94 + Z * 0.34, b = Z * 0.94 - X * 0.34, bieg = fbm(X / 260, Z / 260, 2, 3) * 3, r = (u: number, v: number, s: number) => rausch(u, v, s) - 0.5;
  return 15 * r(a / 190 + bieg, b / 62, 5) + 7.5 * r(a / 70 + bieg, b / 25, 6) + fein * (3.2 * r(a / 26, b / 10.5, 7) + 1.3 * r(a / 10, b / 4.6, 8));
}

/** Dieselben Wellen, waagerecht nahtlos: Am Ende der Kachel gehen sie in die Wellen vor ihrem Anfang über, gleich hoch. */
function ringwelle(x: number, k: number, Z: number, fein: number): number {
  const n = glatt(KACHELBREITE - NAHT, KACHELBREITE, x) * 1.570796;
  return n > 0 ? welle(x * k, Z, fein) * Math.cos(n) + welle((x - KACHELBREITE) * k, Z, fein) * Math.sin(n) : welle(x * k, Z, fein);
}

/**
 * Wellenhöhe zu einem Bildpunkt. Fern sind die Wellen klein: Der Maßstab wechselt in Verdopplungen, die ineinander übergehen, denn eine
 * echte Flucht zum Horizont ließe sich nicht kacheln.
 */
function hoehe(x: number, t: number, dZ: number, fein: number): number {
  const s = Math.log2(1.12 / (t + 0.12)), j = Math.floor(s), n = glatt(0.2, 0.8, s - j) * 1.570796, Z = 1575 / (t + 0.12) + dZ, k = 1.5625 * 2 ** j;
  return ringwelle(x, k, Z, fein) * Math.cos(n) + (n > 0.001 ? ringwelle(x, k * 2, Z, fein) * Math.sin(n) : 0);
}

const SEITLICH = norm([-0.35, 0.16, -1]);

function wasser(x: number, y: number, h: number): RGB {
  const t = y / h, fein = glatt(0.02, 0.3, t), e = 2.4 / (t + 0.12), nahx = (x + 1.4) % KACHELBREITE, w = hoehe(x, t, 0, fein);
  const ruhe = mix(0.3, 1, glatt(0, 0.4, t)), gx = ((hoehe(nahx, t, 0, fein) - w) / e) * ruhe, gz = ((hoehe(x, t, e, fein) - w) / e) * ruhe;
  const blick = norm([0, -(y + 1) / 900, -1]), n = norm([-gx, 1, gz]), c = -punkt(blick, n), refl: V3 = [blick[0] + 2 * c * n[0], blick[1] + 2 * c * n[1], blick[2] + 2 * c * n[2]];
  const nah = 0.02 + 0.4 * klemme(1 - Math.hypot(refl[0] - SEITLICH[0], (refl[1] - SEITLICH[1]) * 0.6)) ** 1.4, fr = mix(0.1, 0.94, (1 - klemme(c)) ** 2.4);
  const wolke = glatt(0.44, 0.66, ringfbm(x, y, KACHELBREITE, 420, 210, 3, 19)) * glatt(0.06, 0.4, t), kamm = glatt(3.5, 9, w);
  let f = mix3(mix3(TIEFE, NACHT, wolke * 0.6), GRUEN, kamm * 0.42 * (1 - wolke * 0.6));
  f = mix3(f, himmel(klemme(Math.abs(refl[1]) * 0.95), nah), fr * mix(1, 0.8, glatt(0, 0.35, t)) * (1 - wolke * 0.35));
  // Schaumkronen auf den höchsten Wellen
  const krone = glatt(6.8, 9.2, w + (ringfbm(x, y, KACHELBREITE, 6, 3, 1, 12) - 0.5) * 3) * glatt(0.08, 0.35, t) * glatt(0.5, 0.72, ringfbm(x, y, KACHELBREITE, 90, 60, 2, 23));
  return mix3(f, [0.93, 0.88, 0.84], krone * 0.55);
}

/** Wasser vom Horizont bis unten, `KACHELBREITE` × h, links und rechts ohne Naht; Striche werden nach vorn länger. */
export function malemeer(h: number): Bild {
  const w = KACHELBREITE, ueber = 96, roh = new Bild(w, h).fuelle((x, y) => [...wasser(x, y, h), 1]);
  // Striche mit Überstand malen, dann beide Ränder ineinander überblenden: Sie liegen dort auf derselben Vorlage
  let m = new Bild(w + ueber * 2, h).fuelle((x, y) => { const i = (y * w + ((x - ueber + w) % w)) * 4; return [roh.d[i], roh.d[i + 1], roh.d[i + 2], 1]; });
  const lagen: [number, number, number, number, number][] = [[0, 150, 4, 9, 1.1], [140, 410, 6, 15, 1.7], [395, 680, 8, 21, 2.3], [665, h, 10, 27, 2.9]];
  for (const [y0, y1, abstand, l, b] of lagen) for (const [k, deck] of [[1, 0.5], [0.6, 0.45]]) m = uebermale(m, { x0: 0, y0, x1: m.w, y1, abstand: abstand * k, l: l * k, b: b * k, winkel: (x, y) => (rausch(x / 90, y / 40, 9) - 0.5) * 0.35, dreh: 0.16, seed: y0 + k * 10, deck, ton: 0.07 });
  return new Bild(w, h).fuelle((x, y) => {
    const g = glatt(0, ueber, x), i = (y * m.w + x + ueber) * 4, j = (y * m.w + Math.min(m.w - 1, x + ueber + w)) * 4, r = (y * w + x) * 4;
    return [...[0, 1, 2].map((c) => klemme(mix(mix(m.d[j + c], m.d[i + c], g), roh.d[r + c], 0.24))), 1] as [number, number, number, number];
  });
}

/** Dunkle Ränder des Bildes; rund um die Sonne bleibt es hell. */
const abdunkeln = (r: Rahmen, x: number, y: number) => 0.55 * glatt(0.5, 1.12, Math.hypot((x / r.w - 0.5) * 1.5, (y / r.h - 0.46) * 1.35)) * (1 - 0.95 * Math.exp(-((Math.hypot(x - r.sx, y - r.hh + 34) / 190) ** 2)));

const SONNE: RGB = [1, 0.995, 0.93];

/** Himmel mit Sonne bis knapp unter den Horizont, steht fest. */
export function malehimmel(r: Rahmen): Bild {
  const h = r.hh + 2, roh = new Bild(r.w, h).fuelle((x, y) => [...himmelsbild(x, Math.min(y, r.hh - 1), r.hh, r.sx, r.hh - 34), 1]);
  const m = uebermale(roh, { x0: 0, y0: 0, x1: r.w, y1: r.hh - 3, abstand: 7, l: 15, b: 3.4, winkel: (x, y) => (fbm(x / 160, y / 60, 2, 5) - 0.5) * 1.2, seed: 5, deck: 0.55, ton: 0.05 });
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < r.w; x++, i += 4) {
    const rand = 1 - abdunkeln(r, x, y), scheibe = glatt(27, 9, Math.hypot(x - r.sx, y - r.hh + 34)) * 0.9;
    for (let c = 0; c < 3; c++) m.d[i + c] = klemme(mix(mix(m.d[i + c], roh.d[i + c], 0.24) * rand, SONNE[c], scheibe));
  }
  return m;
}

/** Deckung des Dunstes `d` Punkte über (negativ) oder unter dem Horizont: am Horizont fast dicht, darüber in Schwaden, darunter lang auslaufend. */
function dunst(x: number, d: number): number {
  if (d >= 0) return 0.725 * Math.exp(-((d / 46) ** 1.25)) + 0.26 * glatt(230, 0, d);
  const schwade = 13 + 16 * fbm(x / 210, 2.5, 3, 37), rand = glatt(-DUNSTHOEHE, -DUNSTHOEHE * 0.6, d);
  return 0.985 * Math.exp(-((-d / schwade) ** 1.6)) * rand * (0.88 + 0.24 * glatt(0, -8, d) * (fbm(x / 90, d / 7, 3, 44) - 0.5));
}

/** Abendlicht, steht fest: Dunst über und unter dem Horizont, warmer Schein unter der Sonne, dunkle Ränder. In Dichte `LICHTDICHTE`. */
export function malelicht(r: Rahmen): Bild {
  const k = 1 / LICHTDICHTE;
  return new Bild(r.w / k, (r.h - r.hh + DUNSTHOEHE) / k).fuelle((x0, y0) => {
    const x = (x0 + 0.5) * k, y = (y0 + 0.5) * k - DUNSTHOEHE, t = Math.max(0, y) / (r.h - r.hh), dx = x - r.sx, breite = 80 + t * 200, unter = glatt(-2, 14, y);
    const schein: [RGB, number][] = [[hex('#ff9a5c'), 0.2 * Math.exp(-((dx / 520) ** 2)) * glatt(1, 0.1, t)], [hex('#ffcf8a'), 0.22 * Math.exp(-((dx / breite) ** 2)) * glatt(0.95, 0.05, t) + 0.34 * Math.exp(-((dx / 150) ** 2)) * glatt(0.4, 0, t)]];
    const rand = abdunkeln(r, x, y + r.hh), lagen: [RGB, number][] = [...schein.map(([f, d]): [RGB, number] => [f, d * unter]), [saumfarbe(dx), dunst(x, y)]];
    // Über dem Horizont trägt der Himmel seinen dunklen Rand schon in sich: Dort dunkelt nur der Dunst selbst ab
    let f: RGB = [0, 0, 0], a = 0;
    if (y >= 0) lagen.push([[0.012, 0.03, 0.06], rand]);
    for (const [farbe, d] of lagen) { const g = a + d - a * d; if (g > 0) f = mix3(f, farbe, d / g); a = g; }
    if (y < 0) f = mix3(f, [0.012, 0.03, 0.06], rand);
    return a > 0.004 ? [...f, a] : null;
  });
}

const BAHN: [number, number] = [560, 760], FUNKEN = (() => {
  const r = zufall(911);
  return Array.from({ length: 3400 }, () => { const t = r() ** 1.35, q = (r() + r() + r()) / 1.5 - 1; return { x: BAHN[0] / 2 + q * (125 + t * 165), y: 3 + t * (BAHN[1] - 14), l: (3 + r() * 6) * (0.7 + t * 2.2), b: 0.9 + t * 1.3, takt: r(), hell: (0.75 + r() * 0.6) * (1 - t * 0.8) * (1 - Math.abs(q) * 0.7) }; });
})();

/** Glitzern der Sonnenbahn als Schleife; Fußpunkt ist der Horizont unter der Sonne. */
export function malebahn(phase: number): Ebenen {
  const m = new Bild(...BAHN);
  for (const f of FUNKEN) {
    const an = Math.max(0, Math.sin((phase + f.takt) * 6.28318)) ** 1.5 * f.hell, l = f.l * (0.6 + an * 0.7);
    if (an < 0.05) continue;
    for (let y = Math.max(0, Math.floor(f.y - 3)); y <= Math.min(BAHN[1] - 1, f.y + 3); y++) for (let x = Math.max(0, Math.floor(f.x - l)); x <= Math.min(BAHN[0] - 1, f.x + l); x++) {
      const a = klemme(1 - ((x + 0.5 - f.x) / l) ** 2) * klemme(1.3 - Math.abs(y + 0.5 - f.y) / f.b) * an;
      if (a > 0.015) m.punkt(x, y, mix3([1, 0.72, 0.38], [1, 0.97, 0.84], a), a);
    }
  }
  return { farbe: m, fx: BAHN[0] / 2, fy: 0 };
}
