// Wahrzeichen der Höhle (B-1394): weitere Felsbögen, durchgehende Tropfsteinsäulen, Gerippe eines Riesen, Fels auf dünnem Fuß.
import { fbm, glatt } from '../../core';
import { wurzel } from '../regions-forest/landmarks';
import { geroell, rau, wahrzeichen, type Teil, type Wahrzeichen } from '../shared/region/landmark';
import { ohne, oval, bei, vereint, type Umriss } from '../shared/region/shapes';

const mal = wahrzeichen('gegend-hoehle');

/** Rundbogen mit dem Fuß bei v = 0. */
const rund = (b: number, h: number): Umriss => (u, v) => (1 - Math.hypot(Math.abs(u / b) ** 1.25, Math.min(0, v) / h)) * Math.min(b, h);
const fels = (b: number, h: number, d: Umriss, seed: number): Teil => ({ x: 0, y: 0, b: b + 20, h: h + 24, rund: 40, amp: 30, sx: 60, sy: 74, fac: 0.3, gross: 20, k: 18, seed, d: rau(d, seed, 17) });
/** Tropfstein: Fuß bei y, Höhe nach oben (negativ: hängt). */
const zapfen = (x: number, y: number, h: number, b: number, seed: number, z = 12): Teil => ({
  x, y: y - h / 2, b: b * 1.5, h: Math.abs(h) / 2 + 2, z, rund: b, amp: 7, sx: 9, sy: 40, seed, k: 8, d: (u, v) => { const t = 0.5 - v / h; return b * (1 - t) ** 0.7 * (1 + 0.12 * Math.sin(t * 22 + seed)) - Math.abs(u); },
});
const BOEGEN: Wahrzeichen[] = [
  { weit: 270, hoch: 290, seed: 961, moos: 0.65, teile: [fels(246, 262, ohne(rund(246, 262), bei(-96, 0, rund(88, 170)), bei(112, 0, rund(70, 112))), 1), zapfen(14, -168, -104, 15, 3), zapfen(-110, -196, -66, 11, 4), zapfen(-222, 0, 78, 20, 5), zapfen(212, 0, 56, 17, 6), ...geroell(240, 8, 7)] },
  { weit: 210, hoch: 350, seed: 974, moos: 0.7, teile: [fels(180, 330, ohne(rund(180, 330), bei(20, 0, rund(92, 236))), 2), zapfen(-4, -262, -106, 15, 3), zapfen(50, -252, -70, 11, 4), zapfen(-160, 0, 110, 22, 5), ...geroell(180, 8, 8)] },
  { weit: 280, hoch: 200, seed: 987, moos: 0.8, teile: [fels(256, 178, ohne(rund(256, 178), bei(-30, 0, rund(164, 108))), 3), zapfen(30, -132, -66, 12, 3), zapfen(226, 0, 96, 24, 5), zapfen(182, 0, 52, 16, 6), ...geroell(240, 9, 9)] },
];
const saeule = (x: number, h: number, b: number, seed: number, z = 0): Teil => ({
  x, y: -h / 2, b: b * 2.4, h: h / 2 + 4, z, rund: b * 0.9, amp: 13, sx: 12, sy: 52, fac: 0.15, seed, k: 14,
  d: (u, v) => { const t = 0.5 - v / h; return b * (0.62 + 1.1 * (Math.abs(t - 0.52) * 2) ** 3) * (1 + 0.1 * Math.sin(t * 30 + seed) + 0.1 * Math.sin(t * 13)) - Math.abs(u + Math.sin(t * 4 + seed) * 5); },
});
const SAEULEN: Wahrzeichen[] = [
  { weit: 170, hoch: 640, seed: 1001, moos: 0.4, teile: [saeule(-44, 636, 50, 1), saeule(48, 636, 34, 2, 10), zapfen(110, 0, 150, 26, 3), zapfen(-124, 0, 90, 22, 4), zapfen(118, -640, -190, 24, 5), zapfen(-112, -640, -130, 20, 6), ...geroell(140, 7, 10)] },
  { weit: 190, hoch: 640, seed: 1014, moos: 0.5, teile: [saeule(20, 636, 64, 5), zapfen(-94, 0, 210, 34, 3), zapfen(-94, -640, -250, 26, 4), zapfen(116, 0, 120, 30, 5), zapfen(150, 0, 70, 20, 7), zapfen(120, -640, -120, 24, 8), ...geroell(160, 7, 11)] },
];
/** Rippenpaare eines Gerippes samt Rückgrat; davor der Schädel. */
const rippen = (n: number, weit: number, hoch: number): Teil[] => [
  ...Array.from({ length: n }, (_v, i) => { const x = -weit + (i / (n - 1)) * weit * 1.3, h = hoch * (0.62 + 0.38 * Math.sin(((i + 0.8) / n) * Math.PI)); return [wurzel(x + 30, -h * 0.98, x - 22, -h * 0.5, 9, 10, 14, i, 6), wurzel(x - 22, -h * 0.5, x + 14, 0, 10, 4, -8, i + 5, 6), wurzel(x + 34, -h * 0.94, x + 62, -h * 0.5, 8, 7, 8, i + 20, -16), wurzel(x + 62, -h * 0.5, x + 46, -h * 0.12, 7, 3, 0, i + 30, -16)]; }).flat(),
  wurzel(-weit - 20, -hoch * 0.56, weit * 0.52, -hoch * 0.62, 13, 13, hoch * 0.34, 3),
];
const schaedel = (x: number, s: number): Teil[] => [
  { x, y: -s * 0.62, b: s * 1.4, h: s * 0.85, z: 20, rund: s * 0.5, amp: 7, sx: 26, sy: 20, seed: 9, d: ohne(vereint(oval(s * 0.9, s * 0.62), bei(s * 0.72, s * 0.2, oval(s * 0.62, s * 0.34))), bei(s * 1.12, s * 0.06, oval(s * 0.09, s * 0.07))) },
  wurzel(x - s * 0.5, -s * 1.02, x - s * 1.1, -s * 1.5, s * 0.17, 3, s * 0.18, 2, 24), wurzel(x - s * 0.1, -s * 1.1, x - s * 0.3, -s * 1.75, s * 0.15, 3, s * 0.1, 4, 28),
];
const GERIPPE: Wahrzeichen[] = [
  { weit: 290, hoch: 240, seed: 1021, moos: 0.25, teile: [...rippen(6, 220, 190), ...schaedel(190, 66), ...geroell(260, 10, 12)] },
  { weit: 210, hoch: 170, seed: 1034, moos: 0.5, teile: [...rippen(4, 150, 120), ...schaedel(126, 56), ...geroell(190, 9, 13)] },
];
const auge = (x: number, y: number, b: number, h: number) => (X: number, Y: number) => 1 - 0.8 * glatt(0, 0.35, 1 - Math.hypot((X - x) / b, (Y - y) / h));
GERIPPE[0].muster = auge(204, -45, 17, 14);
GERIPPE[1].muster = auge(138, -38, 14, 12);
/** Großer Block, der auf einem dünnen Hals ruht. */
const pilzfels = (b: number, h: number, seed: number, dx: number): Teil => ({
  x: 0, y: -h / 2, b: b * 1.3, h: h / 2 + 8, rund: 46, amp: 24, sx: 70, sy: 15, fac: 0.4, gross: 14, seed,
  d: (u, v) => { const t = 0.5 - v / h, w = b * (0.3 + 0.75 * glatt(0.42, 0.68, t) * Math.sqrt(Math.max(0, 1 - Math.max(0, t - 0.62) / 0.4)) + 0.42 * glatt(0.26, 0, t)); return Math.min(w - Math.abs(u - dx * glatt(0.3, 0.8, t)), h / 2 - Math.abs(v)) + (fbm(u / 30, v / 12, 3, seed) - 0.5) * 16; },
});
const PILZFELS: Wahrzeichen[] = [
  { weit: 170, hoch: 260, seed: 1041, moos: 0.7, teile: [pilzfels(130, 240, 1, 12), ...geroell(120, 7, 14)] },
  { weit: 190, hoch: 210, seed: 1054, moos: 0.6, teile: [pilzfels(150, 190, 2, -18), zapfen(130, 0, 90, 22, 5), ...geroell(150, 7, 15)] },
];

export const hoehlenzeichen = [...mal('felsbogen', BOEGEN), ...mal('tropfsaeule', SAEULEN), ...mal('gerippe', GERIPPE), ...mal('pilzfels', PILZFELS)];
