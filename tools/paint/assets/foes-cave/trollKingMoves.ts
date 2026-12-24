// Troll-König: Er schultert seine Keule, geht wie einer, dem die Höhle gehört, zerschlägt den Boden, brüllt sein Volk herbei und fällt auf die Knie.
import { glatt, klemme, mix } from '../../core';
import { gangfuss, stuetzen, welle, type Stuetze } from '../foes/keys';
import { plus, richtung, type P2 } from '../foes/rig';
import { bewaffnet, schritt, type Waffenhaltung } from '../foes/skeleton';
import { MASS } from './trollKingBody';
import { KEULE } from './trollKingGear';

const K = MASS.knoechel;
/** Stand; `glut` = Glimmen von Kristall und Keulenriss, `krone` = Fall der Krone 0..1, `kzug` = Hand zum Knauf gerutscht, `faust` = ferne Hand (1 geballt, 0 offen, darunter gespreizt). */
export const STAND: Waffenhaltung = {
  hx: -10, hy: -500, pw: 4, bw: 10, dehn: 1, tw: 0, kx: 250, ky: -170, kw: -2, maul: 0.12, ohr: 0, nx: 0, ny: 0, vx: 440, vy: -470,
  anx: -196, any: -K, and: 0, afx: 200, afy: -K, afd: 0, schw: 0, weh: 0, kwi: 215, kvorn: 1, aw: 50, al: 430, kzug: 130, faust: 0, zwei: 0, keule: 1, lx: 0, ly: 0, glut: 0.6, krone: 0, fest: 0,
};
/** Abstand der zweiten Hand am Griff (zum Knauf hin). */
const GRIFF = -96;
const fertig = (h: Waffenhaltung) => bewaffnet(h, MASS, GRIFF);

/** Stand: tiefer Atem, der Kopf wendet sich, die freie Pranke öffnet und schließt sich. */
export function steht(u: number): Waffenhaltung {
  const a = 0.5 - 0.5 * welle(u);
  return fertig({ ...STAND, hy: STAND.hy + 9 * a, bw: STAND.bw + 2.6 * a, dehn: 1 + 0.028 * a, ky: STAND.ky + 7 * a, kx: STAND.kx + 7 * welle(u, 1, 0.6), kw: STAND.kw + 5 * welle(u, 1, 0.38), maul: 0.08 + 0.24 * a, ohr: 12 * Math.max(0, welle(u, 1, 0.72)) ** 8, kwi: STAND.kwi + 2.2 * welle(u, 1, 0.55), faust: 0.25 + 0.35 * welle(u, 1, 0.8), al: STAND.al + 8 * a, vx: STAND.vx + 12 * welle(u, 1, 0.3), vy: STAND.vy + 18 * a, schw: 2.4 * welle(u, 1, 0.45), weh: 5 * welle(u, 1, 0.3), glut: 0.5 + 0.35 * a });
}

/** Schwerer Gang: Jeder Tritt lässt Wanst, Bart und Mantel nachschwingen. */
export function lauf(u: number, weg: number): Waffenhaltung {
  const m = { weg, stand: 0.56, hub: 104 }, n = gangfuss(u, schritt(MASS, { ...m, vorn: 268 })), f = gangfuss(u + 0.5, schritt(MASS, { ...m, vorn: 306 })), k = welle(u, 1, 0.04);
  return fertig({
    ...STAND, hx: 0, hy: -494 + 17 * welle(u, 2, 0.1) + 6 * welle(u, 4, 0.06), pw: 6 + 3 * k, bw: 15 + 3.5 * welle(u, 2, 0.16), dehn: 1 - 0.028 * welle(u, 2, 0.12), ky: STAND.ky + 13 * welle(u, 2, 0.22), kw: -5 + 5 * welle(u, 2, 0.26), maul: 0.18 + 0.14 * welle(u, 2, 0.17),
    ohr: 8 * welle(u, 2, 0.34), tw: -26 * k, aw: 50 - 8 * k, al: 430 + 10 * welle(u, 2, 0.2), kwi: 215 + 4 * welle(u, 2, 0.24), vx: 380 + 140 * k, vy: -480 - 60 * k,
    anx: n.x, any: n.y, and: n.dreh, afx: f.x, afy: f.y, afd: f.dreh, schw: -7 + 8 * welle(u, 2, 0.32), weh: 11 + 11 * welle(u, 2, 0.36),
  });
}

/** Die Keule trifft auf Bild 6 den Boden. */
export const SCHLAG = 6;
export const SCHLAGBILDER = 14;
const SCHLAEGE: Stuetze<Waffenhaltung>[] = [
  [0, {}],
  [1.4, { hx: -34, hy: -478, bw: 14, aw: 84, al: 390, kwi: 222, kzug: 60, vx: 330, vy: -640, kw: 8, maul: 0.1, schw: -5, weh: -6 }],
  [3, { hx: -74, hy: -516, bw: -4, pw: -3, dehn: 1.04, aw: 144, al: 430, kwi: 240, kzug: 0, zwei: 1, kw: -10, maul: 0.7, afx: 236, afy: -130, afd: -16, schw: 7, weh: -14, glut: 1 }],
  [4.6, { hx: -84, hy: -528, bw: -12, pw: -6, dehn: 1.06, aw: 166, al: 420, kwi: 251, maul: 1, kw: -12, afx: 268, afy: -186, afd: -22, schw: 4, weh: -4, ohr: -16, glut: 1.4 }, 'aus'],
  // Hüfte und Arme sind schon vorn, die Keule hängt noch nach
  [5, { hx: -10, hy: -496, bw: 9, pw: 1, dehn: 1.03, aw: 129, al: 470, kwi: 211, kw: -6, afx: 330, afy: -130, afd: -16, and: 8, any: -76, schw: 8, weh: -20, ohr: 14 }, 'wucht'],
  [SCHLAG, { hx: 92, hy: -410, bw: 40, pw: 18, dehn: 0.96, ky: -232, kw: -22, aw: 40, al: 520, kwi: 58, afx: 384, afy: -K, afd: 0, and: 30, any: -116, maul: 0.7, schw: 13, weh: -30, ohr: 26 }, 'gerade'],
  [7, { hy: -388, bw: 44, dehn: 0.93, kwi: 61, schw: 17, weh: -8, maul: 0.5 }, 'aus'],
  [8.8, { hy: -400, bw: 42, kwi: 58, schw: 4, weh: 8, glut: 0.9 }],
  [11, { hx: 34, hy: -474, bw: 24, pw: 9, dehn: 1, ky: -190, kw: -8, aw: 74, al: 420, kwi: 148, zwei: 1, and: 6, any: -76, afx: 300, afy: -100, afd: -12, schw: 12, weh: -8, maul: 0.3, vx: 420, vy: -560 }],
  [13, { hx: -6, hy: -494, bw: 12, pw: 5, kx: 250, ky: -172, aw: 54, al: 420, kwi: 212, kzug: 100, zwei: 0, and: 0, any: -K, afx: 206, afy: -K, afd: 0, schw: -6, weh: 6, ohr: 0, vx: 446, vy: -480, glut: 0.7 }],
  [14, STAND, 'aus'],
];
export const schlaegt = (i: number): Waffenhaltung => {
  const h = stuetzen(SCHLAEGE, STAND, i), z = Math.sin(i * 7) * glatt(3.4, 3.9, i) * glatt(5, 4.6, i);
  return fertig({ ...h, kvorn: i > 3.4 && i < 5.5 ? 0 : 1, kwi: h.kwi + 1.6 * z });
};

/** Ruf: Er rammt die Keule in den Boden, stützt sich darauf, wirft den Kopf zurück und brüllt; aus dem Boden antwortet Glut. */
export const RUFBILDER = 14;
/** Auf diesem Bild ist er am lautesten: Hier erscheint sein Volk. */
export const RUF = 6;
/** Bild, auf dem die Keule steht, und wo ihre Spitze im Boden steckt. */
export const RAMMT = 4;
export const SPITZE: P2 = [386, -14];
const RUFEN: Stuetze<Waffenhaltung>[] = [
  [0, {}],
  [1.8, { hx: -30, hy: -512, bw: 0, pw: -2, dehn: 1.03, kw: -8, maul: 0.4, aw: 92, al: 410, kwi: 216, kzug: 40, vx: 480, vy: -640, schw: 5, weh: -8, glut: 0.4 }],
  [3, { hx: 10, bw: 8, aw: 84, al: 500, kwi: 104, kzug: 0, schw: -10, weh: 16, fest: 0.2 }],
  [RAMMT, { hx: 20, hy: -462, bw: 20, pw: 8, dehn: 0.97, ky: -190, kw: 4, maul: 0.3, aw: 58, al: 500, kwi: 3, tw: 20, vx: 460, vy: -500, schw: -14, weh: 22, glut: 1.2, fest: 1 }, 'gerade'],
  [5.6, { hx: -6, hy: -500, bw: -2, pw: -2, dehn: 1.06, kx: 246, ky: -206, kw: -31, maul: 1, vx: 590, vy: -930, tw: 46, kwi: 5, faust: -0.9, schw: 4, weh: 14, ohr: -22, glut: 1.7 }, 'aus'],
  // Das Brüllen steigert sich: Er lehnt sich immer weiter zurück, drückt die Keule von sich und zieht die Hand zur Faust
  [7.4, { hx: -40, hy: -512, bw: -12, pw: -5, dehn: 1.09, kx: 232, ky: -214, kw: -42, vx: 520, vy: -1080, kwi: -7, schw: 7, weh: 16, ohr: -30, faust: 0.1, glut: 2 }],
  [9, { hx: -26, hy: -500, bw: -7, kw: -36, vx: 560, vy: -960, kwi: -1, schw: 4, weh: 6, faust: 1 }],
  [11, { hx: 10, hy: -486, bw: 12, pw: 6, dehn: 1, kx: 250, ky: -172, kw: 2, maul: 0.3, aw: 76, al: 420, kwi: 120, tw: 0, faust: 0.4, vx: 440, vy: -520, schw: -8, weh: -10, ohr: 6, glut: 0.9, fest: 0 }],
  [12.8, { hx: -10, hy: -500, aw: 54, al: 420, kwi: 212, kzug: 100, schw: 5, weh: 5 }],
  [14, STAND, 'aus'],
];
export function ruft(i: number): Waffenhaltung {
  const h = stuetzen(RUFEN, STAND, i), k = h.maul > 0.9 ? 1 : 0, bebt = glatt(6.8, 7.6, i) * glatt(9.9, 9.2, i) * Math.cos(Math.PI * i), f = fertig({ ...h, hx: h.hx + 9 * bebt, ky: h.ky + 8 * bebt, kw: h.kw + 1.8 * k * Math.sin(i * 2.7) + 3 * bebt, weh: h.weh + 7 * k * Math.sin(i * 2.2), vx: h.vx + 8 * k * Math.sin(i * 3.1), glut: h.glut + 0.25 * k * Math.sin(i * 2.5) });
  // Die Keule schwenkt um ihre Spitze im Boden, die Hand geht mit
  const [x, y] = plus(SPITZE, richtung(h.kwi, -KEULE));
  return { ...f, nx: mix(f.nx, x, h.fest), ny: mix(f.ny, y, h.fest) };
}

const STERBEN: Stuetze<Waffenhaltung>[] = [
  [0, { bw: 14 }],
  [1.4, { hx: -64, hy: -500, bw: -12, pw: -6, kw: -28, maul: 1, aw: 74, al: 390, kwi: 214, kzug: 60, vx: 560, vy: -900, afx: 226, afy: -110, afd: -18, ohr: 24, schw: 16, weh: -22, glut: 1.4 }, 'aus'],
  [3.8, { hx: -120, hy: -470, bw: 8, pw: 2, kw: 10, maul: 0.7, aw: 40, al: 400, kwi: 234, kzug: 0, vx: 330, vy: -520, afx: 80, afy: -K, afd: 0, anx: -290, and: 10, any: -76, ohr: -10, schw: -8, weh: 10, glut: 0.8 }],
  [7, { hx: -110, hy: -310, bw: 28, pw: 10, kw: 24, vx: 300, vy: -200, anx: -336, any: -78, and: 58, afx: 110, ohr: -26, maul: 0.4, glut: 0.4, aw: 30, al: 470 }, 'wucht'],
  [12, { hy: -290, bw: 48, kw: 40, vx: 340, vy: -110, ohr: -46, maul: 0.2, glut: 0 }],
];
const roh = (i: number) => fertig(stuetzen(STERBEN, STAND, i));
/** Beim Einknicken entgleitet ihm die Keule, kurz darauf rollt die Krone. */
const LOS = 3.8;
export function stirbt(i: number): Waffenhaltung {
  const h = { ...roh(i), krone: klemme((i - 5.2) / 5) };
  if (i <= LOS) return h;
  const m = roh(LOS), fall = klemme((i - LOS) / 2.6);
  return { ...h, keule: 0, kvorn: 0, kwi: mix(m.kwi, 268, fall), lx: m.nx - 150 * fall, ly: mix(m.ny, -104, fall * fall) };
}
