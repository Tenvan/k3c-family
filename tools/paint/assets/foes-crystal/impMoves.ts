// Splitterwicht: hüpfender Lauf, zappeliger Stand, Sprunghieb mit der Scherbe, Zerplatzen in der Luft.
import { gangfuss, stuetzen, welle, type Stuetze } from '../foes/keys';
import { TAU } from '../foes/rig';
import { bewaffnet, schritt } from '../foes/skeleton';
import { MASS, type Wichthaltung } from './impBody';

const K = MASS.knoechel;
export const STAND: Wichthaltung = {
  hx: -14, hy: -296, pw: 6, bw: 18, dehn: 1, tw: 0, kx: 66, ky: -150, kw: 2, maul: 0.2, ohr: 0, nx: 0, ny: 0, vx: 250, vy: -330,
  anx: -96, any: -K, and: 0, afx: 92, afy: -K, afd: 0, schw: 0, weh: 0, kwi: 112, kvorn: 1, aw: 22, al: 236, zwei: 0, keule: 1, lx: 0, ly: 0, grins: 0.7, glut: 1, ph: 0, bruch: 0,
};
const fertig = (h: Wichthaltung) => ({ ...h, ...bewaffnet(h, MASS, 0) }) as Wichthaltung;

/** Stand: Er wippt auf den Zehen, legt den Kopf schief, winkt mit den Klauen heran und fuchtelt mit der Scherbe. */
export function steht(p: number): Wichthaltung {
  const w = welle(p, 2, 0.05), hoch = 0.5 + 0.5 * w, zuck = Math.max(0, welle(p, 1, 0.72)) ** 10;
  return fertig({
    ...STAND, hx: STAND.hx + 12 * welle(p, 1, 0.2), hy: STAND.hy + 24 - 46 * hoch, bw: 17 + 3 * welle(p, 2, 0.2), dehn: 1 + 0.03 * w, kw: 2 + 9 * welle(p, 1, 0.3), ky: STAND.ky - 7 * welle(p, 2, 0.16), ohr: -5 * welle(p, 2, 0.22) + 22 * zuck, maul: 0.2 + 0.5 * Math.max(0, welle(p, 1, 0.45)),
    vx: 292 + 16 * welle(p, 2, 0.1), vy: -440 - 44 * welle(p, 2, 0.32), aw: 16 + 8 * welle(p, 1, 0.55), kwi: 98 + 11 * welle(p, 2, 0.4), weh: 7 * welle(p, 2, 0.25), any: -K - 14 * hoch, and: 15 * hoch, afy: -K - 9 * hoch, afd: 10 * hoch, grins: 0.65 + 0.4 * welle(p, 1, 0.45), glut: 0.88 + 0.12 * w, ph: p,
  });
}

/** Hüpfen: kurz und hart am Boden, dann mit angezogenen Beinen durch die Luft. Beide Füße stehen, solange sie den Boden berühren, still auf ihm. */
const BODEN = 0.28;
const VERSATZ = 0.07;
export function huepft(p: number, weg: number): Wichthaltung {
  const m = schritt(MASS, { weg, stand: BODEN, hub: 200, vorn: 176 }), n = gangfuss(p, m), f = gangfuss(p - VERSATZ, { ...m, vorn: 196 }), mitte = (BODEN + VERSATZ) / 2, hoch = 0.5 - 0.5 * welle(p, 1, mitte), steigt = Math.sin(TAU * (p - mitte));
  return {
    ...STAND, hx: 4, hy: -252 - 250 * hoch, pw: 10 + 10 * steigt, bw: 28 + 13 * steigt, dehn: 0.93 + 0.12 * hoch, kw: -8 - 12 * steigt, ky: STAND.ky + 12 * steigt, ohr: -26 * Math.sin(TAU * (p - mitte - 0.06)) - 6, maul: 0.3 + 0.5 * hoch,
    ...hand(-128 - 70 * steigt, -376 - 250 * hoch + 60 * steigt), kwi: 236 + 22 * Math.sin(TAU * (p - mitte - 0.1)), vx: 200 + 66 * steigt, vy: -440 - 250 * hoch - 50 * steigt,
    anx: n.x, any: n.y - 60 * luft(p), and: n.dreh, afx: f.x, afy: f.y - 60 * luft(p - VERSATZ), afd: f.dreh, weh: -22 * Math.sin(TAU * (p - mitte - 0.1)), grins: 0.9, ph: p,
  };
}
const hand = (nx: number, ny: number) => ({ nx, ny });
/** Zieht den Fuß in der Luft zusätzlich an, am Boden genau 0. */
function luft(u: number): number {
  const p = ((u % 1) + 1) % 1;
  return p < BODEN ? 0 : Math.sin((Math.PI * (p - BODEN)) / (1 - BODEN)) ** 2;
}

/** Der Hieb sitzt auf Bild 6. */
export const HIEB = 6;
export const HIEBBILDER = 14;
const ANGRIFF: Stuetze<Wichthaltung>[] = [
  [0, {}],
  [1.5, { hx: -64, hy: -206, bw: 40, pw: 16, dehn: 0.92, kw: -20, ohr: -34, maul: 0, grins: 1, aw: -46, al: 232, kwi: 168, vx: 210, vy: -250, and: 12, any: -K - 8, weh: -10 }],
  // Hoch in der Luft liegt die Scherbe weit hinter Kopf und Ohren
  [3.2, { hx: 60, hy: -490, bw: 2, pw: 0, dehn: 1.1, kw: -4, ohr: 24, maul: 0.6, aw: -122, al: 288, kwi: 222, vx: 280, vy: -690, anx: -90, any: -250, and: 54, afx: 150, afy: -300, afd: 14, weh: 20 }, 'aus'],
  [4.2, { hx: 200, hy: -545, bw: -4, kw: 4, ohr: 10, maul: 1, aw: -130, kwi: 232, anx: 50, any: -330, and: 40, afx: 320, afy: -290, afd: -10, weh: 6 }],
  // Er kippt schon in den Hieb, die Scherbe kommt über den Scheitel nach vorn
  [5, { hx: 330, hy: -420, bw: 24, pw: 10, dehn: 1.04, kw: -10, ohr: 30, aw: -222, al: 290, kwi: 146, vx: 420, vy: -480, anx: 120, any: -200, and: 40, afx: 470, afy: -170, afd: -8, weh: 22 }],
  [HIEB, { hx: 420, hy: -244, bw: 50, pw: 22, dehn: 0.96, kw: -26, ohr: 40, maul: 0.9, aw: -300, al: 280, kwi: 72, vx: 450, vy: -300, anx: 280, any: -K - 20, and: 22, afx: 540, afy: -K, afd: 0, weh: 30 }, 'gerade'],
  [7, { hy: -206, bw: 58, dehn: 0.9, aw: -304, kwi: 62, ohr: -26, weh: -14, maul: 0.5 }, 'aus'],
  [8.4, { hy: -226, bw: 52, ohr: 8, weh: 4, maul: 1, kw: -14 }],
  // Er zieht die Scherbe heraus und hüpft kichernd zurück
  [10.6, { hx: 190, hy: -400, bw: 12, pw: 4, dehn: 1.04, kw: 4, ohr: 26, aw: -330, al: 236, kwi: 130, vx: 390, vy: -500, anx: 70, any: -170, and: 30, afx: 270, afy: -150, afd: -8, weh: 12 }],
  [12.6, { ...STAND, hy: -244, dehn: 0.94, bw: 26, aw: -338, ohr: -18, weh: -8, maul: 0.5 }],
  [HIEBBILDER, { ...STAND, aw: -338 }, 'aus'],
];
export const schlaegt = (i: number): Wichthaltung => fertig({ ...stuetzen(ANGRIFF, STAND, i), ph: i / HIEBBILDER });

/** Bild, in dem er zerplatzt: hoch in der Luft, wohin ihn der Treffer schleudert. */
export const BRICHT = 4.2;
const STERBEN: Stuetze<Wichthaltung>[] = [
  [0, {}],
  [1.2, { hx: -70, hy: -330, bw: -22, pw: -8, kw: -34, ohr: 40, maul: 1, grins: 0.1, aw: -40, kwi: 190, vx: 330, vy: -560, anx: -60, any: -90, and: 20, afx: 130, afy: -150, afd: -24, weh: 26 }, 'aus'],
  [BRICHT, { hx: -190, hy: -470, bw: -46, pw: -30, kw: -10, ohr: -14, aw: -80, kwi: 250, vx: 110, vy: -760, anx: -110, any: -330, and: -20, afx: 60, afy: -390, afd: -40 }, 'aus'],
];
export const stirbt = (i: number): Wichthaltung => ({ ...fertig(stuetzen(STERBEN, STAND, Math.min(i, BRICHT))), bruch: Math.max(0, (i - BRICHT) / 16), glut: i < BRICHT ? 1 + i * 0.12 : 0, ph: i / 16 });
