// Eingestürzte Kuppel: In der geschlossenen Decke klafft ein großes Loch, sein Tageslicht fällt auf einen Hügel aus Bruchblöcken,
// auf dem Bäume wachsen. Ringsum steht die Rückwand der Höhle, vorn tragen zwei Pfeiler das Gewölbe.
import { fbm, glatt, klemme, mix, zufall, type Ebenen, type Stueck } from '../../core';
import { pm, Tonbild } from '../landscape/toneImage';
import { haenger } from '../cave/dripstone';
import type { Relief } from '../cave/relief';
import { fertig, gegend, HALB, kante, panorama, S, WEIT, zeile } from './common';

/** Bruchblock: gekipptes Vieleck mit ebenen Flächen. */
function block(R: Relief, x: number, y: number, b: number, h: number, dreh: number, seed: number, z: number): void {
  const c = Math.cos(dreh), s = Math.sin(dreh), um = Math.hypot(b, h);
  R.masse((px, py) => {
    const dx = ((((px - x) % R.w) + R.w * 1.5) % R.w) - R.w / 2, dy = py - y;
    if (Math.abs(dx) > um || Math.abs(dy) > um) return -9;
    const u = dx * c + dy * s, v = dy * c - dx * s, schraeg = Math.abs(u) * 0.34 + Math.abs(v) * 0.72;
    return Math.min(b - Math.abs(u), h - Math.abs(v), (b * 0.3 + h * 0.66) - schraeg * 0.9) + (fbm(px / 7, py / 7, 2, seed) - 0.5) * 3;
  }, { rund: 5, amp: 6, sx: 22, sy: 16, seed: seed + 1, fac: 0.95, z, k: 2, kipp: 0.5, y0: Math.floor(y - um), y1: Math.ceil(y + um) });
}

/** Kleiner Baum auf den Blöcken: Stamm und Laubwolken; Ton hell zur Sonne. */
function baum(b: Tonbild, x: number, y: number, h: number, seed: number, dunst: number): void {
  const r = zufall(seed), neig = (r() - 0.5) * h * 0.3;
  b.zug([[x, y + 2, h * 0.035 + 0.6], [x + neig * 0.4, y - h * 0.45, h * 0.025 + 0.5], [x + neig, y - h * 0.8, 0.5]], () => [0.12, pm(0.2), dunst], 0.95);
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.3, d = r() ** 0.6, mx = x + neig * 0.8 + Math.cos(a) * d * h * 0.32, my = y - h * 0.72 + Math.sin(a) * d * h * 0.24, g = h * (0.1 + 0.08 * r());
    for (let k = 0; k < 42; k++) {
      const w = r() * 6.3, e = Math.sqrt(r()), nx = Math.cos(w) * e, ny = Math.sin(w) * e;
      b.strich(mx + nx * g, my + ny * g * 0.8, r() * 3, 1.6 + r() * 1.8, 0.8 + r() * 0.7, [klemme(0.3 - ny * 0.24 + (r() - 0.5) * 0.16), pm(nx * 0.8), dunst], 0.85, seed + i * 50 + k, { form: 2, var: 0.1 });
    }
  }
}

/** Hängender Bewuchs an einer Kante, wo sie offen liegt. */
function ranken(b: Tonbild, kanten: Float32Array, n: number, lang: number, seed: number, dunst: number): void {
  const r = zufall(seed), w = WEIT * S;
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = kanten[Math.floor(x)], l = lang * (0.2 + r() ** 2) * glatt(0.36, 0.6, fbm(x / 40, 5, 3, seed)), schwung = (r() - 0.5) * 6;
    if (y < 2 || l < 3) continue;
    b.zug([[x, y - 3, 0.9], [x + schwung * 0.4, y + l * 0.5, 0.7], [x + schwung, y + l, 0.3]], () => [0.2 + 0.2 * r(), pm(0.1), dunst], 0.85);
    for (let k = 0; k < l / 2.4; k++) b.strich(x + schwung * (k * 2.4) / l + (r() - 0.5) * 3, y + k * 2.4, 1.2 + r(), 1.5 + r(), 0.8, [0.22 + 0.4 * r(), pm(r() - 0.5), dunst], 0.8, seed + i * 40 + k, { form: 2, var: 0.1 });
  }
}

/** Loch in der Decke: Mitte, halbe Breite und Höhe. Nur hier ist Himmel zu sehen, ringsum bleibt die Höhle geschlossen. */
const OFFEN = 1440, LOCH = { y: 214, b: 440, h: 104 } as const;
const imLoch = (x: number, y: number) => {
  const u = (x - OFFEN) / LOCH.b, v = (y - LOCH.y) / LOCH.h, zacke = (fbm(x / 46, y / 40, 4, 1311) - 0.5) * 0.5 + (fbm(x / 13, y / 12, 2, 1312) - 0.5) * 0.1;
  return (1 - Math.hypot(u, v) + zacke) * LOCH.h;
};

function fern(): Ebenen {
  const boden = kante(566, [[OFFEN, 330, -96], [OFFEN - 210, 90, -40], [OFFEN + 270, 110, -34], [420, 260, -34], [2520, 220, -40]], 20, 1301);
  // Unterkante des Lochs, an ihr hängt der Bewuchs der Decke
  const saum = new Float32Array(WEIT * S).map((_v, i) => {
    const x = i / S;
    if (Math.abs(x - OFFEN) > LOCH.b * 1.2) return 0;
    for (let y = -40; y < LOCH.y; y += 2) if (imLoch(x, y) > 0) return zeile(y);
    return 0;
  });
  const nahe = (x: number, y: number) => glatt(420, 40, Math.hypot((x - OFFEN) * 0.7, y - 210));
  const huegel = (x: number, y: number) => glatt(-26, 6, zeile(y) - boden[Math.floor(klemme(x * S, 0, WEIT * S - 1))]);
  const dunst = (x: number, y: number) => mix(0.5 - 0.14 * nahe(x, y), 0.14 + 0.16 * glatt(480, 600, y), huegel(x, y));
  const b = panorama({
    seed: 1302, boden, tiefe: 0.8, ruhe: 0.9, strich: 0.45, moos: 0.45, dunst,
    // Hell am Rand des Lochs und auf den Blöcken darunter, zu den Seiten versinkt die Wand
    dunkel: (x, y) => 0.5 + 0.75 * nahe(x, y) + 0.6 * glatt(620, 120, Math.abs(x - OFFEN)) * glatt(330, 520, y),
    mehr: (R) => {
      const r = zufall(1303);
      R.masse((x, y) => Math.min(-imLoch(x / S, y / S - 60) * S, 60), { rund: 26, amp: 46, sx: 74, sy: 54, seed: 1320, fac: 0.55, gross: 34, k: 10 });
      for (let i = 0; i < 110; i++) {
        const s = r() + r() - 1, x = (OFFEN + s * 560) * S, g = (8 + 32 * r() ** 2) * (1.05 - 0.75 * Math.abs(s));
        block(R, x, boden[Math.floor(x)] - g * 0.1 + r() * 22, g * 1.25, g * 0.75, (r() - 0.5) * 1.5, 1310 + i * 3, 16 + i * 0.3);
      }
    },
  });
  const r = zufall(1305);
  for (let i = 0; i < 17; i++) {
    const x = (OFFEN + (r() + r() - 1) * 420) * S;
    baum(b, x, boden[Math.floor(x)] - 4, 22 + 34 * r() ** 1.6, 1400 + i, 0.24);
  }
  ranken(b, saum, 420, 60, 1306, 0.2);
  return fertig(b);
}

/** Vorn: zwei stehen gebliebene Pfeiler der Kuppel, dazwischen Schutt und gestürzte Rippen. */
function nah(): Ebenen {
  const decke = kante(-34, [[330, 220, 190], [330, 80, 110], [1130, 130, 60], [1900, 250, 170], [2060, 90, 90], [2600, 130, 64]], 40, 1330);
  const boden = kante(612, [[330, 170, -96], [900, 200, -34], [1330, 150, -86], [1960, 180, -110], [2560, 210, -56]], 24, 1331);
  const dunst = (_x: number, y: number) => 0.06 + 0.3 * glatt(100, 600, y);
  const b = panorama({
    seed: 1332, decke, boden, tiefe: 1.1, ruhe: 0.8, strich: 0.6, moos: 0.62, dunst, dunkel: (_x, y) => 0.7 + 0.4 * glatt(-60, 300, y),
    mehr: (R) => {
      const r = zufall(1333), pfeiler = (m: number, b0: number, taille: number, neig: number) => R.masse((x, y) => {
        const t = klemme(y / zeile(600)), dx = x - m * S - neig * (0.5 - t) + (fbm(y / 34, m, 3, 1334) - 0.5) * 34;
        return b0 * S * (taille + (1 - taille) * Math.abs(2 * t - 0.95) ** 2.2) - Math.abs(dx) + (fbm(x / 20, y / 26, 3, 1335) - 0.5) * 20;
      }, { rund: 34, amp: 34, sx: 46, sy: 64, seed: 1336, fac: 0.5, gross: 20, k: 16, z: 6 });
      pfeiler(330, 170, 0.5, 20);
      pfeiler(1960, 200, 0.42, -34);
      haenger(R, decke, 170, 80, 1337);
      for (let i = 0; i < 46; i++) {
        const x = r() * R.w, g = 12 + 34 * r() ** 2;
        block(R, x, boden[Math.floor(x)] + 4 + r() * 16, g * 1.3, g * 0.7, (r() - 0.5) * 1.3, 1340 + i * 3, 10 + i * 0.4);
      }
    },
  });
  const r = zufall(1338);
  for (let i = 0; i < 9; i++) {
    const x = r() * WEIT * S;
    baum(b, x, boden[Math.floor(x)] - 6, 44 + 50 * r(), 1500 + i, 0.2);
  }
  ranken(b, decke, 380, 110, 1339, 0.14);
  return fertig(b);
}

/** Breite Lichtbahnen aus der Öffnung, addiert und von der Strahlfarbe der Stunde getönt; sehr weich, darum ein Achtel des Maßstabs. */
function strahlen(): Ebenen {
  const w = 230, h = 90, b = new Tonbild(w, h).fuelle((i, j) => {
    const t = (j + 0.5) / h, x = (i + 0.5) / w - 0.24 * (1 - t) - 0.08, u = (x - 0.38) / (0.3 + 0.12 * t);
    const band = 0.45 + 0.75 * fbm(u * 5 + 9, 2, 3, 1360), a = klemme(1 - u * u) ** 1.4 * band * (1 - 0.72 * t) * glatt(1, 0.8, t);
    return a > 0.004 ? [1, 1, 1, klemme(a * 0.8)] : null;
  });
  return { farbe: b.ebene(), fx: w * 0.45, fy: h * 0.92 };
}

export const kuppel: Stueck[] = [
  gegend('kuppel-fern', fern, { ...HALB, ring: true }), gegend('kuppel-nah', nah, { ...HALB, ring: true }), gegend('kuppel-strahlen', strahlen, { masstab: 45.3 / 8 }),
];
