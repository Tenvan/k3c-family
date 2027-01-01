// Pyramidenfeld: drei große Pyramiden hinter scharf geschnittenen Dünen; am Weg Akazien mit flachen Schirmen und viel sichtbarem Geäst.
import { fbm, glatt, klemme, zufall, type Ebenen, type Stueck } from '../../core';
import { ballen } from '../landscape/foliage';
import { fernpalme } from '../landscape-nil/palms';
import { pm, Tonbild } from '../landscape/toneImage';
import { fertig, form, kante, panorama, S, stuecke, WEIT, zeile } from '../shared/region/panorama';
import { BAUM, fern as dunstig, geaest, K, stamm, type Stamm } from '../shared/region/trees';

const gegend = stuecke('gegend-nil');
/** Pyramiden: Spitze, Höhe, halbe Breite, Kante zum Betrachter (-1..1). */
const PYRAMIDEN = [[620, 330, 400, 0.34], [1330, 250, 300, 0.3], [2170, 380, 460, 0.3], [2660, 130, 150, 0.2]] as const;

/** Grat einer Düne: sanfter Anstieg, steiler Abfall. */
const duene = (x: number, seed: number, hoch: number, breit: number) => {
  const n = Math.round(WEIT / breit), u = (((x / WEIT) * n + 0.4 * Math.sin((x / WEIT) * Math.PI * 4 + seed)) % n + n) % n, i = Math.floor(u), t = u - i, h = hoch * (0.5 + 0.5 * Math.abs(Math.sin(i * 2.4 + seed)));
  return h * (t < 0.72 ? glatt(0, 0.72, t) : 1 - glatt(0.72, 1, t));
};

function pyramiden(): Ebenen {
  const fuss = 560, r = zufall(6103);
  const b = panorama({
    seed: 6101, boden: kante(556, [[900, 300, -14], [2300, 300, -20]], 6, 6102), tiefe: 0.3, ruhe: 1, strich: 0.4, bruch: 0, dunst: (_x, y) => 0.12 + 0.4 * glatt(330, 570, y),
    mehr: (R) => PYRAMIDEN.forEach(([x, h, w, k], i) => form(R, {
      x, y: fuss - h / 2, b: w, h: h / 2 + 8, z: 4 + i * 2, rund: 2, amp: 3, sx: 26, sy: 3, fac: 0.5, k: 1, seed: 6110 + i,
      d: (u, v) => { const t = (v + h / 2) / h; return Math.min(w * t - Math.abs(u), h / 2 + 8 - v); },
      gross: 0, kipp: k,
    })),
  });
  // Licht- und Schattenseite, Lagen der Quader
  b.stimme((c, x, y) => {
    const X = x / S, Y = y / S - 60, p = PYRAMIDEN.find(([m, h, w]) => { const t = (Y - fuss + h) / h; return t > 0 && t < 1 && Math.abs(X - m) < w * t; });
    if (!p) return c;
    const [m, h, w, k] = p, t = (Y - fuss + h) / h, kantig = (X - m) / (w * t) > k, lage = Math.sin(Y * 1.1) * 0.03 + (fbm(X / 14, Y / 5, 2, 6104) - 0.5) * 0.12;
    return [klemme((kantig ? 0.18 : 0.72) + lage), pm(kantig ? 0.6 : -0.5), c[2]];
  });
  for (let i = 0; i < 40; i++) { const x = r() * WEIT; if (fbm(x / 160, 2, 2, 6105) > 0.5) fernpalme(b, x * S, zeile(566), 16 + 10 * r(), dunstig(0.42, 0.7), 6200 + i); }
  return fertig(b);
}

function duenen(): Ebenen {
  const l = [0, 1, 2].map((i) => (x: number) => 566 + i * 18 - duene(x + i * 700, 2 + i * 1.7, 120 - i * 20, 620 - i * 90));
  const b = panorama({
    seed: 6131, tiefe: 0.4, ruhe: 0.9, strich: 0.5, bruch: 0, dunst: (_x, y) => 0.08 + 0.26 * glatt(420, 620, y),
    mehr: (R) => l.forEach((f, i) => R.masse((x, y) => y - zeile(f(x / S)), { rund: 22, amp: 5, sx: 70, sy: 8, fac: 0, z: i * 26, k: 1, seed: 6140 + i })),
  });
  // Leeseite im Schatten, Windrippen
  b.stimme((c, x, y) => {
    const X = x / S, Y = y / S - 60, i = [2, 1, 0].find((k) => Y > l[k](X)) ?? 0, steil = l[i](X + 6) - l[i](X - 6), rippe = Math.sin(Y * 0.9 + fbm(X / 60, Y / 20, 2, 6150) * 26) * 0.05;
    return [klemme(0.6 - glatt(1, 6, steil) * 0.4 * glatt(90, 10, Y - l[i](X)) + rippe - i * 0.05), pm(steil > 1 ? 0.6 : -0.4), c[2]];
  });
  return fertig(b);
}

/** Schirm einer Akazie: flache Laubdecken auf gespreizten Ästen. */
function schirm(q: { weit: number; seed: number }): Ebenen {
  const w = Math.ceil(q.weit * K), b = new Tonbild(w * 2 + 80, 300), r = zufall(q.seed), cx = b.w / 2;
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; geaest(b, cx + s * 3, 226, s > 0 ? -0.35 - i * 0.08 : -Math.PI + 0.35 + i * 0.08, w * (0.6 + 0.35 * r()), 5.4, q.seed + i * 17, (ton, nx) => [ton * 0.7, pm(nx), 0.5], { biegt: 0.02 }); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) {
    const u = (i + r()) / 9 * 2 - 1, y = 60 + j * 34 + Math.abs(u) ** 2 * 40 + r() * 14;
    ballen(b, [cx + u * w * (0.72 + j * 0.07), y, 46 + r() * 26, 13 + r() * 6], 240, 3.6, q.seed + j * 40 + i, { hell: 0.9 + 0.2 * r() });
  }
  return { farbe: b.ebene(), fx: cx, fy: 120 };
}

const STAEMME: Stamm[] = [
  { b: 17, neig: 60, seed: 6301, rinde: 'eiche', krumm: 70, aeste: [[0.46, -1, 150], [0.54, 1, 240], [0.6, -1, 260], [0.68, 1, 230]] },
  { b: 22, neig: -44, seed: 6312, rinde: 'eiche', krumm: 80, aeste: [[0.4, 1, 180], [0.52, -1, 260], [0.6, 1, 260], [0.66, -1, 220]] },
];
export const pyramidenfeld: Stueck[] = [
  gegend('pyramiden-fern', pyramiden), gegend('pyramiden-nah', duenen),
  ...STAEMME.map((q, i) => gegend(`akazie-${i + 1}`, () => stamm(q), BAUM)), ...[{ weit: 270, seed: 6341 }, { weit: 240, seed: 6352 }].map((q, i) => gegend(`akazienschirm-${i + 1}`, () => schirm(q), BAUM)),
];
