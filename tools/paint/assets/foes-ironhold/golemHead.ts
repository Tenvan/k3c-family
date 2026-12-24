// Kopf des Lava-Golems: Keil aus Basalt mit schwerem Brauenwulst, Hörnern aus Glasfluss und einem Maul, aus dem die Lava trieft. x zur Nase, y nach unten.
import { glied, hex, klemme, kurve, mix, type Pt } from '../../core';
import { F, G, kreuz, type Abb, type P2 } from '../foes/rig';
import { glutfarbe, teil, type Glutblatt, type Teil } from './bossSheet';
import { kern, scholle, SCHLUND, type Glutlage } from './bossRock';

const GLAS = hex('#4a424e');
/** Vergrößerung des Kopfs. */
export const KOPF = 1.22;
/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 34, v: -34, l: 30 }, { u: 126, v: -26, l: 19 }];

function horn(b: Glutblatt, K: Abb, p: [number, number, number][], lk: number): void {
  b.form(glied(G(p, K), 6), { f: GLAS, rund: 18, lk, ao: 0.5, aoR: 12, glanz: 0.7 });
}

/** Unterkiefer; klappt um das Gelenk hinten auf. */
function kiefer(b: Glutblatt, K: Teil, maul: number, q: Glutlage): void {
  const J = kreuz([-60, 40], maul * 26), hin: Abb = (x, y) => K.hin(...J(x + 60, y - 40)), T: Teil = { ...K, hin, her: K.her };
  b.form(kurve(F([[-90, 20], [60, 26], [176, 40], [170, 96 + 74 * maul], [60, 116 + 60 * maul], [-70, 90]], K.hin)), { f: SCHLUND, rund: 14, ao: 0.4, heiss: (X, Y) => {
    const [x, y] = K.her(X, Y);
    return Math.min(0.84, q.k * (0.5 + 0.55 * maul) * (0.65 + 0.5 * klemme((y - 30) / 90)) * (1 - 0.3 * klemme((x - 40) / 160)) + 0.25 * kern(K, q.k, q.phase, 47)(X, Y));
  } });
  scholle(b, T, [[-120, 30], [-60, 92], [30, 104], [130, 98], [196, 82], [206, 126], [150, 176], [40, 192], [-70, 160], [-132, 90]], { seed: 401, lk: 0.9, saum: 0.6 * q.k, rund: 26 });
  for (const [x, h] of [[158, 46], [104, 30], [56, 34]]) b.form(kurve(F([[x - 16, 108, 1], [x - 3, 108 - h * 0.6], [x + 3, 104 - h, 1], [x + 15, 106, 1]], hin), true, 4), { f: GLAS, rund: 8, ao: 0.3, aoR: 6, glanz: 0.5 });
}

export function golemkopf(b: Glutblatt, kopf: Abb, maul: number, q: Glutlage): void {
  const o = kopf(0, 0), x = kopf(1, 0), K = teil(o, (Math.atan2(x[1] - o[1], x[0] - o[0]) * 180) / Math.PI, KOPF), S = (p: P2[], seed: number, ton = 0, rund = 24) => scholle(b, K, p, { seed, lk: 1, saum: 0.35 * q.k, ton, rund });
  horn(b, K.hin, [[90, -110, 34], [150, -190, 27], [226, -236, 15], [282, -232, 2]], 0.65);
  kiefer(b, K, maul, q);
  // Schädel: Hinterkopf, Wange, Schnauze, zuletzt der Brauenwulst über den Augen
  S([[-180, 50], [-196, -70], [-110, -150], [40, -168], [90, -100], [10, 20], [-60, 70]], 410, 0, 26);
  S([[-90, -10], [10, 6], [60, 40], [40, 78], [-40, 74], [-104, 40]], 411);
  S([[20, -70], [130, -76], [206, -4], [232, 52], [196, 76], [74, 64], [24, 20]], 412, 0.1, 18);
  // Augenhöhlen
  b.feinform(kurve(F([[-6, -44, 1], [30, -62], [76, -44], [74, -18, 1], [30, -12]], K.hin)), { f: SCHLUND, rund: 6, ao: 0, lk: 0.4 }, 0.8);
  b.feinform(kurve(F([[104, -38, 1], [130, -48], [158, -30], [148, -10, 1], [114, -10]], K.hin)), { f: SCHLUND, rund: 6, ao: 0, lk: 0.4 }, 0.8);
  S([[-76, -84], [30, -138], [150, -112], [200, -44], [170, -30], [92, -60], [6, -62], [-56, -40]], 413, 0.35, 14);
  S([[84, -56], [106, -50], [112, 6], [88, 8]], 414, 0.2, 10);
  for (const [zx, h] of [[176, 40], [128, 26], [76, 32]]) b.form(kurve(F([[zx - 15, 62, 1], [zx - 2, 62 + h * 0.6], [zx + 2, 66 + h, 1], [zx + 16, 60, 1]] as Pt[], K.hin), true, 4), { f: GLAS, rund: 8, ao: 0.3, aoR: 6, glanz: 0.5 });
  horn(b, K.hin, [[-60, -120, 46], [-40, -220, 37], [30, -300, 22], [110, -322, 2]], 1);
  // Lava trieft über die Lefze
  for (const [x, l, d] of [[150, 86, 9], [96, 54, 7], [30, 70, 8]]) {
    const lang = l * mix(0.7, 1.15, maul);
    b.form(glied(G([[x, 60, d], [x + 2, 60 + lang * 0.6, d * 0.55], [x + 1, 60 + lang, d * 0.8]], K.hin), 4), { f: glutfarbe(0.4), rund: 6, ao: 0, heiss: () => klemme(0.9 * q.k) });
  }
}
