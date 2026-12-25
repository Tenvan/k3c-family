// Das Schiff der Familie als Miniatur: derselbe Rumpf mit blauem Gang, Gold und dem weiß-blauen Segel mit Krone wie im Spiel, von schräg oben in acht Richtungen.
import { fbm, glatt, hex, klemme, mix, mix3, skaliere, type Bild, type Ebenen, type RGB } from '../../core';
import { BLAUTUCH, GOLDSTOFF, LICHT } from './buildings';
import { bestreiche } from './isle';
import { Szene, type Stoff, type V3 } from './mesh';
import { farbbild, sicht, wasserpunkt, type Fenster } from './render';

/** Halbe Länge und halbe Breite des Rumpfs. */
const L = 54, B = 15.5;
/** Halbe Breite an der Lage s (-1 Heck, 1 Bug), Reling und Deck darüber. */
const breite = (s: number) => B * (s < 0 ? mix(1, 0.74, s * s) : Math.sqrt(Math.max(0, 1 - s ** 2.6)));
const reling = (s: number) => 12.5 + 6 * Math.max(0, -s) ** 2 + 11 * Math.max(0, s) ** 2.2;

const PLANKE: [RGB, RGB] = [hex('#4d3626'), hex('#8a6748')], BLAU = hex('#3059a8'), GOLD = hex('#f2b74a');

/** Stoff in Schiffslage: dreht die Bildlage zurück, damit Planken und Segelbahnen mit dem Schiff fahren. */
const mitgedreht = (dreh: number, f: (x: number, y: number, z: number, n: V3) => { f: RGB; glut?: number }): Stoff => {
  const c = Math.cos(dreh), q = Math.sin(dreh);
  return ([x, y, z], n) => f(x * c - z * q, y, x * q + z * c, n);
};

function rumpfstoff(dreh: number): Stoff {
  return mitgedreht(dreh, (x, y, z) => {
    const s = klemme(x / L, -1, 1), v = y / reling(s), planke = Math.floor(v * 7), w = fbm(x / 14 + planke * 7, planke * 3.1, 2, 3);
    if (v > 0.6 && v < 0.86) return { f: mix3(BLAU, hex('#1d3a78'), fbm(x / 6, z / 6, 2, 5) * 0.6) };
    if (v > 0.52 && v < 0.92) return { f: GOLD };
    return { f: mix3(PLANKE[0], PLANKE[1], klemme(w * 1.3 - 0.2) * (((v * 7) % 1) < 0.16 ? 0.4 : 1)) };
  });
}
const deckstoff = (dreh: number): Stoff => mitgedreht(dreh, (x, _y, z) => ({ f: mix3(hex('#b3946b'), hex('#775b3e'), klemme((Math.abs(((z / 2.4) % 1)) < 0.2 ? 0.7 : 0) + fbm(x / 8, z / 2, 2, 4) * 0.6 - 0.1)) }));

/** Krone im blauen Rund: 0 nichts, 1 Rund, 2 Gold; (a, v) ab Segelmitte in Segelbreiten. */
function wappen(a: number, v: number): 0 | 1 | 2 {
  const r = Math.hypot(a, v);
  if (r > 0.25) return 0;
  if (r > 0.215) return 2;
  const zacke = 0.05 - 0.13 * Math.abs((((a + 0.15) / 0.1) % 1) - 0.5) * 2;
  return Math.abs(a) < 0.15 && v < 0.1 && v > -zacke - 0.06 ? 2 : 1;
}

function rumpf(s: Szene, dreh: number): void {
  s.stoff(rumpfstoff(dreh)).flaeche(40, 16, (u, v) => {
    const q = u * 2 - 1, w = (v - 0.5) * 2, b = breite(q), y = mix(-5, reling(q), Math.abs(w) ** 1.1), quer = Math.sign(w) * b * klemme(Math.abs(w) * 1.7) ** 0.6;
    return [q * L + (q > 0 ? 9 * q * q * Math.abs(w) : -5 * q * q * Math.abs(w)), y, -quer];
  });
  // Heckspiegel und Deck
  for (let i = 0; i < 6; i++) {
    const a = mix(-1, 1, i / 6) * breite(-1), b = mix(-1, 1, (i + 1) / 6) * breite(-1);
    s.vier([-L - 4, -4, a * 0.8], [-L - 5, reling(-1), a], [-L - 5, reling(-1), b], [-L - 4, -4, b * 0.8]);
  }
  s.stoff(deckstoff(dreh)).flaeche(24, 4, (u, v) => { const q = u * 2 - 1; return [q * L, reling(q) - 3.2, (v - 0.5) * 2 * breite(q) * 0.96]; });
}

function aufbauten(s: Szene, dreh: number): void {
  const holz = rumpfstoff(dreh), dielen = deckstoff(dreh);
  s.stoff(holz).kasten(-42, 0, 27, B * 1.62, 6, 25);
  s.stoff(dielen).kasten(-42, 0, 28, B * 1.7, 25, 26.2);
  s.stoff(holz).kasten(35, 0, 17, B * 1.06, 10, 23);
  s.stoff(dielen).kasten(35, 0, 18, B * 1.12, 23, 24);
  s.stoff(BLAUTUCH);
  for (const z of [-1, 1]) s.kasten(-42, z * B * 0.84, 28, 1.2, 29, 30.6).kasten(35, z * B * 0.55, 18, 1.2, 26.6, 28);
  s.kasten(-55.6, 0, 1.2, B * 1.7, 29, 30.6);
  s.stoff(GOLDSTOFF);
  for (const z of [-1, 1]) for (let i = 0; i < 6; i++) s.stab([-55 + i * 5.2, 26, z * B * 0.84], [-55 + i * 5.2, 30, z * B * 0.84], 0.5);
  s.stab([L + 6, 17, 0], [L + 12, 26, 0], 2.2, 1.6).ballen(L + 12.5, 27.5, 0, 2.6, 2.8, 4, 0.05, 8);
  s.stoff(LICHT);
  for (const z of [-7, 0, 7]) s.kasten(-55.8, z, 1, 2.6, 15, 20);
  s.ballen(-56, 33.5, 0, 2, 2.6, 5, 0, 8);
  for (const z of [-1, 1]) for (const x of [-49, -42, -35]) s.kasten(x, z * B * 0.82, 2.6, 0.8, 17, 21.5);
}

function takelung(s: Szene, dreh: number, wind: number): void {
  const roh = Math.sin(dreh) > 0.01 ? dreh - Math.PI / 2 : dreh + Math.PI / 2, quer = 0.68 * Math.atan2(Math.sin(roh), Math.cos(roh)), holz = deckstoff(dreh), masth = 98, c = Math.cos(quer), q = Math.sin(quer);
  const W = 31, o = 87, u = 33, tuch = (a: number, v: number): V3 => {
    const z = (a - 0.5) * 2 * W * mix(1, 1.08, v), bauch = Math.sin(v * 2.7) * Math.sin(a * Math.PI) ** 0.6 * (11 + wind * 2) + v * 2, x = 4 + bauch;
    return [x * c - z * q, mix(o, u, v) - Math.sin(a * Math.PI) * v * -3, x * q + z * c];
  };
  s.stoff(holz).stab([2, 4, 0], [2, masth, 0], 1.9, 1.1).stab([42, 23, 0], [76, 41, 0], 1.6, 0.9);
  s.stab([2 - W * -1.1 * q, o + 1, -W * 1.1 * c], [2 - W * 1.1 * q, o + 1, W * 1.1 * c], 1.3);
  s.rund(2, 0, [[masth - 9, 2.4], [masth - 5, 3.6], [masth - 4, 3.6]], 10);
  const seil = 0.32;
  s.stab([2, masth - 3, 0], [75, 41, 0], seil).stab([2, masth - 3, 0], [-54, 31, 0], seil);
  for (const z of [-1, 1]) for (const x of [-10, -4, 2]) s.stab([2, o - 4, 0], [x, 13, z * B * 0.98], seil);
  const bahn = (a: number, v: number): Stoff => { const w = wappen((a - 0.5) * 1.05, (v - 0.5) * 0.88); return () => ({ f: w === 2 ? GOLD : w === 1 ? BLAU : Math.floor(a * 7) % 2 ? BLAU : hex('#f4ead6') }); };
  const NU = 56, NV = 44, blau = bahn(1.5 / 7, 0), weiss = bahn(0.5 / 7, 0), gold: Stoff = () => ({ f: GOLD });
  const punkte = Array.from({ length: NV + 1 }, (_v, j) => Array.from({ length: NU + 1 }, (_w, i) => tuch(i / NU, j / NV)));
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const a = (i + 0.5) / NU, v = (j + 0.5) / NV, w = wappen((a - 0.5) * 1.05, (v - 0.5) * 0.88);
    s.stoff(w === 2 ? gold : w === 1 || Math.floor(a * 7) % 2 ? blau : weiss).vier(punkte[j][i], punkte[j][i + 1], punkte[j + 1][i + 1], punkte[j + 1][i]);
  }
  s.stoff(BLAUTUCH).flaeche(8, 2, (a, v) => { const x = 2 + a * 22, z = Math.sin(a * 6 + wind * 3) * 2; return [x * c - z * q, masth + 2 - v * 5 * (1 - a * 0.85) - a, x * q + z * c]; });
}

/** Weiße Bugwelle am Rumpf entlang, in Schiffslage gemessen. */
function gischt(bild: Bild, q: ReturnType<typeof sicht>, f: Fenster, dreh: number, phase: number): void {
  const c = Math.cos(dreh), d = Math.sin(dreh);
  for (let y = 0; y < bild.h; y++) for (let x = 0; x < bild.w; x++) {
    const i = (y * bild.w + x) * 4;
    if (q.form[y * bild.w + x]) continue;
    const p = wasserpunkt(f, x + 0.5, y + 0.5), lx = p[0] * c - p[2] * d, lz = p[0] * d + p[2] * c, s = klemme(lx / (L + 2), -1, 1), ab = Math.max(Math.abs(lz) - breite(s) * 0.86, Math.abs(lx) - L - 2);
    const r = fbm(p[0] / 5 + Math.cos(phase) * 0.8, p[2] / 5 + Math.sin(phase) * 0.8, 3, 7), schaum = klemme(1 - ab / (3 + r * 6)) * glatt(0.3, 0.6, r + 0.16), hell = q.licht([p[0], 0.5, p[2]], [0, 1, 0]), dunkel = (1 - hell) * 0.55 * glatt(90, 40, Math.hypot(p[0], p[2]));
    const a = Math.max(schaum * 0.9, dunkel), k = schaum * 0.9 >= dunkel ? 1 : 0, farbe: RGB = k ? mix3([0.55, 0.68, 0.76], [1, 0.95, 0.86], 0.35 + 0.65 * hell) : [0.05, 0.12, 0.17];
    for (let e = 0; e < 3; e++) bild.d[i + e] = farbe[e] * a;
    bild.d[i + 3] = a;
  }
}

/** Schiff mit Fahrt in Richtung `dreh` (0 = Osten, gegen den Uhrzeiger); `phase` 0..2π ist die Lage im Wellengang. */
export function maleSchiff(dreh: number, phase: number, dichte = 1): Ebenen {
  const s = new Szene(), S = 2.5, f: Fenster = { x0: -92, y0: -98, b: 184, h: 162, S };
  s.mit({ dreh, y: Math.sin(phase) * 0.9, kipp: Math.sin(phase + 0.7) * 0.035 }, () => {
    rumpf(s, dreh);
    aufbauten(s, dreh);
    takelung(s, dreh, Math.sin(phase));
  });
  const q = sicht(s, f, 125), bild = bestreiche(farbbild(q), q, S * 0.7, 0.5);
  gischt(bild, q, f, dreh, phase);
  return { farbe: skaliere(bild, (bild.w * dichte) / S, (bild.h * dichte) / S), fx: -f.x0 * dichte, fy: -f.y0 * dichte };
}
