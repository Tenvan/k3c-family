// Das Rundhaus von Britannien: ersetzt die Baumschule in allen fünf Stufen. Runde Wand, mächtiges Strohdach mit geflochtenen Bändern,
// blaue Spiralen auf dem Lehm; rechts wie beim Vorbild (houses/nursery.ts) die jungen Bäume hinter dem Flechtzaun.
import { fbm, glied, hex, kurve, mix3, zufall, type Gl, type Stueck } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { GOLD, HOLZ, KUPFER, SEIL, SEIL_D, STEIN, stimme, STROH, STUFEN, type Stoff, type Ton } from '../shared/build/materials';
import { fenster, tuer } from '../shared/build/openings';
import { decke, kegel, type Dachform } from '../shared/build/roofs';
import { balken } from '../shared/build/timber';
import { eimer } from '../houses/goods';
import { laterne } from '../houses/openings';
import { beet, buendel, flechtzaun, kraut, setzling } from '../houses/plants';
import { Haus } from '../houses/sheet';
import { DUNKELHOLZ, GEBAELK, GRUEN, type Nr } from '../houses/tones';
import { kristalle, wimpel } from '../houses/trims';
import { spirale } from './carving';

const X = -60, HALB = 45, WAID = hex('#3f6f9c');
const LEHM: Ton = { g: hex('#b39a72'), d: hex('#7a6448'), h: hex('#d3bd94') };
/** Oberkante der Wand, Firsthöhe und Farbe des Strohs je Stufe. */
const MASS: Record<Nr, { wand: number; first: number; r: number; stroh: Ton }> = {
  1: { wand: -55, first: -116, r: 60, stroh: STROH },
  2: { wand: -57, first: -118, r: 61, stroh: { g: hex('#a8854a'), d: hex('#574128'), h: hex('#d6b46e') } },
  3: { wand: -59, first: -121, r: 62, stroh: { g: hex('#b18e4c'), d: hex('#5a4327'), h: hex('#e0bd72') } },
  4: { wand: -61, first: -138, r: 62, stroh: { g: hex('#a08758'), d: hex('#50422f'), h: hex('#cfb888') } },
  5: { wand: -61, first: -141, r: 62, stroh: { g: hex('#cda04a'), d: hex('#6f4c22'), h: hex('#f6d684') } },
};
const LAUB: Ton[] = [GRUEN, { g: [0.5, 0.55, 0.24], d: [0.22, 0.28, 0.13], h: [0.74, 0.76, 0.4] }, { g: [0.24, 0.42, 0.26], d: [0.1, 0.2, 0.14], h: [0.46, 0.62, 0.36] }];

/** Runde Wand: erst Lehm auf Flechtwerk, ab Stufe 2 Bruchstein, dazu Pfosten, Tür und Fenster. */
function rundwand(h: Haus, nr: Nr): void {
  const st = STUFEN[nr], oben = MASS[nr].wand, g = GEBAELK[nr];
  if (nr === 1) {
    h.grund([[X - HALB, 3], [X - HALB, oben], [X + HALB, oben], [X + HALB, 3]], { f: (x, y) => stimme(LEHM, (fbm(x / 12, y / 9, 3, 4) - 0.5) * 2 - Math.max(0, (y + 16) / 26)), rund: 10, ao: 0.5, aoR: 6 }).zylinder(() => X, () => HALB);
    for (let i = -4; i <= 4; i++) balken(h, [X + Math.sin(i * 0.36) * HALB, 2], [X + Math.sin(i * 0.36) * HALB, oben], i % 2 ? 1.5 : 2.2, 20 + i, { ton: g });
  } else {
    wand(h, { x0: X - HALB, x1: X + HALB, oben, unten: 4, stoff: { ...st, moosig: nr < 4 ? 0.6 : 0.2 }, seed: 60 + nr, anlauf: 3, rund: true, dicht: 0.85 });
    if (nr > 2) h.form(glied([[X - HALB - 1, oben + 13, 1.8], [X, oben + 18, 2], [X + HALB + 1, oben + 13, 1.8]]), { f: stimme(st.zier, 0.1), rund: 1.6, glanz: st.zierGlanz, ao: 0.5, aoR: 2 });
  }
  for (const [i, x] of [X - 29, X + 26].entries()) {
    if (i === 0) fenster(h, { x, y: -14, w: 5.5, h: 17, art: 'rund', stoff: st, rahmen: g });
    else spirale(h, { x, y: -17, r: 8.5, f: WAID, d: 1.1 });
  }
  tuer(h, { x: X, y: 1, w: 12.5, h: 41, art: nr > 3 ? 'spitz' : 'rund', stoff: st, seed: 71, rahmen: nr === 1 ? g : undefined });
  for (const q of [-1, 1]) balken(h, [X + q * 17, 3], [X + q * 16, oben], 2.9, 75 + q, { ton: g });
}

/** Geflochtenes Band rund ums Dach in Höhe v. */
function dachband(h: Haus, d: Dachform, v: number, t: Ton, dick: number, glanz: number): void {
  const p = Array.from({ length: 15 }, (_w, i): Gl => [...d.ort(-1 + (2 * i) / 14, v), dick]);
  h.form(glied(p, 3), { f: stimme(t, -0.1), rund: dick, glanz, ao: 0.55, aoR: 3 });
  for (let i = 0; i < 26; i++) {
    const u = -0.97 + (1.94 * i) / 25, [x, y] = d.ort(u, v), s = Math.max(0.15, Math.cos((u * Math.PI) / 2));
    h.strich([[x - 1.8 * s, y - dick, 0.6], [x + 1.8 * s, y + dick, 0.6]], stimme(t, i % 2 ? 0.8 : -0.8), { glanz, a: 0.85 });
  }
}

/** Zickzack aus Weidenruten, die das Stroh halten. */
function ruten(h: Haus, d: Dachform, v0: number, v1: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const u0 = -0.96 + (1.92 * i) / n, u1 = u0 + 1.92 / n, um = (u0 + u1) / 2;
    h.strich([[...d.ort(u0, v1), 0.7], [...d.ort(um, v0), 0.75], [...d.ort(u1, v1), 0.7]], mix3(SEIL_D, HOLZ.g, 0.4), { ao: 0.4, aoR: 1.4 });
  }
}

/** Strohkegel mit Schopf; ab Stufe 3 mit Bändern in Kupfer, Eisen oder Gold. */
function strohdach(h: Haus, nr: Nr): void {
  const m = MASS[nr], traufe = m.wand + 6, st: Stoff = { ...STUFEN[1], dach: m.stroh, moosig: [0.7, 0.5, 0.3, 0.2, 0][nr - 1] }, z = STUFEN[nr].zier, glanz = STUFEN[nr].zierGlanz;
  h.dunkle([[X - HALB, m.wand + 4], [X + HALB, m.wand + 4], [X + HALB, m.wand + 18], [X - HALB, m.wand + 18]], 0.5, 6);
  const d = kegel({ x: X, y: traufe, r: m.r, h: traufe - m.first, schwung: 0.06 });
  decke(h, d, st, 12 + nr);
  if (nr >= 4) {
    const o = kegel({ x: X, y: m.first + 47, r: 36, h: 50, schwung: 0.1 });
    h.dunkle([[X - 34, m.first + 44], [X + 34, m.first + 44], [X + 36, m.first + 58], [X - 36, m.first + 58]], 0.5, 5);
    decke(h, o, st, 33);
    dachband(h, o, 0.84, z, 1.7, glanz);
  } else ruten(h, d, 0.3, 0.42, 9);
  if (nr > 1) dachband(h, d, 0.8, nr === 2 ? { g: SEIL, d: SEIL_D, h: hex('#dccaa4') } : z, 1.9, nr === 2 ? 0 : glanz);
  ruten(h, d, nr >= 4 ? 0.62 : 0.55, nr >= 4 ? 0.74 : 0.7, 13);
  schopf(h, nr);
}

/** Firstschopf: gebundene Garbe, darüber Hörner oder Metallspitze. */
function schopf(h: Haus, nr: Nr): void {
  const { first: y, stroh } = MASS[nr], r = zufall(80 + nr), z = nr < 3 ? HOLZ : nr === 5 ? GOLD : nr === 3 ? KUPFER : STUFEN[4].zier, gl = nr < 3 ? 0 : 0.6;
  for (let i = 0; i < 26; i++) { const u = r() * 2 - 1; h.strich([[X + u * 2.6, y - 1, 1.3], [X + u * 6, y + 9, 1.4], [X + u * 9.5, y + 18 + r() * 4, 0.4]], stimme(stroh, r() * 1.8 - 0.9), { ao: 0.3, aoR: 1.4 }); }
  for (let i = 0; i < 9; i++) { const u = r() * 2 - 1; h.strich([[X + u * 2, y + 1, 1.1], [X + u * 6, y - 8 - r() * 5, 0.3]], stimme(stroh, r() * 1.4 - 0.4), { ao: 0.3, aoR: 1.2 }); }
  h.strich([[X - 4, y + 1, 1.9], [X + 4, y + 1, 1.9]], nr < 3 ? SEIL : stimme(z, 0.2), { glanz: gl, ao: 0.4, aoR: 1.6 });
  if (nr > 2) for (const q of [-1, 1]) h.form(glied([[X, y - 1, 2], [X + q * 9, y - 8, 1.6], [X + q * 11, y - 16, 1.1], [X + q * 7, y - 20, 0.4]]), { f: stimme(z, 0.1), rund: 1.4, glanz: gl, ao: 0.4, aoR: 1.6 });
}

/** Kleiner Runenstein mit Spirale am Weg. */
function runenstein(h: Haus, x: number, hoch: number, nr: Nr): void {
  h.form(kurve([[x - 8, 3, 1], [x - 7, -hoch * 0.7], [x - 2, -hoch, 1], [x + 5, -hoch * 0.86, 1], [x + 8, 3, 1]]), { f: (u, v) => stimme(STEIN, (fbm(u / 6, v / 7, 3, 9) - 0.5) * 2.2 - 0.1), rund: 5, ao: 0.5, aoR: 4 });
  const f = nr === 5 ? hex('#8fe4f4') : WAID;
  spirale(h, { x: x - 0.5, y: -hoch * 0.55, r: 4.6, f, d: 0.9, licht: nr === 5 ? 0.9 : 0 });
}

/** Junge Bäume, Beete und Flechtzaun; Maße wie in der Baumschule. */
function pflanzung(h: Haus, nr: Nr): void {
  flechtzaun(h, 6, 114, 0, 14, 40);
  for (const [i, x] of [22, 54, 88].entries()) setzling(h, x, -4, 56 + nr * 7 + (i % 2) * 10, 30 + i, LAUB[i % 3], 0.155 + nr * 0.005);
  for (const [i, x] of [26, 58, 90].entries()) {
    for (const q of [-7, 0, 7]) kraut(h, x + q, -9, 12 + nr + (q ? 0 : 5), 50 + i * 3 + q, LAUB[(i + 1) % 3], i === 1 ? hex('#8c7ac0') : undefined);
    beet(h, x - 13, x + 13, 4, 11, 55 + i, nr >= 4 ? DUNKELHOLZ : HOLZ);
  }
}

export function rundhaus(nr: Nr): Haus {
  const h = new Haus(250, 170), st = STUFEN[nr], m = MASS[nr];
  pflanzung(h, nr);
  rundwand(h, nr);
  if (nr >= 4) wimpel(h, X, m.first - 2, 24, 22, 62, st);
  strohdach(h, nr);
  buendel(h, X - 36, m.wand + 19, 14, 91);
  laterne(h, -28, m.wand + 14, st, 'licht', { r: 64, k: 0.8, gross: 0.85 });
  eimer(h, -20, 4, 12, 60, [0.2, 0.36, 0.4]);
  if (nr >= 2) {
    balken(h, [110, 3], [110, -50 - nr], 1.9, 61, { ton: GEBAELK[nr] });
    balken(h, [112, -48 - nr], [100, -48 - nr], 1.6, 62, { ton: GEBAELK[nr] });
    laterne(h, 103, -46 - nr, st, 'licht2', { r: 60, k: 0.75, gross: 0.85 });
  }
  if (nr >= 3) runenstein(h, -2, 26 + nr, nr);
  if (nr === 5) kristalle(h, -112, 3, 20, 63, { n: 3 });
  fussgras(h, -112, 112, 40, 9);
  return h;
}

const NAMEN = ['stand', 'stand.s2', 'stand.s3', 'stand.s4', 'stand.s5'];
export const rundhausStueck: Stueck = {
  id: 'gebaeude-paper/rundhaus',
  bewegungen: Object.fromEntries(NAMEN.map((name, i) => {
    let h: Haus | undefined;
    const male = () => (h = rundhaus((i + 1) as Nr));
    return [name, { frames: 1, fps: 1, male: () => male().fertig(), punkte: () => (h ?? male()).punkte }];
  })),
};
