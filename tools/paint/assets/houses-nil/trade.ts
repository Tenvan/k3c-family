// Handwerk am Nil: Werkstatt, Bogner und Schmiede in fünf Stufen; Merkpunkte wie die Häuser des Waldes.
import { glied, kurve, reihe, zufall } from '../../core';
import { FEUER } from '../shared/build/flames';
import { HOLZ, HOLZ_FRISCH, KRISTALL, LEINEN, STROH, stimme } from '../shared/build/materials';
import { eimer, fass, streu } from '../houses/goods';
import { kragarm, laterne } from '../houses/openings';
import { Haus } from '../houses/sheet';
import { glutbett } from '../houses/smithy';
import { balken, stange, stirn } from '../houses/timber';
import { ROT, RUSS, STAHL } from '../houses/tones';
import { amboss, axt, hammer, saege, saegebock, werkbank } from '../houses/tools';
import { bogen, pfeil, schwert, zielscheibe } from '../houses/weapons';
import { fluegelsonne, sandfuss } from './parts';
import { anteil, block, gitter, halle, kroenung, krug, pforte, stoff, windfang } from './home';
import { vordach } from './roofs';
import { LAPIS, OCKERROT, PALMHOLZ, type Nr } from './stuffs';

export function werkstatt(nr: Nr): Haus {
  const t = anteil(nr), st = stoff(nr), traufe = -84 - 16 * t, h = new Haus(300, 214);
  block(h, { x0: -112, x1: 18, oben: traufe - 30 - 14 * t, st, seed: 10, zinnen: 6, dunkel: 0.08 });
  for (const x of [-92, -64, -36, -8]) gitter(h, x, traufe - 14 - 6 * t, 4.6, 9, st, 0.8);
  halle(h, { x0: -134, x1: 40, dach: traufe, st, seed: 12, saeulen: [-130, -88, 36], licht: 0.7 });
  saege(h, [-104, -72, 1.2, 0.8], 14);
  hammer(h, [-112, -40, 0.1, 0.7], 15);
  h.merke('rauch', -58, traufe - 60 - 21 * t);
  if (nr >= 2) krugrauch(h, -58, traufe - 34 - 14 * t, st.nr);
  block(h, { x0: 48, x1: 128, oben: traufe - 46 - 14 * t, st, seed: 16, zinnen: 4 });
  windfang(h, 100, traufe - (nr < 3 ? 50 : 58) - 16 * t, 15, 24, st, 18, -1);
  pforte(h, 88, 15, 54, st, 19);
  const y = traufe - 17 - 6 * t, kopf = nr === 5 ? st.zier : nr === 3 ? st.zier : STAHL;
  axt(h, [102, y + 9, -0.86, 0.94], 71, -1, kopf);
  hammer(h, [74, y + 9, 0.86, 0.88], 70, kopf);
  laterne(h, -60, traufe + 6, st, 'licht', { r: 92 });
  werkbank(h, -40, 0, 66, 40, 80);
  balken(h, [-66, -47, -20, -47], 2.8, 81, HOLZ_FRISCH);
  hammer(h, [-14, -46, 1.36, 0.6], 82);
  saegebock(h, 12, 3, 40, 24, 84);
  stange(h, [[-12, -29, 5.4], [36, -31, 5]], 85, PALMHOLZ);
  stirn(h, -12, -29, 5.2, 86, HOLZ_FRISCH);
  krug(h, 121, 2, 10, 33, 87);
  if (nr >= 3) { kragarm(h, [109, traufe + 40, 126, traufe + 24], st, 91); laterne(h, 122, traufe + 25, st, 'licht2', { r: 64, k: 0.85 }); }
  kroenung(h, nr, [[-96, traufe - 42 - 14 * t]], [[-20, traufe - 50 - 14 * t, 22]], 88);
  streu(h, -70, 40, 46, 90, HOLZ_FRISCH);
  sandfuss(h, -130, 130, 92);
  return h;
}

/** Kurzer Rauchabzug aus einem aufgesetzten Tonrohr. */
function krugrauch(h: Haus, x: number, y: number, s: number): void {
  h.form(kurve([[x - 8, y + 4, 1], [x - 6, y - 16], [x - 7, y - 24, 1], [x + 7, y - 24, 1], [x + 6, y - 16], [x + 8, y + 4, 1]], true, 5), { f: (_X, Y) => stimme({ g: [0.6, 0.36, 0.24], d: [0.3, 0.17, 0.12], h: [0.78, 0.52, 0.36] }, (Y - y) / 30 + 0.3), rund: 5, ao: 0.5, aoR: 4 });
  h.strich([[x - 6, y - 23, 1.6], [x + 6, y - 23, 1.6]], RUSS, { a: 0.8 + s * 0.01 });
}

export function bogner(nr: Nr): Haus {
  const t = anteil(nr), st = stoff(nr), vor = -77 - 8 * t, oben = -112 - 12 * t, h = new Haus(262, 224), x = -34, r = zufall(50);
  block(h, { x0: -98, x1: 30, oben, st, seed: 10, zinnen: 6 });
  block(h, { x0: x - 28, x1: x + 28, oben: oben - 30 - 6 * t, unten: oben - 6, st, seed: 13, anlauf: 2, zinnen: 3 });
  bogen(h, [x, oben - 8, 0, 50 + nr * 1.6], 40, PALMHOLZ, 0.07, 1.7);
  pfeil(h, [x, oben + 9, x, oben - 30], 1.7, 41, nr === 5 ? KRISTALL : nr === 3 ? st.zier : STAHL, stimme(ROT, 0.2));
  pforte(h, x + 24, 13, 54, st, 14);
  h.dunkle([[-92, -66], [-36, -66], [-36, -6], [-92, -6]], 0.45, 5);
  balken(h, [-92, -60, -38, -60], 2, 20, PALMHOLZ);
  balken(h, [-92, -14, -38, -14], 2, 21, PALMHOLZ);
  for (const [i, f] of [HOLZ_FRISCH, HOLZ, HOLZ_FRISCH].entries()) bogen(h, [-86 + i * 17, -37, -Math.PI / 2, 28], 22 + i, f, 0.095, 1.2);
  vordach(h, { x0: -100, x1: 26, y0: vor - 18, y1: vor + 3, streifen: nr > 2 ? LAPIS : OCKERROT, seed: 30 });
  laterne(h, x, vor + 6, st, 'licht', { r: 84 });
  for (let i = 0; i < 9; i++) {
    const X = 36 + i * 2, n = (r() - 0.5) * 9;
    h.strich([[X, -30, 0.9], [X + n, -52 - r() * 6, 0.9]], stimme(HOLZ, 0.5), { ao: 0.3, aoR: 1 }).strich([[X + n * 0.86, -48, 1.9], [X + n * 1.05, -57, 1.3]], stimme(i % 3 ? LEINEN : ROT, 0.3), { ao: 0.4, aoR: 1.2 });
  }
  krug(h, 44, 3, 13, 36, 51);
  zielscheibe(h, 92, 2, 25 + nr * 0.9, 52, 2 + Math.min(3, nr), nr >= 3 ? st.zier : STROH);
  kroenung(h, nr, [[14, oben - 13]], [[-80, oben - 12, 18], [18, oben - 12, 16]], 53);
  streu(h, 60, 118, 30, 56, STROH);
  sandfuss(h, -108, 116, 57);
  return h;
}

/** Schmelzofen: gemauerter Kegel mit Feuerloch; die Glut liegt am selben Merkpunkt wie in der Waldschmiede. */
function ofen(h: Haus, nr: Nr): void {
  const st = stoff(nr), x = -99, oben = -176 - 24 * anteil(nr), kegel = kurve([[x - 42, 3, 1], [x - 40, -46], [x - 24, -112], [x - 14, oben, 1], [x + 14, oben, 1], [x + 24, -112], [x + 40, -46], [x + 42, 3, 1]], true, 8);
  h.form(kegel, { f: (X, Y) => { const lage = Math.abs(((Y / 10 + 0.25 * Math.floor(X / 14)) % 1) + 0.5) < 0.08 ? -0.45 : 0, russ = Math.max(0, 1 - (Y - oben) / 60) * 0.9; return stimme(st.mauer, lage * (nr > 1 ? 1 : 0.2) + Math.sin(X * 0.31 + Y * 0.12) * 0.12 - russ); }, rund: 26, ao: 0.6, aoR: 8, win: 0 });
  for (const [y, w] of [[-52, 40], [-112, 25], [oben + 8, 16]] as const) h.form(glied([[x - w, y, 2.8], [x, y + 3, 3], [x + w, y, 2.8]]), { f: stimme(nr > 2 ? st.zier : st.mauer, nr > 2 ? 0.1 : 0.4), rund: 2.4, glanz: st.zierGlanz, ao: 0.5, aoR: 3, win: 0 });
  h.form([[x - 11, oben + 3], [x - 11, oben - 2], [x + 11, oben - 2], [x + 11, oben + 3]], { f: RUSS, rund: 1, ao: 0 });
  h.merke('rauch', x, oben - 8);
  h.form(kurve([[x - 23, -26, 1], [x - 23, -46], [x, -68], [x + 23, -46], [x + 23, -26, 1]], true, 8), { f: RUSS, rund: 5, lk: 0.5, ao: 0.7, aoR: 7 }).leuchte((X, Y) => reihe(FEUER, 0.1 + 0.36 * Math.max(0, 1 - Math.hypot(X - x, Y + 26) / 40)), 0.5);
  glutbett(h, x, -26, 44, 17, 9);
  h.form([[x - 32, -18], [x - 30, -27], [x + 30, -27], [x + 32, -18]], { f: stimme(st.mauer, 0.35), rund: 2.6, ao: 0.6, aoR: 4, win: 0 });
  h.licht(x, -38, 128, 1.45, 'glut', [1, 0.46, 0.16]);
}

export function schmiede(nr: Nr): Haus {
  const t = anteil(nr), st = stoff(nr), traufe = -92 - 10 * t, h = new Haus(304, 226);
  block(h, { x0: -52, x1: 118, oben: traufe - 24 - 10 * t, st, seed: 10, zinnen: 8, dunkel: 0.08 });
  halle(h, { x0: -58, x1: 132, dach: traufe, st, seed: 12, saeulen: [-54, 64, 128], licht: 0.8, kopf: 'knospe' });
  for (const [i, x] of [-28, -8, 12].entries()) schwert(h, [x, traufe + 14, Math.PI, 0.72], 13 + i, st.zier);
  windfang(h, 88, traufe - (nr < 3 ? 27 : 36) - 12 * t, 14, 26, st, 18);
  ofen(h, nr);
  // Blasebälge: zwei Schalen mit Leder, wie sie am Nil getreten wurden
  for (const x of [-50, -30]) h.form(kurve([[x - 10, 2, 1], [x - 11, -9], [x, -20], [x + 11, -9], [x + 10, 2, 1]], true, 6), { f: stimme({ g: [0.5, 0.31, 0.2], d: [0.26, 0.15, 0.1], h: [0.68, 0.47, 0.32] }, -0.1), rund: 7, ao: 0.6, aoR: 4 }).strich([[x, -19, 0.8], [x + 2, -60, 0.7]], stimme(LEINEN, -0.4));
  werkbank(h, 96, 0, 46, 36, 50);
  h.strich([[78, -42.4, 1.7], [98, -43.4, 1.5], [112, -42.6, 0.5]], stimme(STAHL, 0.4), { ao: 0.5, aoR: 2, glanz: 0.7 });
  amboss(h, 28, 2, 1.2, 51, nr === 1 ? STAHL : { ...st.zier, g: stimme(STAHL, -0.3) });
  h.strich([[19, -47.4, 1.7], [38, -47.6, 1.5], [52, -47, 0.7]], [0.5, 0.2, 0.1], { ao: 0 });
  h.waehle([[19, -49], [52, -48], [52, -46], [19, -46]]).leuchte((x) => reihe(FEUER, 0.42 + 0.5 * Math.max(0, 1 - Math.abs(x - 44) / 22)), 0.8);
  hammer(h, [12, 1, -0.32, 0.72], 52);
  fass(h, 62, 3, 24, 26, 53, st.zier);
  eimer(h, -6, 4, 15, 54, [0.1, 0.16, 0.2]);
  h.licht(40, -48, 74, 0.75, undefined, [1, 0.5, 0.2]);
  if (nr >= 2) laterne(h, 114, traufe + 6, st, 'licht', { r: 78 });
  if (nr >= 3) fluegelsonne(h, 6, traufe - 13 - 5 * t, 22, st);
  kroenung(h, nr, [[34, traufe - 30 - 12 * t]], [[-30, traufe - 38 - 12 * t, 18]], 55);
  sandfuss(h, -136, 130, 58);
  return h;
}
