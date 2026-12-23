// Baugerüste aus frischem Holz: vor der Mauer, am Turm und vor der Burg, mit Leitern, Bohlen, Seilbünden, Kran und Steinen.
// Zwischen den Stangen bleibt es offen, damit der Bau dahinter zu sehen ist.
import { glied, kurve, zufall, type Ebenen, type Stueck } from '../../core';
import { fussgras } from '../shared/build/greenery';
import { quader } from '../shared/build/masonry';
import { HOLZ, HOLZ_FRISCH, LEINEN, SEIL, STEIN, stimme } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';
import { balken, seilbund } from '../shared/build/timber';

interface Geruest { stiele: number[]; hoehen: number[]; hoch: number; seed: number; dick: number }

/** Stangen, Riegel, Laufbohlen und Streben. */
function gestell(b: Bau, g: Geruest): void {
  const r = zufall(g.seed), { stiele: s, hoehen, dick } = g, l = s[0], e = s[s.length - 1], ton = HOLZ_FRISCH;
  for (let i = 0; i < s.length - 1; i++) hoehen.forEach((y, k) => {
    const unten = k ? hoehen[k - 1] : 0;
    if ((i + k) % 2 === 0 || s.length < 3) balken(b, (i + k) % 2 ? [s[i], y] : [s[i], unten], (i + k) % 2 ? [s[i + 1], unten] : [s[i + 1], y], dick * 0.72, g.seed + i * 9 + k, { ton: HOLZ, lk: 0.85 });
  });
  for (const x of s) balken(b, [x, 6], [x + (r() - 0.5) * 4, -g.hoch + r() * 9], dick, Math.round(x) + g.seed, { ton });
  for (const [k, y] of hoehen.entries()) {
    balken(b, [l - 7, y + 3], [e + 7, y + 3 + (r() - 0.5) * 2], dick * 0.9, g.seed + 40 + k, { ton, ao: 0.6 });
    bohlen(b, l - 9 + r() * 5, e + 9 - r() * 5, y, r);
    for (const x of s) if (r() < 0.8) seilbund(b, x, y + 3, dick * 1.7, g.seed + k * 13 + Math.round(x));
  }
}

/** Laufbohlen auf einem Riegel, vorn die Kante. */
function bohlen(b: Bau, x0: number, x1: number, y: number, r: () => number): void {
  for (let x = x0; x < x1;) {
    const l = Math.min(x1 - x, 34 + r() * 26);
    b.form(kurve([[x, y - 3, 1], [x + l - 1, y - 3 + (r() - 0.5), 1], [x + l - 1, y + 1, 1], [x, y + 1, 1]], true, 3), { f: stimme(HOLZ_FRISCH, r() * 0.7 - 0.1), rund: 1.6, ao: 0.4, aoR: 2, win: 0 });
    x += l;
  }
}

/** Leiter vom Fuß A zur Spitze B. */
function leiter(b: Bau, [x0, y0]: [number, number], [x1, y1]: [number, number], w: number, seed: number): void {
  const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 10);
  for (let i = 1; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; b.strich([[x - w, y, 1.1], [x + w, y + 0.5, 1.1]], stimme(HOLZ_FRISCH, 0.2), { ao: 0.4, aoR: 1.4 }); }
  for (const q of [-1, 1]) balken(b, [x0 + q * w, y0], [x1 + q * w * 0.85, y1], 1.7, seed + q, { ton: HOLZ_FRISCH });
}

/** Stapel behauener Quader. */
function steine(b: Bau, x: number, y: number, reihen: number, seed: number, gr = 9): void {
  const r = zufall(seed);
  for (let i = 0; i < reihen; i++) for (let k = 0; k < reihen - i; k++) b.form(quader(x + (k - (reihen - i - 1) / 2) * gr * 2.1, y - gr * 0.56 - i * gr * 1.12, gr, gr * 0.52, r), { f: stimme(STEIN, r() * 0.9 - 0.1), rund: 2.4, ao: 0.5, aoR: 2.4, win: 0 });
}

/** Galgen mit Rolle, Seil und hängendem Quader. */
function kran(b: Bau, x: number, y: number, q: number, lang: number): void {
  balken(b, [x, y + 6], [x, y - 44], 3.2, 71, { ton: HOLZ_FRISCH });
  balken(b, [x - q * 12, y - 38], [x + q * 42, y - 42], 2.8, 72, { ton: HOLZ_FRISCH });
  balken(b, [x, y - 16], [x + q * 24, y - 40], 2, 73, { ton: HOLZ });
  seilbund(b, x, y - 39, 5, 74);
  const X = x + q * 38, ende = y - 40 + lang;
  b.strich([[X, y - 40, 0.8], [X + 1, ende, 0.8]], SEIL);
  b.form(quader(X + 1, ende + 14, 11, 7, zufall(5)), { f: stimme(STEIN, 0.3), rund: 3, ao: 0.4, aoR: 2 });
  b.strich([[X - 7, ende + 8, 0.8], [X + 1, ende - 1, 0.8], [X + 9, ende + 8, 0.8]], SEIL);
}

/** Plane, lose über eine Stange gehängt. */
function plane(b: Bau, x: number, y: number, w: number, h: number): void {
  b.form(kurve([[x - w, y, 1], [x + w, y + 1, 1], [x + w * 0.9, y + h * 0.5], [x + w * 1.05, y + h, 1], [x + w * 0.3, y + h * 0.93], [x - w * 0.4, y + h * 1.04], [x - w * 0.95, y + h * 0.95, 1], [x - w * 1.04, y + h * 0.5]]), { f: stimme(LEINEN, -0.1), rund: 6, ao: 0.5, aoR: 4 });
  for (const u of [-0.5, 0.1, 0.6]) b.wulst(glied([[x + u * w, y + 2, 1], [x + u * w * 1.1, y + h * 0.9, 3]]), u > 0 ? 0.6 : -0.6, 3, 0.1);
}

function mauergeruest(): Ebenen {
  const b = new Bau(100, 134, 10);
  gestell(b, { stiele: [-36, 36], hoehen: [-44, -92], hoch: 128, seed: 3, dick: 2.8 });
  leiter(b, [-16, 4], [-4, -98], 6.5, 21);
  steine(b, 14, -95, 2, 6, 7);
  steine(b, 24, 5, 2, 8, 8);
  fussgras(b, -42, 42, 18, 4);
  return b.fertig();
}

function turmgeruest(): Ebenen {
  const b = new Bau(160, 348, 10);
  gestell(b, { stiele: [-62, 62], hoehen: [-62, -126, -190, -252], hoch: 296, seed: 11, dick: 3.4 });
  leiter(b, [-34, 4], [-20, -70], 7.5, 31);
  leiter(b, [26, -62], [14, -198], 7.5, 34);
  plane(b, 33, -249, 24, 44);
  steine(b, -28, -255, 2, 9, 8.5);
  kran(b, -52, -296, 1, 62);
  steine(b, 36, 5, 3, 12, 9);
  fussgras(b, -70, 70, 30, 5);
  return b.fertig();
}

function burggeruest(): Ebenen {
  const b = new Bau(530, 434, 10);
  gestell(b, { stiele: [-236, -164, -92], hoehen: [-76, -152, -228], hoch: 286, seed: 17, dick: 4 });
  gestell(b, { stiele: [92, 164, 236], hoehen: [-76, -152, -228, -304], hoch: 388, seed: 23, dick: 4 });
  balken(b, [-100, -225], [100, -226], 4.4, 90, { ton: HOLZ_FRISCH, ao: 0.6 });
  bohlen(b, -104, 104, -229, zufall(6));
  for (const q of [-1, 1]) balken(b, [q * 92, -176], [q * 40, -224], 3, 92 + q, { ton: HOLZ });
  leiter(b, [-206, 4], [-190, -84], 9, 41);
  leiter(b, [-126, -76], [-140, -160], 9, 44);
  leiter(b, [204, 4], [190, -84], 9, 47);
  leiter(b, [122, -152], [136, -236], 9, 50);
  plane(b, 200, -301, 30, 56);
  plane(b, -128, -225, 26, 48);
  kran(b, 164, -380, -1, 48);
  steine(b, -204, -231, 2, 14, 10);
  steine(b, 126, -307, 2, 15, 10);
  steine(b, -146, 5, 3, 16, 11);
  steine(b, 146, 5, 2, 18, 11);
  fussgras(b, -248, -80, 46, 6);
  fussgras(b, 80, 248, 46, 7);
  return b.fertig();
}

const stueck = (id: string, male: () => Ebenen): Stueck => ({ id: `gebaeude-paper/${id}`, bewegungen: { stand: { frames: 1, fps: 1, male } } });

export const gerueste: Stueck[] = [stueck('geruest-1', mauergeruest), stueck('geruest-3', turmgeruest), stueck('hub-geruest', burggeruest)];
