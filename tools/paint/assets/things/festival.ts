// Fest: Himmelslaterne aus Papier, Seerose auf dem Wasser und Fackel am Ufer. Licht und Flammen liegen in der Glut.
import { Blatt, glied, hash2, hex, klemme, kurve, mix3, type Ebenen, type Gl, type Pt, type Stueck } from '../../core';
import { fertig, GOLD, holz, inUnits, lage, SEIL, stein, stoff, stueck, type P2 } from './common';
import { Glut, GLUT_WEISS } from './glow';
import { brocken } from './rock';

const TAU = Math.PI * 2, PAPIER = stoff(hex('#e2532f'), hex('#8c2320'), 9, 4), WARM: [number, number, number] = [1, 0.55, 0.2];

/** Papierlaterne mit Rippen, Goldkappen und Quaste; schwingt um die Aufhängung. */
function laterne(i: number, n: number): Ebenen {
  const b = new Blatt(66, 74, 7, -33, -58), t = i / n, w = 0.075 * Math.sin(TAU * t), l = lage(0, -40, w);
  b.strich(l.gl([[-2.6, 0.6, 0.6], [0, -2.6, 0.6], [2.6, 0.6, 0.6]]), GOLD, { glanz: 0.8 });
  const leib: Pt[] = [[-6, 2, 1], [-13, 7], [-15.4, 14.6], [-12.6, 22.6], [-6, 27, 1], [6, 27, 1], [12.6, 22.6], [15.4, 14.6], [13, 7], [6, 2, 1]];
  b.form(kurve(l.pt(leib)), { f: PAPIER, rund: 8, win: (x) => 1.57 - x / 26 });
  for (const v of [6, 10.4, 14.8, 19.2, 23.4]) { const h = 15.6 * Math.sqrt(Math.max(0, 1 - ((v - 14.6) / 15.4) ** 2)); b.wulst(glied(l.gl([[-h, v - 0.6, 0.5], [0, v + 1, 0.6], [h, v - 0.6, 0.5]])), 0.9, 0.7, 0.12); }
  for (const [v, r] of [[1.4, 6.4], [27.4, 6]]) b.form(kurve(l.pt([[-r, v - 1.5, 1], [r, v - 1.5, 1], [r - 0.6, v + 1.6, 1], [-r + 0.6, v + 1.6, 1]])), { f: GOLD, rund: 1.2, ao: 0.6, aoR: 1.4, glanz: 1 });
  const q = lage(...l.p(0, 28.6), w * 0.4 - 0.12 * Math.sin(TAU * (t - 0.14)));
  b.strich(q.gl([[0, 0, 0.7], [0, 3, 0.7]]), GOLD, { glanz: 0.6 });
  for (const u of [-1.5, -0.5, 0.5, 1.5]) b.strich(q.gl([[u * 0.6, 3, 0.8], [u, 6.4, 0.8], [u * 1.4, 10.6, 0.3]]), mix3(GOLD, hex('#c8321f'), 0.55), { ao: 0.3, aoR: 0.8 });
  const e = fertig(b), g = new Glut(e), fl = 0.92 + 0.08 * Math.sin(TAU * t * 2) + 0.05 * Math.sin(TAU * t * 3 + 1), [mx, my] = l.p(0, 15.6);
  g.eigen((x, y) => fl * (0.35 + 0.75 * klemme(1 - Math.hypot(x - mx, (y - my) * 0.9) / 17)), [1, 0.86, 0.62]);
  g.schein(mx, my, 31, WARM, 0.42 * fl, 1.8).schein(mx, my + 2, 10, [1, 0.82, 0.45], 0.62 * fl, 1.5);
  return e;
}

/** Seerose: Schwimmblatt, zwei Kränze Blütenblätter, in der Mitte ein Kerzenlicht. */
function seerose(i: number, n: number): Ebenen {
  const b = new Blatt(72, 58, 8, -36, -42), t = i / n, hub = 0.7 * Math.sin(TAU * t), l = lage(0, -3 + hub, 0.03 * Math.sin(TAU * t + 1));
  b.form(kurve(l.pt([[-23, 0], [-15, -3.6], [0, -4.8], [16, -3.6], [23, 0], [15, 3.4], [4, 4.4], [0.6, 1.4, 1], [-3, 4.6], [-15, 3.4]])), { f: (x, y) => mix3(hex('#3f7a4a'), hex('#1c4433'), klemme(0.4 + y / 9 + 0.25 * Math.sin(x * 1.1))), rund: 1.8, glanz: 0.5, win: 0 });
  for (const u of [-16, -8, 8, 16]) b.strich(l.gl([[u * 0.2, 0.4, 0.4], [u, u < 0 ? -0.8 : -0.4, 0.2]]), hex('#7fb070'), { a: 0.7 });
  const oeffne = 1 + 0.05 * Math.sin(TAU * t);
  const kranz = (m: number, lang: number, breit: number, weit: number, y: number, hell: number) => {
    for (const k of Array.from({ length: m }, (_v, j) => j).sort((a, c) => Math.abs(c - (m - 1) / 2) - Math.abs(a - (m - 1) / 2))) {
      const w = ((k / (m - 1)) * 2 - 1) * weit * oeffne, q = lage(...l.p(Math.sin(w) * 3.4, y), w), f = mix3(hex('#e7a4c8'), hex('#fff0f6'), hell);
      b.form(kurve(q.pt([[-1, 0.6, 1], [-breit, -lang * 0.45], [-breit * 0.6, -lang * 0.8], [0, -lang, 1], [breit * 0.6, -lang * 0.8], [breit, -lang * 0.45], [1, 0.6, 1]])), { f: (_x, v) => mix3(f, hex('#b8559a'), klemme((v + lang * 0.75 - y + 3) / (lang * 0.8)) * 0.7), rund: 1.6, ao: 0.55, aoR: 1.6, win: w + 1.57 });
    }
  };
  kranz(7, 17, 3.6, 1.28, -1.4, 0.15);
  kranz(6, 14.6, 3.6, 0.8, -1, 0.6);
  kranz(3, 9.4, 3.4, 0.62, 0, 0.95);
  const e = fertig(b), g = new Glut(e), fl = 0.9 + 0.1 * Math.sin(TAU * t * 2 + 1), [x, y] = l.p(0, -8.4);
  g.eigen((u, v) => 0.16 + 0.5 * fl * klemme(1 - Math.hypot(u - x, v - y) / 15), [1, 0.86, 0.72]).schein(x, y, 25, [1, 0.62, 0.42], 0.34 * fl, 1.8).schein(x, y, 5.6, GLUT_WEISS, 0.75 * fl, 1.2);
  return e;
}

/** Uferfackel: Bambusstab mit Bastwicklung und Eisenkorb. */
function fackel(i: number, n: number): Ebenen {
  const b = new Blatt(64, 124, 6, -32, -112), stab = holz(71, 1.57, hex('#9a8248'), hex('#55452a'), hex('#c9b270'));
  b.form(glied([[0.4, 5, 2.4], [0, -24, 2.2], [0.3, -50, 2.1]]), { f: stab, rund: 2, win: 1.57 });
  for (const y of [-10, -25, -39]) b.form(glied([[-2.4, y, 0.9], [2.7, y + 0.2, 0.9]]), { f: hex('#6d5a30'), rund: 0.8, ao: 0.5, aoR: 1 });
  for (let k = 0; k < 4; k++) b.strich([[-2.9, -44 - k * 1.9, 1], [0.2, -43 - k * 1.9, 1.2], [3.2, -44.4 - k * 1.9, 1]], mix3(hex('#a83226'), SEIL, k % 2 ? 0.7 : 0), { ao: 0.5, aoR: 1 });
  b.strich([[2.8, -44, 0.9], [6, -38, 0.8], [5 + Math.sin((TAU * i) / n), -31, 0.4]], hex('#a83226'), { ao: 0.4, aoR: 1 });
  b.form(kurve([[-3.4, -51, 1], [-6.4, -58], [-6.8, -63, 1], [6.8, -63, 1], [6.4, -58], [3.4, -51, 1]]), { f: stoff(hex('#4a3426'), hex('#1d1512'), 4, 3), rund: 3, ao: 0.6, aoR: 2 });
  for (const u of [-5.4, 0, 5.4]) b.strich([[u * 0.5, -51.4, 0.9], [u * 1.1, -58, 0.9], [u * 1.3, -65, 0.8]] as Gl[], hex('#59595f'), { glanz: 0.8, ao: 0.5, aoR: 1 });
  b.strich([[-7.4, -61.6, 0.9], [0, -60.6, 1], [7.4, -61.6, 0.9]], hex('#59595f'), { glanz: 0.8, ao: 0.5, aoR: 1 });
  for (const [x, w, h, s] of [[-5, 8, 5, 5], [5, 9, 6, 6]]) brocken(b, { x, y: 5, b: w, h, n: 10, seed: s, f: stein(s, 0.3) });
  const e = fertig(b), g = new Glut(e), t = i / n, fl = 0.9 + 0.1 * Math.sin(TAU * t * 2) + 0.06 * Math.sin(TAU * t * 3 + 2);
  g.eigen((x, y) => 0.75 * fl * klemme(1 - Math.hypot(x, y + 64) / 34) ** 1.4, [1, 0.68, 0.36]).schein(0, -72, 32, [1, 0.5, 0.18], 0.42 * fl, 1.9);
  g.flamme(0, -60, 30, 5.6, t, 3, 0.05);
  for (let k = 0; k < 7; k++) { const p = (t + hash2(k, 5)) % 1; g.strich((hash2(k, 6) - 0.5) * 9 + 5 * p * Math.sin(k + p * 5), -76 - 28 * p, -1.57, 1.4 * (1 - p) + 0.5, 0.7, [1, 0.72 - 0.35 * p, 0.25], 1 - p, k, { form: 2, var: 0 }); }
  return e;
}

const licht = (p: P2) => () => inUnits({ licht: p });
export const feststuecke: Stueck[] = [
  stueck('objekte/fest-laterne', { idle: { frames: 12, fps: 8, male: laterne, punkte: licht([0, -24]) } }),
  stueck('objekte/fest-bluete', { idle: { frames: 8, fps: 5, male: seerose, punkte: licht([0, -11]) } }),
  stueck('objekte/fest-fackel', { idle: { frames: 12, fps: 12, male: fackel, punkte: licht([0, -72]) } }),
];
