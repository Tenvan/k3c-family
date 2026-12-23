// Portal der Gegner, Wirbel: Pinselstriche bleiben an ihrem Platz und wechseln die Farbe, dadurch laufen die Arme nach innen. Die Farbe liegt
// in der Glut, darunter ein dunkler Grund. Runen und Steinkanten glühen mit; darum gehört der Wirbel im Spiel VOR die Steine.
import { Bild, fbm, glatt, hash2, hex, klemme, mix, mix3, reihe, skaliere, strich, zufall, type Bewegung, type Ebenen, type Stueck } from '../../core';
import { fertig, inUnits, still, stueck, type P2 } from './common';
import { Glut, puls } from './glow';
import { OEFFNUNG, portalsteine, RUNEN } from './portalStones';

const TAU = Math.PI * 2, REIHE = ['#150b22', '#341650', '#6a2a80', '#b54aa8', '#eda6de', '#fff0ff'].map(hex), MAGENTA = hex('#d43fcf'), ROSA = hex('#ff9be9');
const B = 276, HOCH = 342, FX = 138, FY = 309;
/** Der Wirbel ist weich: zwei Drittel der Dichte genügen, das spart im Grafikspeicher mehr als die Hälfte. */
const DICHTE = 2 / 3;

/** Zustand eines Bilds: t Lage in der Schleife, um Drehung der Arme, hell Hitze, weit und hoch Größe der Öffnung, wild Unruhe, rest der Runen. */
interface Lauf { t: number; um: number; hell: number; weit: number; hoch: number; wild: number; runen: number }
interface Zug { d: number; w: number; ton: number; l: number; b: number; kr: number; lage: number }

let zuege: Zug[] | null = null;
/** Alle Striche des Wirbels, einmal verteilt: breite unten, schmale helle oben. */
function striche(): Zug[] {
  if (zuege) return zuege;
  const r = zufall(13);
  zuege = [];
  for (const [lage, n] of [820, 820, 640].entries()) for (let i = 0; i < n; i++) {
    const d = Math.sqrt(r()), w = r() * TAU, ton = (fbm(Math.cos(w) * d * 4 + 9, Math.sin(w) * d * 6 + 9, 3, 9) - 0.5) * 0.55;
    zuege.push({ d, w, ton, l: (9 + 16 * d) * [1.2, 0.8, 0.55][lage] * (0.6 + r() * 0.8), b: [4.6, 2.5, 1.2][lage] * (0.6 + r() * 0.8), kr: 0.7 * r(), lage });
  }
  return zuege;
}

const saum = (w: number, q: Lauf) => 0.9 + 0.22 * (fbm(Math.cos(w) * 2 + 5, Math.sin(w) * 2 + 5, 3, 8) - 0.5) * 2 + (0.03 + 0.05 * q.wild) * Math.sin(w * 3 + TAU * q.t) + (0.02 + 0.045 * q.wild) * Math.sin(w * 5 - TAU * q.t * 2);
const punkt = (q: Lauf, w: number, d: number): P2 => [FX + OEFFNUNG.x + Math.cos(w) * d * OEFFNUNG.a * q.weit, FY + OEFFNUNG.y + Math.sin(w) * d * OEFFNUNG.h * q.hoch];
const laengs = (q: Lauf, w: number) => Math.atan2(Math.cos(w) * OEFFNUNG.h * q.hoch, -Math.sin(w) * OEFFNUNG.a * q.weit);

/** Wirbel als deckendes Farbbild, wie er nachts aussieht. */
function wirbelbild(q: Lauf): Bild {
  const m = new Bild(B, HOCH), A = OEFFNUNG.a * q.weit, H = OEFFNUNG.h * q.hoch, gr = Math.min(1, Math.sqrt(q.weit * q.hoch) + 0.15);
  if (A < 1.5) return m;
  for (let y = 0; y < HOCH; y++) for (let x = 0; x < B; x++) {
    const u = (x + 0.5 - FX - OEFFNUNG.x) / A, v = (y + 0.5 - FY - OEFFNUNG.y) / H, k = Math.abs(u) < 1.4 && Math.abs(v) < 1.4 ? saum(Math.atan2(v, u), q) - Math.hypot(u, v) : -1;
    if (k > 0) m.punkt(x, y, REIHE[1], klemme(k * A * 0.25));
  }
  for (const [i, s] of striche().entries()) {
    if (s.d > saum(s.w, q) - 0.02) continue;
    const [x, y] = punkt(q, s.w, s.d), arm = 0.5 + 0.5 * Math.sin(s.w * 2 - s.d * 6.5 + q.um + s.ton * 9);
    let h = 0.1 + arm * (0.5 + 0.12 * q.wild) * glatt(0.12, 0.45, s.d) + s.ton * 0.8 - glatt(0.8, 1, s.d) * 0.08 + q.hell;
    if (s.lage === 2 && h < 0.44) continue;
    if (s.lage === 2) h += 0.14;
    strich(m, x, y, laengs(q, s.w) + 0.42, s.l * gr, s.b * gr, reihe(REIHE, klemme(h)), 0.75 * (s.lage === 2 ? glatt(0.56, 0.66, h) : 1), i, { kr: s.kr, sperre: true, trocken: 0.7 });
  }
  for (let i = 0; i < 40 * q.weit; i++) {
    const w = hash2(i, 51) * TAU, [x, y] = punkt(q, w, 0.05 + hash2(i, 52) * 0.15);
    strich(m, x, y, w + 1.5, 10 * gr, 5 * gr, REIHE[0], 0.5, i, { sperre: true });
  }
  fransen(m, q);
  return m;
}

/** Fransen am Rand; bei Unruhe schlagen sie als Zungen hinaus. */
function fransen(m: Bild, q: Lauf): void {
  for (let i = 0; i < 90; i++) {
    const w = hash2(i, 53) * TAU, [x, y] = punkt(q, w, saum(w, q)), zuck = 0.5 + 0.5 * Math.sin(TAU * (q.t * (1 + (i % 2)) + hash2(i, 57)));
    if (y > FY + 2) continue;
    const l = (6 + hash2(i, 55) * 15) * (1 + q.wild * zuck * 1.1), f = reihe(REIHE, klemme(0.42 + 0.36 * zuck + q.hell));
    strich(m, x, y, laengs(q, w) + (hash2(i, 54) - 0.7) * (0.9 + q.wild * 0.6), l, 1.2 + hash2(i, 56) * 1.8, f, 0.7, i, { kr: 0.6 });
  }
}

let steine: { deckung: Bild; normal: Bild } | null = null;
/** Deckung und Normalen der Steine in Spielgröße: Der Wirbel liegt dahinter, sein Licht auf den Kanten davor. */
function steinbild(): { deckung: Bild; normal: Bild } {
  if (steine) return steine;
  const b = portalsteine(1.5), d = new Bild(b.w, b.h), n = new Bild(b.w, b.h);
  for (let i = 0; i < b.a.length; i++) {
    d.d[i * 4 + 3] = b.a[i];
    n.d.set([b.nx[i], b.ny[i], b.lk[i], b.a[i]], i * 4);
  }
  steine = { deckung: skaliere(d, B, HOCH), normal: skaliere(n, B, HOCH) };
  return steine;
}

/** Violettes Licht des Wirbels auf den zugewandten Steinflächen. */
function steinlicht(e: Ebenen, q: Lauf): void {
  const { normal } = steinbild(), g = e.glut!, kraft = (0.34 + q.hell * 0.9) * Math.min(1, q.weit * 1.4);
  if (kraft <= 0.01) return;
  for (let y = 0; y < HOCH; y++) for (let x = 0; x < B; x++) {
    const i = (y * B + x) * 4, a = normal.d[i + 3];
    if (a < 0.05) continue;
    const dx = FX + OEFFNUNG.x - x, dy = (FY + OEFFNUNG.y - y) * 0.55, r = Math.hypot(dx, dy) || 1, zu = glatt(0.1, 0.8, (normal.d[i] * dx + normal.d[i + 1] * dy) / r + 0.15);
    const k = kraft * zu * Math.exp(-(((r - 50) / 46) ** 2)) * normal.d[i + 2];
    for (let c = 0; c < 3; c++) g.d[i + c] += MAGENTA[c] * k;
  }
}

/** Runen glühen, ein Puls wandert von unten nach oben. */
function runenglut(g: Glut, q: Lauf): void {
  for (const [i, rune] of RUNEN.entries()) {
    const k = q.runen * (0.42 + 0.58 * puls(q.t, (i % 5) / 5 + 0.1, 0.22)) * (1 + 0.5 * q.wild);
    if (k <= 0.02) continue;
    for (const z of rune) {
      g.zug(z.map(([x, y]) => [x, y, 4.6]), (_t, rand) => [MAGENTA, 0.34 * k * (1 - rand) ** 1.6]);
      g.zug(z.map(([x, y]) => [x, y, 1.15]), (_t, rand) => [mix3([1, 0.86, 1], ROSA, rand), 0.95 * k * (1 - 0.5 * rand)]);
    }
  }
}

/** Glutflocken, die auf die Öffnung zutreiben und darin vergehen. */
function flocken(g: Glut, q: Lauf, n: number): void {
  for (let i = 0; i < n; i++) {
    const p = (q.t * (1 + (i % 2)) + hash2(i, 71)) % 1, w = hash2(i, 72) * TAU + p * 1.6, d = mix(1.1 + hash2(i, 73) * 0.75, 0.55, p * p), k = glatt(0, 0.15, p) * glatt(1, 0.75, p);
    const x = klemme(OEFFNUNG.x + Math.cos(w) * d * OEFFNUNG.a, -118, 118), y = OEFFNUNG.y + Math.sin(w) * d * OEFFNUNG.h;
    if (y < 2 && y > -298) g.strich(x, y, w + 1.2, 1.4 + hash2(i, 74) * 2.6, 1, ROSA, 0.95 * k * q.runen, i, { form: 2, var: 0 });
  }
}

/** Entladungen: gezackte Lichtfäden vom Rand zu den Steinen, springen alle zwei Bilder. */
function blitze(g: Glut, q: Lauf, bild: number): void {
  const n = q.wild > 0.5 ? 3 : 0, takt = Math.floor(bild / 2);
  for (let i = 0; i < n; i++) {
    const s = takt * 7 + i, seite = i % 2 ? 1 : -1, y0 = -40 - hash2(s, 81) * 190, y1 = y0 - 20 + hash2(s, 82) * 40, p: [number, number, number][] = [];
    for (let k = 0; k <= 7; k++) p.push([seite * mix(OEFFNUNG.a * 0.5, 92, k / 7), mix(y0, y1, k / 7) + (hash2(s, 90 + k) - 0.5) * 17, 0.9 * (1 - k / 9)]);
    const k = (bild % 2 ? 0.5 : 1) * q.wild;
    g.zug(p.map(([x, y]) => [x, y, 4]), (_t, rand) => [MAGENTA, 0.3 * k * (1 - rand) ** 2]);
    g.zug(p, (t) => [mix3([1, 0.92, 1], ROSA, t), k]);
  }
}

function bild(q: Lauf, nummer = 0, funken = 46): Ebenen {
  const m = wirbelbild(q), { deckung } = steinbild(), farbe = new Bild(B, HOCH), e: Ebenen = { farbe, fx: FX, fy: FY }, g = new Glut(e);
  for (let i = 0; i < m.d.length; i += 4) {
    const frei = 1 - klemme(deckung.d[i + 3]), a = klemme(m.d[i + 3]) * frei;
    if (a <= 0) continue;
    for (let c = 0; c < 3; c++) {
      farbe.d[i + c] = Math.min(m.d[i + c], 1) * 0.12 * frei;
      g.bild.d[i + c] = m.d[i + c] * 0.94 * frei;
    }
    farbe.d[i + 3] = a;
  }
  g.schein(OEFFNUNG.x, OEFFNUNG.y, 128, MAGENTA, 0.12 + q.hell * 0.5 * q.weit, 1.8);
  steinlicht(e, q);
  runenglut(g, q);
  flocken(g, q, funken);
  blitze(g, q, nummer);
  return e;
}

const idle = (i: number, n: number) => bild({ t: i / n, um: (TAU * i) / n, hell: 0.02, weit: 1, hoch: 1, wild: 0, runen: 0.8 }, i);
const offen = (i: number, n: number) => bild({ t: i / n, um: (TAU * 2 * i) / n, hell: 0.09 + 0.05 * Math.sin((TAU * 2 * i) / n), weit: 1.05, hoch: 1.03, wild: 1, runen: 1.15 }, i, 80);

/** Das Portal erlischt: Aufflammen, der Wirbel stürzt zu einem Spalt zusammen, ein letzter Blitz, verglühende Flocken. */
function bruch(i: number, n: number): Ebenen {
  const s = i / (n - 1), zu = glatt(0.16, 0.72, s), flacker = hash2(i, 5) > 0.35 ? 1 : 0.25, weit = s > 0.78 ? 0 : 1.05 * (1 - zu) ** 1.3 + 0.05 * (1 - glatt(0.66, 0.78, s));
  const q: Lauf = { t: s, um: TAU * 3.4 * s ** 1.6, hell: 0.34 * glatt(0, 0.14, s) * (1 - 0.35 * zu), weit, hoch: 1.03 * (1 - 0.85 * glatt(0.52, 0.8, s)), wild: s < 0.7 ? 1 : 0, runen: (1 - glatt(0.45, 0.9, s)) * flacker };
  const e = bild(q, i, Math.round(80 * (1 - s))), g = new Glut(e), blitz = Math.exp(-(((s - 0.818) / 0.05) ** 2));
  g.schein(OEFFNUNG.x, OEFFNUNG.y, 124, ROSA, 0.75 * blitz, 1.9);
  for (let k = 0; k < 46 && blitz > 0.05; k++) {
    const w = (k / 46) * TAU + hash2(k, 64), l = (18 + 44 * hash2(k, 65) ** 2) * blitz, d = 6 + l * 0.9;
    g.strich(OEFFNUNG.x + Math.cos(w) * d, OEFFNUNG.y + Math.sin(w) * d * 1.25, Math.atan2(Math.sin(w) * 1.25, Math.cos(w)), l, 1.4 + 2.4 * hash2(k, 66), mix3([1, 0.94, 1], ROSA, hash2(k, 67)), 0.75 * blitz, k, { trocken: 0.7 });
  }
  if (s > 0.8) for (let k = 0; k < 60; k++) {
    const u = (s - 0.8) / 0.2, w = hash2(k, 61) * TAU, d = (16 + 92 * hash2(k, 62)) * (1 - (1 - u) ** 2), x = OEFFNUNG.x + Math.cos(w) * d, y = OEFFNUNG.y + Math.sin(w) * d * 1.2 + 60 * u * u;
    if (y < 4 && Math.abs(x) < 120) g.strich(x, y, w + u, 3.4 * (1 - 0.5 * u), 1.1, mix3([1, 0.9, 1], MAGENTA, u), (1 - u) * 1.05, k, { form: 2, var: 0 });
  }
  return e;
}

/** Verkleinert ein fertiges Bild auf die Dichte des Wirbels; ohne Normalen, sein dunkler Grund fängt kein Licht. */
function klein(e: Ebenen): Ebenen {
  const m = (b: Bild) => skaliere(b, B * DICHTE, HOCH * DICHTE);
  return { farbe: m(e.farbe), glut: m(e.glut!), fx: FX * DICHTE, fy: FY * DICHTE };
}

const licht = () => inUnits({ licht: [OEFFNUNG.x, OEFFNUNG.y] }), lauf = (fps: number, male: Bewegung['male']): Bewegung => ({ frames: 12, fps, male: (i, n) => klein(male(i, n)), punkte: licht });
export const portal: Stueck[] = [
  stueck('objekte/portal', { idle: still(() => fertig(portalsteine(3)), { licht: [OEFFNUNG.x, OEFFNUNG.y] }) }),
  stueck('objekte/portal-wirbel', { idle: lauf(8, idle), offen: lauf(11, offen), bruch: lauf(10, bruch) }, DICHTE),
];
