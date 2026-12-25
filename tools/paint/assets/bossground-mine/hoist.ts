// Der eingestürzte Förderturm: geknickte Beine, das Riesenrad hängt schief mit gebrochenen Speichen, darunter Schutt, Seile und Ketten.
import { fbm, mix, reihe, type Ebenen } from '../../core';
import { EISEN, HOLZ } from '../mine/common';
import { laterne } from '../mine/lantern';
import { brocken, halde } from '../mine/rubble';
import { balken, bund, kette, leiter, reif, seil, splitter } from '../mine/timber';
import { Bau } from '../shared/build/sheet';
import { gleis, hacke } from './tools';

const NABE = { x: 22, y: -396 } as const, R = 142, SPEICHEN = 10, DREH = 0.21;
/** Fehlende Teile: diese Kranzstücke und Speichen sind beim Einsturz gebrochen. */
const LUECKE = new Set([15, 16, 17]), STUMPF = new Set([8]);

function kranz(b: Bau, r: number, breit: number, ab: number, lk: number, eisen: boolean): void {
  const n = SPEICHEN * 2;
  for (let i = 0; i < n; i++) {
    if (LUECKE.has(i)) continue;
    const a = (i / n) * 6.2832 + DREH, c = ((i + 1.04) / n) * 6.2832 + DREH, x0 = NABE.x + ab, y0 = NABE.y + ab * 0.3;
    const bogen = (e: number) => Array.from({ length: 6 }, (_v, k): [number, number] => {
      const t = mix(a, c, e > 0 ? k / 5 : 1 - k / 5), q = r + (e * breit) / 2;
      return [x0 + Math.cos(t) * q * 0.96, y0 + Math.sin(t) * q];
    });
    b.form([...bogen(1), ...bogen(-1)], { f: (x, y) => { const w = Math.atan2(y - y0, x - x0) * r, h = Math.hypot(x - x0, y - y0); return reihe(eisen ? EISEN : HOLZ, (eisen ? 0.42 : 0.38) + (i % 3) * 0.05 + (fbm(w / 24, h / (eisen ? 7 : 2.4), 4, 40 + i) - 0.5) * 0.9); }, rund: breit * 0.28, win: (a + c) / 2 + 1.57, ao: 0.5, aoR: 8, lk, glanz: eisen ? 0.6 : 0 });
  }
}

function rad(b: Bau): void {
  const { x, y } = NABE, P = (w: number, r: number): [number, number] => [x + Math.cos(w) * r * 0.96, y + Math.sin(w) * r];
  kranz(b, R * 0.95, 14, -13, 0.5, false);
  for (let k = 0; k < SPEICHEN; k++) {
    const a = (k / SPEICHEN) * 6.2832 + DREH, kurz = STUMPF.has(k), l = kurz ? 0.6 : 0.95;
    balken(b, P(a, R * 0.1), P(a, R * l), 7, { seed: 7 + k, rund: 0.55 });
    if (kurz) splitter(b, P(a, R * l), 7, 24, a, { seed: 90 + k });
  }
  kranz(b, R, 19, 0, 1, false);
  kranz(b, R * 1.055, 7, 0, 1, true);
  for (let k = 0; k < SPEICHEN * 2; k++) {
    if (LUECKE.has(k) || LUECKE.has(k - 1)) continue;
    const a = (k / (SPEICHEN * 2)) * 6.2832 + DREH;
    b.strich([[...P(a, R * 0.91), 4], [...P(a, R * 1.08), 4]], EISEN[2], { ao: 0.4, aoR: 4, glanz: 0.7 });
  }
  const scheibe = (r: number, n = 22) => Array.from({ length: n }, (_v, i) => P((i / n) * 6.2832, r));
  b.form(scheibe(R * 0.2), { f: (X, Y) => reihe(HOLZ, 0.25 + 0.6 * fbm(X / 14, Y / 3, 3, 5)), rund: 9, ao: 0.6, aoR: 9 }).form(scheibe(R * 0.12), { f: EISEN[2], rund: 8, ao: 0.5, aoR: 5, glanz: 0.8 }).form(scheibe(R * 0.05), { f: EISEN[3], rund: 5, ao: 0.6, aoR: 4, glanz: 0.9 });
}

/** Gebrochener Balken: läuft bis zum Bruch, dort Splitter; das abgeknickte Ende hängt daneben. */
function gebrochen(b: Bau, von: [number, number], bis: [number, number], d: number, seed: number): void {
  const w = Math.atan2(bis[1] - von[1], bis[0] - von[0]);
  balken(b, von, bis, d, { seed, rund: 0.35 });
  splitter(b, bis, d, d * 3.4, w, { seed: seed + 1 });
}

export function foerderturm(): Ebenen {
  const b = new Bau(620, 590, 18), { x, y } = NABE;
  // Hinteres Beinpaar und die Reste des Dachs
  balken(b, [-112, 4], [x - 34, y - 26], 11, { seed: 301, lk: 0.5 });
  gebrochen(b, [168, 4], [112, -214], 11, 303);
  balken(b, [-206, -238], [-44, -302], 8, { seed: 305, lk: 0.6 });
  leiter(b, [-164, 2], [-72, -300], 15, 3.6, { seed: 420, hell: 0.9 });
  rad(b);
  // Vorderes Beinpaar: links steht es, rechts ist es unter dem Rad eingeknickt
  balken(b, [-186, 8], [x - 10, y - 12], 16, { seed: 311, rund: 0.35 });
  gebrochen(b, [224, 8], [130, -186], 16, 313);
  balken(b, [x + 6, y - 14], [118, -252], 15, { seed: 315, rund: 0.35 });
  splitter(b, [118, -252], 15, 44, 0.98, { seed: 316 });
  balken(b, [-146, -96], [84, -152], 9, { seed: 321 });
  balken(b, [-122, -200], [58, -52], 8, { seed: 323 });
  balken(b, [-166, -84], [196, -66], 11, { seed: 325, rund: 0.35 });
  for (const [X, Y, d, w] of [[-108, -152, 18, -1.1], [164, -116, 18, 1.12], [-40, -302, 17, -1.1]] as const) reif(b, [X, Y], d, 450 + X, w, 8);
  reif(b, [x - 4, y + 4], 20, 455, -1.1, 10);
  bund(b, [-172, -78], 17, 4, 460);
  // Seile und Ketten hängen vom Kranz
  seil(b, [x - R - 4, y + 10], [-196, -30], -8, 2.4);
  seil(b, [x + R * 0.7, y + R * 0.72], [262, -18], 34, 2.4);
  kette(b, 92, -262, -92, 15, 7);
  kette(b, -76, -170, -108, 9, 9);
  laterne(b, -76, -84, 1.35);
  balken(b, [142, 6], [282, -86], 10, { seed: 341 });
  splitter(b, [282, -86], 10, 30, -0.58, { seed: 342 });
  balken(b, [56, 10], [206, -34], 8, { seed: 343 });
  halde(b, 6, 8, 120, 22, 46, 9, 610, 0.25);
  gleis(b, -262, -4, -0.05, 150, 46, 350);
  halde(b, 146, 8, 134, 84, 110, 13, 500, 0.22);
  halde(b, -168, 8, 88, 38, 54, 10, 540, 0.3);
  for (const [X, g, s] of [[62, 24, 1], [236, 30, 2], [178, 21, 3], [-232, 20, 4]]) brocken(b, X, -g * 0.5, g, 580 + s);
  hacke(b, { x: -204, y: 6, w: 0.42, l: 78, s: 0.72, seed: 31 });
  return b.fertig();
}
