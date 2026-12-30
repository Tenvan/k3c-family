// Unterirdischer See: flache, weit gespannte Decke voller feiner Röhrchen, darunter offenes Wasser bis zum fernen Ufer. Keine Säule
// steht darin, das macht die Halle weit und still. Glühwürmer leuchten an der Decke und im Spiegel.
import { Bild, fbm, glatt, klemme, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { haenger, stehreihe } from '../cave/dripstone';
import { wasser } from '../shared/region/water';
import { fertig, GEH, gegend, HALB, kante, panorama, S, zeile } from './common';

function fern(): Ebenen {
  const decke = kante(196, [[260, 520, 66], [900, 260, -74], [1500, 420, 58], [2080, 300, -90], [2600, 230, 44]], 30, 1200);
  const boden = kante(536, [[240, 300, -30], [760, 160, -8], [1400, 380, -44], [1980, 200, 8], [2500, 260, -36]], 16, 1201);
  const b = panorama({
    seed: 1202, decke, boden, tiefe: 0.6, ruhe: 0.6, strich: 0.42, moos: 0.1, dunkel: (_x, y) => 0.7 + 0.4 * glatt(0, 260, y),
    dunst: (_x, y) => 0.42 + 0.44 * glatt(120, 470, y),
    mehr: (R) => {
      haenger(R, decke, 900, 40, 1203);
      stehreihe(R, boden, 90, 46, 1204);
      // Das ferne Ufer endet, davor liegt der See
      const w = R.w, y0 = zeile(556);
      for (let y = y0; y < R.hoch; y++) for (let x = 0; x < w; x++) R.a[y * w + x] = 0;
    },
  });
  wasser(b, 553, 1205, 1, (y) => 0.86 - 0.3 * glatt(553, 640, y));
  return fertig(b);
}

/** Vordere Decke mit breiten Sintervorhängen und flache Felseninseln im See. */
function nah(): Ebenen {
  const decke = kante(74, [[180, 210, 128], [640, 150, -40], [1130, 260, 96], [1560, 170, -50], [2050, 180, 150], [2520, 200, -36]], 40, 1220);
  const boden = kante(660, [[330, 170, -78], [980, 60, -40], [1420, 240, -94], [2240, 120, -66], [2650, 60, -46]], 13, 1221);
  const b = panorama({
    seed: 1222, decke, boden, tiefe: 1, ruhe: 0.62, strich: 0.55, moos: 0.22, dunkel: (_x, y) => 0.56 + 0.5 * glatt(-60, 200, y),
    dunst: (_x, y) => 0.1 + 0.36 * glatt(40, 590, y),
    mehr: (R) => {
      const r = zufall(1223);
      haenger(R, decke, 420, 92, 1224);
      // Sintervorhänge: dichte Reihen flacher Falten
      for (const m of [180, 1130, 2050]) for (let i = 0; i < 15; i++) {
        const x = (m + (i - 7) * 19 + r() * 8) * S, y = decke[Math.floor(x + R.w) % R.w], l = (120 - Math.abs(i - 7) * 11 + r() * 34) * S;
        R.zapfen({ x0: x, y0: y - 16, x1: x + 2, y1: y + l, seed: 1230 + i + m, z: 9 + r() * 8, k: 5, krumm: 0.6, rillen: 0.5, stufen: 0.4, r: (t) => 8 * (1 - t) ** 0.35 + 0.8 });
      }
      stehreihe(R, boden, 200, 66, 1225);
    },
  });
  wasser(b, 584, 1226, 0.75, (y) => 0.5 - 0.3 * glatt(584, 640, y));
  return fertig(b);
}

/** Glühwürmer: Lichtpunkte in Trauben an der Decke mit feinen Fäden, unten ihr Spiegel. Wird addiert. */
function wuermer(): Ebenen {
  const w = 520, h = zeile(GEH + 10), b = new Bild(w, h), r = zufall(1240), blau: RGB = [0.36, 0.86, 1], weiss: RGB = [0.82, 1, 1];
  const punkt = (x: number, y: number, rad: number, k: number, streck: number) => {
    for (let j = Math.floor(y - rad * streck); j <= y + rad * streck; j++) for (let i = Math.floor(x - rad); i <= x + rad; i++) {
      const d = Math.hypot(i + 0.5 - x, (j + 0.5 - y) / streck) / rad, a = k * klemme(1 - d) ** 2.2, c = d < 0.3 ? weiss : blau;
      if (a > 0 && j >= 0 && j < h && i >= 0 && i < w) b.punkt(i, j, c, a);
    }
  };
  for (let i = 0; i < 520; i++) {
    const x = 20 + r() * (w - 40), traube = fbm(x / 44, 3, 3, 1241), y = zeile(20) + (r() ** 1.6) * 96 + (fbm(x / 70, 8, 2, 1242) - 0.4) * 60, g = r() ** 3, rand = glatt(0, 90, x) * glatt(w, w - 90, x);
    if (traube < 0.45 + 0.1 * r() || rand < 0.05) continue;
    punkt(x, y, 1.6 + 5 * g, (0.35 + 0.6 * g) * rand, 1);
    for (let l = 0; l < 4 + 14 * r(); l++) b.punkt(x, y + l, blau, 0.12 * rand);
    // Spiegel im See: gestreckt und matt
    if (g > 0.05) punkt(x + (r() - 0.5) * 6, zeile(640) - (y - zeile(0)) * 0.42, 1.4 + 3 * g, 0.34 * rand, 2.4);
  }
  return { farbe: b, fx: w / 2, fy: zeile(GEH) };
}

export const see: Stueck[] = [gegend('see-fern', fern, { ...HALB, ring: true }), gegend('see-nah', nah, { ...HALB, ring: true }), gegend('see-wuermer', wuermer, HALB)];
