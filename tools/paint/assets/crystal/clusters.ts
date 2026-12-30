// Prismen statt Bäumen, Art „stamm“ mit Glut: drei Tiefen stehender Gruppen, dazu Büschel und mächtige Querkristalle von der Decke.
// Koordinaten zählen ab dem Fußpunkt der Gruppe in x und in Bildzeilen des Vorbilds in y.
import { zufall, type Ebenen } from '../../core';
import { Tonbild } from '../landscape/toneImage';
import { halbiert } from '../mine/common';
import { familie, GEH, Grund, HALB, OBEN } from './common';
import { bueschel, p, prismen, type Malweise, type Prisma } from './prism';
import { alsStamm, brocken } from './rock';

/** Malweise je Tiefe. Der dritte Kanal mischt die dunkle Reihe `bark` (0) mit der eisblauen `moss` (1). */
export const TIEF: Malweise = { l: 20, br: 3, saum: 0.7, hell: 0.96, dritte: 1, durch: 0.12 };
export const MITTE: Malweise = { l: 26, br: 3.8, saum: 0.9, hell: 0.86, dritte: 0.6, durch: 0.16 };
export const NAH: Malweise = { l: 34, br: 4.6, saum: 1, hell: 0.88, dritte: 0.12, durch: 0.14 };
export const KLEIN: Malweise = { l: 9, br: 1.9, saum: 1, hell: 0.85, dritte: 0.8, durch: 0.15 };

/** Dunkle Splitter um jeden Fuß: Der Kristall wächst aus dem Fels und steht nicht darauf. */
function kragen(z: Grund, liste: readonly Prisma[]): void {
  // Schräge Prismen ragen mit einer Ecke unter ihren Fuß: Alles unterhalb steckt im Fels
  const boden = Math.max(...liste.map((q) => q.y)) + 3 - z.oy;
  for (const b of [z.ton, z.glut]) b.d.fill(0, Math.round(boden) * z.w * 4);
  const b = new Tonbild(z.w, z.h);
  for (const q of liste) {
    const r = zufall(q.s * 41 + 5), n = Math.round(4 + q.b / 16);
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1, s = (1.8 + q.b * 0.06) * (0.45 + 1.7 * r() ** 2.2);
      brocken(b, q.x + u * q.b * 0.62 + (r() - 0.5) * (s * 2 + q.b * 0.14) - z.ox, q.y + r() * 5 - z.oy, s, q.s * 13 + i, alsStamm, 0.95);
    }
  }
  z.lege(b.ebene());
}

/** Malt eine Gruppe in ein passendes Bild mit Platz für Funkeln; `fels` legt Splitter um die Füße. */
export function gruppe(liste: readonly Prisma[], M: Malweise, fy = GEH, oben = OBEN, fels = false): Ebenen {
  const s = (q: Prisma) => Math.sin(q.n) * q.h, halb = (q: Prisma) => q.b * 0.6 + 8 + (q.stern ?? 0) * 2.6, hoehe = (q: Prisma) => (q.hang ? 1 : -1) * Math.cos(q.n) * q.h;
  const x0 = Math.floor(Math.min(...liste.map((q) => q.x + Math.min(0, s(q)) - halb(q)))), x1 = Math.ceil(Math.max(...liste.map((q) => q.x + Math.max(0, s(q)) + halb(q))));
  const y0 = Math.max(oben, Math.floor(Math.min(...liste.map((q) => q.y + Math.min(0, hoehe(q)) - halb(q))))), y1 = Math.ceil(Math.max(...liste.map((q) => q.y + Math.max(0, hoehe(q)) + halb(q) * 0.7 + 6)));
  const z = new Grund(x1 - x0, y1 - y0, x0, y0);
  prismen(z, liste, M);
  if (fels) kragen(z, liste);
  return z.ebenen(0, fy);
}

const F = GEH;
const tief: Prisma[][] = [
  [p(0, F, 520, 74, 0.05, 31, { glut: 0.4, gv: 0.45 }), p(46, F, 214, 42, 0.26, 32, { glut: 0.3, gv: 0.35, gf: 'gruen' }), p(-52, F, 120, 26, -0.2, 34)],
  [p(0, F, 440, 66, -0.07, 39, { glut: 0.35, gv: 0.5 }), p(-70, F, 190, 42, -0.2, 38, { glut: 0.35, gv: 0.4, gf: 'rosa' })],
  [p(0, F, 640, 56, 0.03, 41, { glut: 0.3, gv: 0.55 }), p(44, F, 300, 40, 0.08, 42, { glut: 0.2 }), p(-40, F, 90, 22, -0.3, 43)],
  [p(0, F, 330, 52, 0.1, 44, { glut: 0.35, gv: 0.4 }), p(-38, F, 250, 38, -0.05, 45, { glut: 0.2 }), p(52, F, 130, 28, 0.32, 46, { glut: 0.3, gv: 0.3 })],
  [p(0, F, 560, 84, -0.04, 47, { glut: 0.35, gv: 0.42 }), p(66, F, 160, 36, 0.2, 48, { glut: 0.3, gv: 0.35, gf: 'gruen' })],
];

const mitte: Prisma[][] = [
  [p(0, F, 740, 104, 0.07, 52, { glut: 0.55, gv: 0.46, gf: 'gruen' }), p(-70, F, 250, 58, -0.26, 55, { glut: 0.35 }), p(78, F, 170, 40, 0.34, 53, { glut: 0.4, gv: 0.35, stern: 6 })],
  [p(0, F, 590, 100, -0.09, 58, { glut: 0.55, gv: 0.42 }), p(-62, F, 190, 44, -0.36, 56, { glut: 0.45, gv: 0.3, gf: 'rosa' })],
  [p(0, F, 420, 86, 0.16, 61, { glut: 0.6, gv: 0.4, stern: 7 }), p(-54, F, 300, 60, -0.12, 62, { glut: 0.4, gv: 0.5 }), p(70, F, 130, 34, 0.42, 63, { glut: 0.4, gf: 'gruen' })],
  [p(0, F, 780, 92, -0.03, 64, { glut: 0.5, gv: 0.38 }), p(74, F, 330, 62, 0.12, 65, { glut: 0.45, gv: 0.45 }), p(-60, F, 120, 34, -0.44, 66, { glut: 0.45 })],
  [p(0, F, 350, 74, -0.24, 67, { glut: 0.6, gv: 0.42 }), p(50, F, 210, 52, 0.2, 68, { glut: 0.5, gv: 0.36, gf: 'rosa' }), p(100, F, 90, 28, 0.5, 69, { glut: 0.4 })],
];

const Y = F - 4;
const nah: Prisma[][] = [
  [p(0, Y, 720, 156, 0.1, 72, { glut: 0.85, gv: 0.42, stern: 11 }), p(124, Y, 250, 66, 0.4, 73, { glut: 0.65, gv: 0.36, gf: 'gruen', art: 'meissel', stern: 6 }), p(-98, Y, 210, 66, -0.24, 74, { glut: 0.45, gv: 0.3 }), p(62, Y, 96, 34, -0.4, 75, { glut: 0.5 }), p(178, Y, 84, 28, 0.6, 76, { glut: 0.5 })],
  [p(0, Y, 960, 170, -0.05, 78, { glut: 0.6, gv: 0.5 }), p(-122, Y, 236, 66, -0.34, 79, { glut: 0.65, gv: 0.36, gf: 'rosa', stern: 6 }), p(-72, Y, 110, 40, 0.26, 80, { glut: 0.45 }), p(118, Y, 150, 46, 0.3, 82, { glut: 0.45, gv: 0.4 }), p(-178, Y, 76, 26, -0.6, 81, { glut: 0.45 })],
  [p(0, Y, 960, 178, 0.03, 71, { glut: 0.65, gv: 0.46 }), p(114, Y, 330, 84, 0.2, 83, { glut: 0.6, gv: 0.4 }), p(-120, Y, 130, 42, -0.42, 84, { glut: 0.5 })],
  [p(0, Y, 430, 118, -0.2, 85, { glut: 0.85, gv: 0.44, stern: 9 }), p(84, Y, 300, 82, 0.24, 86, { glut: 0.7, gv: 0.4, gf: 'gruen' }), p(150, Y, 130, 42, 0.5, 87, { glut: 0.5 }), p(-110, Y, 104, 36, -0.5, 88, { glut: 0.5, gf: 'rosa' }), p(30, Y, 110, 40, 0.02, 89, { glut: 0.5 })],
  [p(0, Y, 600, 132, 0.06, 90, { glut: 0.75, gv: 0.5, art: 'meissel' }), p(-104, Y, 380, 88, -0.14, 91, { glut: 0.65, gv: 0.4, stern: 8 }), p(110, Y, 180, 52, 0.36, 92, { glut: 0.55, gv: 0.34 }), p(-176, Y, 96, 32, -0.46, 93, { glut: 0.5 })],
];

/** Tore: zwei gewaltige Kristalle lehnen über dem Weg aneinander. Selten, damit der Ritt ein Ziel hat. */
const tore: Prisma[][] = [
  [p(-250, Y, 650, 118, 0.47, 121, { glut: 0.55, gv: 0.55, zu: 0.72 }), p(268, Y, 560, 104, -0.44, 122, { glut: 0.65, gv: 0.42, zu: 0.74, stern: 9 }), p(-330, Y, 170, 52, -0.3, 123, { glut: 0.5 }), p(338, Y, 130, 42, 0.34, 124, { glut: 0.5, gf: 'gruen' })],
  [p(220, Y, 700, 126, -0.36, 126, { glut: 0.55, gv: 0.5, zu: 0.7 }), p(-206, Y, 440, 96, 0.4, 127, { glut: 0.7, gv: 0.45, stern: 8 }), p(-270, Y, 210, 58, -0.22, 128, { glut: 0.55, gf: 'rosa' }), p(300, Y, 240, 62, 0.26, 129, { glut: 0.5 })],
];

/** Kleine Drusen für Weg und Ufer: Haupttrieb am Rand der Gruppe, daneben ungleich kürzere und schrägere. */
function druse(h: number, n: number, s: number, gf?: 'gruen' | 'rosa'): Prisma[] {
  const r = zufall(s), seite = r() < 0.5 ? -1 : 1;
  return Array.from({ length: n }, (_v, i) => {
    const u = i === 0 ? -0.15 * seite : seite * (i / n) * 1.5 - 0.3 * seite + (r() - 0.5) * 0.4, k = i === 0 ? 1 : 0.2 + 0.5 * r() ** 1.4;
    return p(u * h * 0.75, F + r() * 4, h * k, 4 + h * (0.12 + 0.12 * r()) * Math.max(0.55, k), u * 0.45 + (r() - 0.5) * 0.4, s + i, { glut: 0.4 + 0.25 * r(), gv: 0.4, gf: i === 1 ? gf : undefined, stern: i === 0 && h > 60 ? 4 : undefined });
  });
}

const drusen: Prisma[][] = [druse(58, 6, 901), druse(34, 4, 911, 'rosa'), druse(72, 5, 921, 'gruen'), druse(24, 5, 931), druse(44, 5, 941), druse(18, 3, 951, 'gruen')];

/** Hängende Büschel; Fußpunkt ist die Oberkante. */
const H = -46;
const hang: Prisma[][] = [
  bueschel(0, H, 6, 250, 58, 660, 0.42, { glut: 0.3, gv: 0.55 }), bueschel(0, H, 5, 190, 50, 670, 0.4, { glut: 0.25, gv: 0.6 }), bueschel(0, H, 4, 330, 66, 680, 0.3, { glut: 0.35, gv: 0.6 }),
  bueschel(0, H, 7, 160, 40, 690, 0.5, { glut: 0.25, gv: 0.6 }), bueschel(0, H, 3, 230, 74, 700, 0.35, { glut: 0.35, gv: 0.55 }),
];
const quer: Prisma[][] = [
  [p(0, H - 24, 540, 116, 0.98, 305, { hang: true, zu: 0.52, art: 'meissel', glut: 0.5, gv: 0.6 }), ...bueschel(20, H, 3, 150, 48, 720, 0.4, { glut: 0.25 })],
  [p(0, H - 14, 390, 100, -0.8, 306, { hang: true, zu: 0.5, art: 'spitz', glut: 0.5, gv: 0.58, stern: 8 }), ...bueschel(-10, H, 4, 180, 46, 730, 0.4, { glut: 0.25 })],
  [p(0, H - 20, 470, 128, 0.62, 307, { hang: true, zu: 0.5, glut: 0.5, gv: 0.62 }), p(70, H, 270, 70, 0.3, 308, { hang: true, zu: 0.6, glut: 0.35, gv: 0.6, gf: 'rosa' })],
];

const HANG: Malweise = { ...MITTE, dritte: 0.6 };
export const saeulen = [
  ...familie('prisma-tief', tief, (q) => halbiert(gruppe(q, TIEF)), { masstab: HALB }), // steht fern im Dunst
  ...familie('prisma-mitte', mitte, (q) => halbiert(gruppe(q, MITTE)), { masstab: HALB }),
  ...familie('tor', tore, (q) => gruppe(q, NAH, GEH, OBEN, true)),
  ...familie('prisma-vorn', nah, (q) => gruppe(q, NAH, GEH, OBEN, true)),
];
export const haengend = [...familie('haenger', hang, (q) => gruppe(q, HANG, 0, OBEN - 20)), ...familie('querkristall', quer, (q) => gruppe(q, HANG, 0, OBEN - 20))];
export const splitter = familie('druse', drusen, (q) => gruppe(q, KLEIN, GEH, OBEN, true));
