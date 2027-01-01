// Schabracke, Sattel und der Umhang über der Kruppe.
import { fbm, glatt, klemme, mix3, type Gl, type Pt } from '../../core';
import type { Abb } from './chain';
import { GOLD, LEDER, SCHABRACKE, UMHANG } from './measures';
import type { Haltung } from './pose';
import type { Figurenblatt } from './sheet';

const DECKE: Pt[] = [[470, 404], [580, 420], [700, 388], [724, 470], [716, 560], [690, 628, 1], [600, 640], [486, 622, 1], [462, 520]];
const SATTEL: Pt[] = [[480, 392], [520, 414], [600, 420], [676, 392], [704, 352], [716, 372], [704, 420], [640, 446], [540, 448], [476, 430], [462, 380]];

export function schabracke(b: Figurenblatt, h: Haltung): void {
  const { D } = h;
  b.teil('schabracke').flaeche(DECKE, D, {
    f: (X, Y) => {
      const [x, y] = h.rD(X, Y);
      return mix3(SCHABRACKE[0], SCHABRACKE[1], fbm(x / 50, y / 30, 3, 8));
    }, rund: 26, ao: 0.4, win: 1.5,
  });
  b.falte([[540, 430, 8], [530, 630, 14]], D, 0.6, 10).falte([[660, 430, 8], [668, 630, 12]], D, 0.6, 10);
  b.zug([[480, 606, 9], [600, 624, 9], [696, 612, 9]], D, GOLD, { glanz: 0.6 }).zug([[482, 588, 2.5], [600, 606, 2.5], [702, 594, 2.5]], D, GOLD);
  for (let i = 0; i < 15; i++) {
    const x = 488 + i * 14, v = Math.sin((i / 14) * 3.1) * 14, schwung = h.franse(i), franse: Abb = (a, q) => {
      const [X, Y] = D(a, q);
      return [X - schwung * glatt(622, 658, q), Y];
    };
    b.zug([[x, 622 + v, 3], [x - 1, 644 + v, 2]], franse, GOLD);
  }
  b.teil('sattel').flaeche(SATTEL, h.R, { f: LEDER, rund: 14 });
}

const MANTEL: Pt[] = [
  [556, 176], [510, 200], [476, 262], [440, 330], [378, 384], [290, 420], [206, 470], [150, 540], [92, 588, 1], [128, 622], [170, 616], [196, 664], [254, 644], [292, 688],
  [350, 652], [392, 672], [436, 610], [500, 520], [548, 420], [586, 300], [596, 214],
];
/** Falten vom Hals zum Saum: Grate (+) und Täler (-). */
const FALTEN: [Gl[], number][] = [
  [[[540, 210, 5], [470, 340, 12], [330, 450, 18], [180, 580, 14]], 1], [[[556, 230, 5], [500, 380, 12], [380, 500, 18], [250, 640, 16]], 1],
  [[[570, 260, 5], [540, 390, 10], [450, 520, 16], [350, 650, 14]], 1], [[[548, 220, 4], [486, 360, 9], [356, 476, 12], [210, 620, 12]], -0.9],
  [[[564, 250, 4], [522, 390, 9], [420, 510, 12], [300, 660, 12]], -0.9], [[[580, 280, 4], [560, 400, 8], [490, 510, 10], [410, 640, 10]], -0.8],
];
export const SAUM: Gl[] = [[98, 592, 6], [130, 616, 6], [170, 612, 6], [198, 656, 6], [252, 638, 6], [294, 680, 6], [350, 645, 6], [390, 664, 6], [432, 606, 5]];

export function umhang(b: Figurenblatt, h: Haltung): void {
  const { U, rU } = h, t = b.tracht.umhang ?? {};
  b.teil('umhang').flaeche(MANTEL, U, {
    stoff: 'umhang', rund: 40, ao: 0.5, aoR: 22,
    f: (X, Y) => {
      const [x, y] = rU(X, Y);
      return mix3(UMHANG[0], UMHANG[1], klemme(fbm(x / 70, y / 50, 3, 9) * 0.9 - 0.12));
    },
    // Striche folgen dem Fall des Stoffs
    win: (X, Y) => {
      const [x, y] = rU(X, Y), a = U(x, y), c = U(x - 20, y + 20);
      return (x < 400 ? 0.35 : 0) - 0.006 + Math.atan2(c[1] - a[1], c[0] - a[0]);
    },
  });
  FALTEN.forEach(([p, k], i) => {
    const v = k * h.falte(i % 3);
    b.falte(p, U, v, 9, v * 0.22);
  });
  t.muster?.(b, h);
  if (t.saum) t.saum(b, h);
  else b.zug(SAUM, U, GOLD, { glanz: 0.5 });
}
