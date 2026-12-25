// Die Pagode von Sengoku: ersetzt den Wehrturm in allen fünf Stufen. Drei Geschosse, geschwungene Dächer, zinnoberrotes Holz und oben ein Wehrgang.
// Höhe und Fußpunkt der Schützen (`platz`) sind die des Turms (stronghold/towers.ts), damit Truppen und Geschosse unverändert passen.
import { fbm, glied, hex, klemme, kurve, MASSSTAB, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { banner } from '../shared/build/cloth';
import { druse, kristall } from '../shared/build/crystals';
import { fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { FENSTERLICHT, GOLD, HOLZ, KRISTALLLICHT, STEIN, stimme, STUFEN, type Stoff, type Ton } from '../shared/build/materials';
import { tuer } from '../shared/build/openings';
import { Bau } from '../shared/build/sheet';
import { balken } from '../shared/build/timber';
import { pagodendach, type Schwungdach } from './pagodaRoof';

export type Nr = 1 | 2 | 3 | 4 | 5;
const HOCH = 378;
const ton = (g: string, d: string, h: string): Ton => ({ g: hex(g), d: hex(d), h: hex(h) });
const ZINNOBER = ton('#a8432c', '#5c1f18', '#d8714a'), ROTHOLZ = ton('#7a3f2c', '#3f211b', '#a86a48'), PUTZ = ton('#d3c3a0', '#968463', '#ece1c4');

/** Dach, Zier und Fach je Stufe: Schindeln, graue Ziegel, Kupfer, Eisenschwarz, zuletzt Blau mit Gold. */
const ART: Record<Nr, { stoff: Stoff; holz: Ton; fach: Ton }> = {
  1: { stoff: { ...STUFEN[2], dach: ton('#6a5442', '#372a22', '#967b5e') }, holz: ROTHOLZ, fach: ton('#a08a66', '#66543c', '#c2ad86') },
  2: { stoff: { ...STUFEN[2], deckung: 'schiefer', dach: ton('#5d625f', '#343836', '#8d938c') }, holz: ZINNOBER, fach: PUTZ },
  3: { stoff: STUFEN[3], holz: ZINNOBER, fach: PUTZ },
  4: { stoff: { ...STUFEN[4], zier: GOLD, zierGlanz: 0.6, dach: ton('#3c4350', '#20252e', '#6c7685') }, holz: ton('#8c2f28', '#451517', '#c25a44'), fach: ton('#c4bca9', '#837b6c', '#e2dccb') },
  5: { stoff: STUFEN[5], holz: ton('#9c2f2c', '#4c161c', '#d2604a'), fach: ton('#dcdad0', '#98978f', '#f4f2e8') },
};
/** Boden des Wehrgangs und Fußpunkt der Schützen je Stufe, wie beim Turm. */
const GANG: Record<Nr, number> = { 1: -219, 2: -255, 3: -249, 4: -249, 5: -246 };
const PLATZ: Record<Nr, number> = { 1: -216, 2: -257, 3: -250, 4: -250, 5: -246 };
const SOCKEL = -16;
/** Halbe Breite der drei Geschosse und ihrer Dächer. */
const BREIT = [43, 37, 32], DACH = [77, 69];

const kalt = (nr: Nr): RGB => (nr === 5 ? KRISTALLLICHT : FENSTERLICHT);

/** Papierfenster mit Gitter; das Licht dahinter liegt weich auf dem Papier. */
function papierfenster(b: Bau, o: { x: number; y: number; w: number; h: number; holz: Ton; f: RGB; name?: string }): void {
  const { x, y, w, h, f } = o, p: [number, number][] = [[x - w, y], [x - w, y - h], [x + w, y - h], [x + w, y]];
  b.form(p, { f: (X, Y) => { const v = 0.4 + 0.25 * fbm(X / 6, Y / 9, 2, 5); return [f[0] * v, f[1] * v * 0.86, f[2] * v * 0.72]; }, rund: 1, ao: 0.6, aoR: 2.5, lk: 0.8 });
  b.leuchte((X, Y) => { const k = 0.3 + 0.62 * Math.exp(-(((X - x) / (w * 0.9)) ** 2) - ((Y - y + h * 0.42) / (h * 0.55)) ** 2); return [f[0] * k, f[1] * k, f[2] * k]; });
  const s = stimme(o.holz, -0.75), n = Math.max(2, Math.round(w / 2.6));
  for (let i = 0; i <= n; i++) b.strich([[x - w + (2 * w * i) / n, y, 0.6], [x - w + (2 * w * i) / n, y - h, 0.6]], s);
  for (const v of [0.03, 0.36, 0.68, 0.98]) b.strich([[x - w, y - h * v, 0.6], [x + w, y - h * v, 0.6]], s);
  if (o.name) b.licht(x, y - h * 0.5, 20 + h, 0.45, o.name, f);
}

/** Kragwerk unter Dach oder Wehrgang: gestufte Holzklötze in Rot mit hellen Köpfen. */
function kragwerk(b: Bau, halb: number, y: number, n: number, holz: Ton, zier: Ton, glanz: number): void {
  for (let i = 0; i < n; i++) {
    const x = -halb + (2 * halb * i) / (n - 1), q = x / halb;
    b.form(kurve([[x - 2.4, y + 8, 1], [x - 5 + q * 2, y, 1], [x + 5 + q * 2, y, 1], [x + 2.4, y + 8, 1]]), { f: stimme(holz, -0.3), rund: 2, ao: 0.5, aoR: 2.4, lk: 0.8 });
    b.strich([[x - 4.6 + q * 2, y + 0.6, 1.2], [x + 4.6 + q * 2, y + 0.6, 1.2]], stimme(zier, 0.2), { glanz });
  }
}

/** Ein Geschoss: helles Fach zwischen roten Pfosten, Fenster in den Feldern. */
function geschoss(b: Bau, i: number, unten: number, oben: number, nr: Nr): void {
  const { stoff, holz, fach } = ART[nr], w = BREIT[i], h = unten - oben, s = 10 * nr + i;
  b.form([[-w, unten], [-w, oben], [w, oben], [w, unten]], { f: (x, y) => stimme(fach, (fbm(x / 11 + s, y / 8, 3, s) - 0.5) * 1.7 - 0.55 * klemme((y - unten + 14) / 14)), rund: 2, ao: 0.5, aoR: 5, win: 1.5 });
  const f = kalt(nr), hoch = Math.min(26, h * 0.52), fy = unten - (h - hoch) * 0.5 + 1;
  if (i === 0) tuer(b, { x: 0, y: unten, w: 11, h: Math.min(38, h * 0.76), art: 'eckig', stoff, seed: 31, rahmen: holz, holz: { ...HOLZ, g: holz.d } });
  else papierfenster(b, { x: 0, y: fy, w: 9, h: hoch, holz, f, name: nr === 5 ? `kristall${i + 1}` : i === 2 ? 'fenster' : 'fenster2' });
  for (const q of [-1, 1]) papierfenster(b, { x: q * w * 0.66, y: fy, w: w * 0.17, h: hoch * 0.86, holz, f });
  for (const [k, u] of [-1, -0.38, 0.38, 1].entries()) balken(b, [u * w, unten + 1], [u * w, oben - 1], 2.7, s * 7 + k, { ton: holz });
  balken(b, [-w - 3, oben + 4], [w + 3, oben + 4], 2.5, s + 3, { ton: holz });
  balken(b, [-w - 3, unten - 2], [w + 3, unten - 2], 2.7, s + 5, { ton: holz });
  if (nr > 2) for (const u of [-1, -0.38, 0.38, 1]) b.strich([[u * w - 2.8, unten - 8, 1.2], [u * w + 2.8, unten - 8, 1.2]], stimme(stoff.zier, 0.3), { glanz: stoff.zierGlanz });
}

/** Geländer mit gekreuzten Feldern und Kugelpfosten; steht vor den Schützen. */
function gelaender(b: Bau, nr: Nr): void {
  const { stoff, holz } = ART[nr], g = GANG[nr], w = nr === 1 ? 72 : 62, n = 6, oben = g - 27, z = nr > 2 ? stoff.zier : ART[nr].fach, gl = nr > 2 ? stoff.zierGlanz : 0;
  b.form([[-w + 2, g - 1], [-w + 2, g - 20], [w - 2, g - 20], [w - 2, g - 1]], { f: (x, y) => stimme(holz, -0.7 + (fbm(x / 4, y / 20, 2, 8) - 0.5)), rund: 2, lk: 0.7, ao: 0.4, aoR: 3 });
  for (let i = 0; i < n; i++) {
    const a = -w + 3 + ((2 * w - 6) * i) / n, e = a + (2 * w - 6) / n;
    b.strich([[a, g - 3, 1.2], [e, g - 18.5, 1.2]], stimme(holz, 0.35), { ao: 0.5, aoR: 1.6 }).strich([[a, g - 18.5, 1.2], [e, g - 3, 1.2]], stimme(holz, 0.1), { ao: 0.5, aoR: 1.6 });
  }
  balken(b, [-w - 2, g - 20], [w + 2, g - 20], 1.9, 71, { ton: holz });
  for (let i = 0; i <= n; i++) {
    const x = -w + 1 + ((2 * w - 2) * i) / n;
    balken(b, [x, g + 1], [x, oben - 1], 2.1, 80 + i, { ton: holz });
    b.form(kurve([[x - 2.6, oben - 1], [x - 1.8, oben - 5], [x, oben - 8, 1], [x + 1.8, oben - 5], [x + 2.6, oben - 1]]), { f: stimme(z, 0.2), rund: 2, glanz: gl, ao: 0.4, aoR: 1.6 });
  }
  balken(b, [-w - 5, oben], [w + 5, oben], 2.2, 72, { ton: holz });
  balken(b, [-w - 4, g + 1.5], [w + 4, g + 1.5], 3.4, 73, { ton: holz, ao: 0.6 });
  if (nr > 2) for (let i = -3; i <= 3; i++) b.strich([[i * 19 - 1.6, g + 1.4, 1.7], [i * 19 + 1.6, g + 1.4, 1.7]], stimme(stoff.zier, 0.4), { glanz: 0.6 });
  if (nr === 1) feuerbecken(b, 6, g - 21);
}

/** Bronzebecken am Geländer der ersten Stufe: Das Spiel setzt am Merkpunkt `flamme` das Feuer. */
function feuerbecken(b: Bau, x: number, y: number): void {
  b.form(kurve([[x - 6, y + 1, 1], [x - 9.5, y - 12, 1], [x, y - 14], [x + 9.5, y - 12, 1], [x + 6, y + 1, 1]]), { f: stimme(GOLD, -0.75), rund: 3, glanz: 0.5, ao: 0.5, aoR: 3 });
  b.strich([[x - 10, y - 12, 1.4], [x, y - 10.8, 1.5], [x + 10, y - 12, 1.4]], stimme(GOLD, 0), { glanz: 0.6 });
}

/** Rote Papierlaterne an der Traufe. */
export function papierlaterne(b: Bau, x: number, y: number, s: number, f: RGB = [1, 0.44, 0.16]): void {
  b.strich([[x, y - 5 * s, 0.6], [x, y, 0.6]], hex('#2a1c16'));
  b.form(kurve([[x - 3 * s, y], [x - 5.6 * s, y + 5 * s], [x - 5.2 * s, y + 9 * s], [x - 3 * s, y + 13 * s], [x + 3 * s, y + 13 * s], [x + 5.2 * s, y + 9 * s], [x + 5.6 * s, y + 5 * s], [x + 3 * s, y]]), { f: mix3([0.72, 0.2, 0.12], f, 0.2), rund: 4 * s, ao: 0.4, aoR: 2 });
  b.leuchte((X, Y) => { const k = 0.18 + 0.75 * Math.exp(-(((X - x) / (4 * s)) ** 2) - ((Y - y - 7.4 * s) / (4.5 * s)) ** 2); return [f[0] * k, f[1] * k, f[2] * k]; });
  for (const v of [3, 6.5, 10]) b.strich([[x - 5.2 * s, y + v * s, 0.35], [x, y + (v + 0.7) * s, 0.4], [x + 5.2 * s, y + v * s, 0.35]], hex('#6a1c14'), { a: 0.7 });
  for (const v of [0, 13]) b.strich([[x - 3 * s, y + v * s, 1.1 * s], [x + 3 * s, y + v * s, 1.1 * s]], hex('#2a1c16'));
  b.strich([[x, y + 14 * s, 0.7], [x + 0.6, y + 19 * s, 0.4]], hex('#b8332a'));
  b.licht(x, y + 7 * s, 26 * s, 0.4, undefined, f);
}

/** Bronzespitze mit neun Ringen; in der letzten Stufe trägt sie einen Kristall. */
function spitze(b: Bau, y: number, nr: Nr): void {
  const top = -HOCH + 2, t = nr === 1 ? HOLZ : nr === 2 ? { ...GOLD, g: hex('#8f6c3c'), h: hex('#c59a5c') } : GOLD, gl = nr === 1 ? 0 : 0.6, h = y - top;
  b.form(kurve([[-9, y + 3, 1], [-6, y - 4], [0, y - 7], [6, y - 4], [9, y + 3, 1]]), { f: stimme(t, -0.1), rund: 3, glanz: gl, ao: 0.4, aoR: 2 });
  b.form(glied([[0, y - 4, 1.7], [0, y - h * 0.7, 1.1], [0, nr === 5 ? y - h * 0.72 : top, 0.4]]), { f: stimme(t, 0), rund: 1.2, glanz: gl });
  const n = nr === 1 ? 2 : 5;
  for (let i = 0; i < n; i++) {
    const v = y - 8 - (h * 0.46 * i) / n, r = 5.6 - i * 0.7;
    b.form(glied([[-r, v - 0.6, 1.1], [0, v + 0.6, 1.4], [r, v - 0.6, 1.1]]), { f: stimme(t, 0.35), rund: 1.2, glanz: gl, ao: 0.4, aoR: 1.4 });
  }
  if (nr === 5) kristall(b, { x: 0, y: y - h * 0.5, h: h * 0.44, b: 5.4, seed: 5, k: 1.2 });
}

/** Offene Wachstube über dem Wehrgang und das oberste Dach. */
function wachstube(b: Bau, nr: Nr): void {
  const { stoff, holz } = ART[nr], g = GANG[nr], traufe = nr === 1 ? -288 : -306, w = nr === 1 ? 44 : 38, first = nr === 1 ? -338 : -347;
  b.form([[-w + 6, g], [-w + 6, traufe], [w - 6, traufe], [w - 6, g]], { f: stimme(holz, -1), rund: 4, lk: 0.35 });
  b.leuchte((x, y) => { const k = 0.2 * Math.exp(-((x / 20) ** 2) - ((y - traufe - 12) / 20) ** 2); const f = kalt(nr); return [f[0] * k, f[1] * k, f[2] * k]; });
  for (const [i, u] of [-1, -0.4, 0.4, 1].entries()) balken(b, [u * w, g], [u * w, traufe - 4], 2.6, 200 + i, { ton: holz });
  kragwerk(b, w, traufe - 3, 6, holz, nr > 2 ? stoff.zier : ART[nr].fach, nr > 2 ? 0.5 : 0);
  pagodendach(b, { x: 0, y: traufe, h: traufe - first, oben: 13, unten: 68, ecke: 11 }, stoff, { wand: w, holz, seed: 60 + nr });
  spitze(b, first, nr);
  b.licht(nr === 1 ? 6 : 0, g - 40, 74, nr === 5 ? 0.35 : 0.5, undefined, nr === 5 ? KRISTALLLICHT : [1, 0.6, 0.27]);
  if (nr === 5) b.licht(0, first - 22, 90, 0.6, 'kristall', [0.4, 0.85, 1]);
}

/** Steinsockel mit Treppe, auf dem die Pagode steht. */
function sockel(b: Bau, nr: Nr): void {
  const s = { ...(nr === 1 ? STUFEN[2] : STUFEN[nr]), mauer: nr === 1 ? STEIN : STUFEN[nr].mauer, moosig: nr < 3 ? 0.6 : 0.3 };
  wand(b, { x0: -56, x1: 56, oben: SOCKEL + 3, unten: 4, stoff: s, seed: 90 + nr, anlauf: 5, reihe: 9, dicht: 0.9 });
  b.form(glied([[-59, SOCKEL + 1, 3], [0, SOCKEL + 1.6, 3.2], [59, SOCKEL + 1, 3]]), { f: (x, y) => stimme(s.mauer, 0.3 + (fbm(x / 8, y / 4, 2, 3) - 0.5)), rund: 2.4, ao: 0.5, aoR: 3, win: 0 });
  for (let i = 0; i < 3; i++) b.form([[-17 - i * 2.5, -9 + i * 6], [-16 - i * 2.5, -14.5 + i * 6], [16 + i * 2.5, -14.5 + i * 6], [17 + i * 2.5, -9 + i * 6]], { f: (x, y) => stimme(s.mauer, 0.25 - i * 0.12 + (fbm(x / 6 + i * 9, y / 3, 2, 4) - 0.5)), rund: 1.8, ao: 0.5, aoR: 2.4 });
}

/** Lage von Geschoss `i` (0 = Erdgeschoss): Fuß, Oberkante, halbe Breite und das Dach darüber (das oberste trägt den Wehrgang). */
export function lageGeschoss(nr: Nr, i: number): { unten: number; oben: number; breit: number; dach: Schwungdach | null } {
  const g = GANG[nr], h = (SOCKEL - 9 - g) / 3, unten = SOCKEL - i * h - (i ? 3 : 0), oben = i === 2 ? g + 9 : unten - h * 0.66;
  return { unten, oben, breit: BREIT[i], dach: i === 2 ? null : { x: 0, y: oben - 1, h: h * 0.47, oben: BREIT[i + 1] + 4, unten: DACH[i], ecke: 12 } };
}

function pagode(nr: Nr): Ebenen {
  const b = new Bau(176, HOCH + 4, 10), { stoff, holz } = ART[nr], g = GANG[nr], h = (SOCKEL - 9 - g) / 3, zier = nr > 2 ? stoff.zier : ART[nr].fach, gl = nr > 2 ? 0.5 : 0;
  for (let i = 2; i >= 0; i--) {
    const { unten, oben, dach } = lageGeschoss(nr, i);
    geschoss(b, i, unten, oben, nr);
    if (!dach) continue;
    kragwerk(b, BREIT[i], oben - 5, 6, holz, zier, gl);
    pagodendach(b, dach, stoff, { wand: BREIT[i], holz, seed: 20 + nr * 3 + i });
  }
  wachstube(b, nr);
  kragwerk(b, 52, g + 3, 8, holz, zier, gl);
  gelaender(b, nr);
  if (nr > 2) for (const q of [-1, 1]) {
    papierlaterne(b, q * 58, SOCKEL - h * 0.62, 0.95, nr === 5 ? [1, 0.6, 0.24] : undefined);
    papierlaterne(b, q * 52, SOCKEL - h * 1.62, 0.8, nr === 5 ? [1, 0.6, 0.24] : undefined);
  }
  if (nr > 3) banner(b, { x: 0, y: g + 6, w: 9, h: 25, seed: nr });
  sockel(b, nr);
  if (nr === 5) { druse(b, -60, 5, 14, 34, 5, 31, 0.9); druse(b, 62, 5, 10, 24, 4, 37, 0.9); }
  fussgras(b, -64, 64, 34, 3 + nr);
  return b.fertig();
}

function brustwehr(nr: Nr): Ebenen {
  const b = new Bau(176, HOCH + 4, 10);
  gelaender(b, nr);
  return b.fertig();
}

/** Punkte wie beim Turm: Schützen, Feuerbecken, Fenster oder Kristalle. */
function merkpunkte(nr: Nr): Record<string, [number, number]> {
  const g = GANG[nr], h = (SOCKEL - 9 - g) / 3, p = (x: number, y: number): [number, number] => [x / MASSSTAB, y / MASSSTAB], mitte = (i: number) => SOCKEL - i * h - h * 0.4;
  if (nr === 5) return { platz: p(0, PLATZ[5]), kristall: p(0, -364), kristall2: p(0, mitte(1)), kristall3: p(0, mitte(2)) };
  return { platz: p(0, PLATZ[nr]), ...(nr === 1 ? { flamme: p(6, g - 34) } : {}), fenster: p(0, mitte(2)), fenster2: p(0, mitte(1)) };
}

const stand = (nr: Nr) => ({ frames: 1, fps: 1, punkte: () => merkpunkte(nr), male: () => pagode(nr) });
const brust = (nr: Nr) => ({ frames: 1, fps: 1, male: () => brustwehr(nr) });

export const pagodenturm: Stueck = { id: 'gebaeude-paper/pagode', bewegungen: { stand: stand(1), 'stand.s2': stand(2), 'stand.s3': stand(3), 'stand.s4': stand(4), 'stand.s5': stand(5), 'stand+brust': brust(1), 'stand.s2+brust': brust(2), 'stand.s3+brust': brust(3), 'stand.s4+brust': brust(4), 'stand.s5+brust': brust(5) } };

