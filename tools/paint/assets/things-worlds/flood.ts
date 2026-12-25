// Flut: Der Fluss tritt über die Ufer. Alle Blätter sind farblos (Grauwerte), das Spiel färbt sie je Stelle und Stunde wie den Fluss (world/painted/flood.rs).
// Bezugslinie y = 0 ist überall die Wasserlinie: `vorn` ist der seichte Streifen dahinter am Ufer der Wiese, `hinten` der Schaumsaum darauf. Vor den Figuren
// steigt der Fluss selbst (Shader), dafür braucht es kein Blatt.
import { Bild, glatt, hash2, klemme, MASSSTAB, mix, ringfbm, strich, zufall, type Ebenen, type RGB, type Strichart, type Stueck } from '../../core';

const B = 512, OBEN = 8, TIEF = 72, TAU = Math.PI * 2;
/** Mittlerer Ton der Fläche: Das Spiel teilt seine Farbe durch diesen Wert (`TONE`), hellere Striche haben so noch Platz nach oben. */
export const TON = 0.62;
const grau = (v: number): RGB => { const k = klemme(v); return [k, k, k]; };

/** Strich, der in x umläuft. */
function umlauf(m: Bild, x: number, y: number, win: number, l: number, b: number, f: RGB, a: number, seed: number, o: Strichart = {}): void {
  for (const d of [0, B, -B]) if (x + d + l > -2 && x + d - l < B + 2) strich(m, x + d, y, win, l, b, f, a, seed, o);
}

/** Deckung `v` Punkte unter der Wasserlinie: an der Linie durchsichtig, gleich darunter satt, unten franst sie in Zeilen aus. */
function decke(x: number, v: number): number {
  const zeile = ringfbm(x, v, B, 46, 5, 3, 21) - 0.5, rand = ringfbm(x, v, B, 60, 9, 3, 22) - 0.5;
  return klemme(mix(0.5, 0.96, glatt(1, 14, v + rand * 8)) * glatt(-1.5, 2.5, v + rand * 5) * glatt(TIEF, TIEF - 12, v + zeile * 12));
}

/** Wasserfläche: liegende Striche, die nach unten (zum Betrachter hin) länger und breiter werden. */
function flaeche(): Ebenen {
  const m = new Bild(B, OBEN + TIEF), r = zufall(3);
  m.fuelle((x, y) => { const t = (y - OBEN) / TIEF; return [...grau(TON + (ringfbm(x, y, B, 90, 12, 4, 7) - 0.5) * 0.34 - 0.04 * t), 1]; });
  for (let i = 0; i < 420; i++) {
    const y = r() * (OBEN + TIEF), t = klemme((y - OBEN) / TIEF), x = r() * B, feld = ringfbm(x, y, B, 70, 16, 3, 9) - 0.5;
    umlauf(m, x, y, (r() - 0.5) * 0.05, (7 + r() * 20) * (0.7 + t), (0.7 + r() * 1.3) * (0.7 + 0.9 * t), grau(TON + feld * 0.7 + (r() - 0.5) * 0.24), 0.6, i, { trocken: 0.8, kr: (r() - 0.5) * 0.25, var: 0.06 });
  }
  for (let y = 0; y < m.h; y++) for (let x = 0; x < B; x++) { const a = decke(x, y + 0.5 - OBEN), i = (y * B + x) * 4; for (let c = 0; c < 4; c++) m.d[i + c] *= a; }
  return { farbe: m, fx: 0, fy: OBEN };
}

const SAUM = 14;
/** Ufersaum: über der Linie nasser, dunkler Grund, auf ihr ein lückiger Schaumfaden, darunter Reste früherer Wellen. */
function saum(): Ebenen {
  const m = new Bild(B, 36), r = zufall(29), lage = (x: number) => SAUM + (ringfbm(x, 0, B, 34, 9, 3, 41) - 0.5) * 9;
  for (let y = 0; y < SAUM + 6; y++) for (let x = 0; x < B; x++) { const v = lage(x) - y, a = 0.24 * glatt(8, 1, v) * glatt(-5, 0, v); if (a > 0) m.punkt(x, y, [0, 0, 0], a); }
  for (let x = 0; x < B; x += 2.5) {
    const dicht = glatt(0.42, 0.68, ringfbm(x, 3, B, 44, 9, 4, 43));
    umlauf(m, x, lage(x) + 0.5, (lage(x + 2) - lage(x - 2)) / 4, 3.4, 0.5 + 1.2 * dicht, grau(0.86 + 0.14 * r()), 0.08 + 0.82 * dicht, x, { trocken: 0.5 });
  }
  for (let i = 0; i < 150; i++) {
    const x = r() * B, k = r(), y = lage(x) + 2 + k * 17, n = glatt(0.45, 0.65, ringfbm(x, y, B, 50, 14, 2, 47));
    umlauf(m, x, y, (r() - 0.5) * 0.3, 2 + r() * 7, 0.5 + r() * 0.8, grau(0.9), 0.7 * n * (1 - k), i, { form: r() < 0.4 ? 2 : 1, var: 0 });
  }
  return { farbe: m, fx: 0, fy: SAUM };
}

const RW = 112, RH = 40, RX = 56, RY = 15;
/** Kräuseln um ein Bein: zwei Ringe laufen aus, vorn liegt ein heller Kragen. Die hintere Hälfte bleibt schwach, dort steht das Bein davor. */
function ringe(i: number, n: number): Ebenen {
  const m = new Bild(RW, RH), t = i / n;
  for (const phase of [0, 0.5]) {
    const p = (t + phase) % 1, rx = 11 + 40 * p, ry = 3 + 12 * p, a = glatt(0, 0.12, p) * (1 - p) ** 1.3;
    for (let k = 0; k < 72; k++) {
      const w = (k / 72) * TAU, vorn = 0.5 + 0.5 * Math.sin(w), luecke = glatt(0.25, 0.6, hash2(k >> 2, Math.round(phase * 4), 5));
      strich(m, RX + Math.cos(w) * rx, RY + Math.sin(w) * ry, Math.atan2(Math.cos(w) * ry, -Math.sin(w) * rx), 3.2 + 2 * p, 0.6 + 0.6 * vorn, grau(0.92), a * luecke * mix(0.2, 0.95, vorn), k, { form: 1, var: 0 });
    }
  }
  for (let k = 0; k < 26; k++) {
    const w = (k / 25) * Math.PI, zittern = Math.sin(TAU * (t + hash2(k, 3)));
    strich(m, RX + Math.cos(w) * (9 + zittern), RY + 0.5 + Math.sin(w) * 3.2, 0, 2 + 1.6 * hash2(k, 4), 0.8 + 0.5 * hash2(k, 6), grau(1), 0.72, k, { form: 2, var: 0 });
  }
  return { farbe: m, fx: RX, fy: RY };
}

const SW = 100, SH = 58, SX = 50, SY = 46;
/** Spritzer beim Gehen: Tropfen in Wurfbahn nach beiden Seiten, unten aufgewühlter Schaum. */
function spritzer(i: number, n: number): Ebenen {
  const m = new Bild(SW, SH), t = i / n;
  for (let k = 0; k < 64; k++) {
    const p = (t + (k % 2) / 2 + hash2(k, 1) * 0.22) % 1, vx = (hash2(k, 2) - 0.5) * 74, vy = 26 + 58 * hash2(k, 3) ** 1.6, x = SX + (hash2(k, 4) - 0.5) * 16 + vx * p, y = SY - vy * p + 104 * p * p, a = glatt(0, 0.07, p) * glatt(0.95, 0.5, p);
    if (y > SY + 3) continue;
    strich(m, x, y, Math.atan2(-vy + 208 * p, vx), 1.1 + 2.3 * hash2(k, 5) * (1 - 0.5 * p), 0.6 + 0.9 * hash2(k, 6), grau(0.95), 0.92 * a, k, { form: 2, var: 0 });
  }
  for (let k = 0; k < 40; k++) {
    const w = (hash2(k, 11) - 0.5) * 2, puls = 0.6 + 0.4 * Math.sin(TAU * (t + hash2(k, 12)));
    strich(m, SX + w * 21, SY + (hash2(k, 13) - 0.4) * 6, 0, 2 + 4 * hash2(k, 14), 0.8 + 1.1 * hash2(k, 15), grau(0.96), 0.62 * puls * (1 - 0.7 * Math.abs(w)), k, { form: 2, var: 0.05 });
  }
  return { farbe: m, fx: SX, fy: SY };
}

const still = (male: () => Ebenen) => ({ frames: 1, fps: 1, male });
export const flut: Stueck[] = [
  { id: 'effekte/flut-welle', masstab: MASSSTAB, ring: true, bewegungen: { vorn: still(flaeche), hinten: still(saum) } },
  { id: 'effekte/flut-gischt', masstab: MASSSTAB, bewegungen: { idle: { frames: 12, fps: 9, male: ringe }, lauf: { frames: 10, fps: 14, male: spritzer } } },
];
