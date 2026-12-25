// Rumpf mit Hals und der Kopf eines edlen Pferds; Umriss und Farben kommen aus dem Bau.
import { glatt, hex, mix, mix3, type RGB } from '../../core';
import type { Abb } from '../king/chain';
import type { Haltung } from '../king/pose';
import type { Figurenblatt } from '../king/sheet';
import { kopfAbb, kopfRueck, type Bau } from './build';

export function rumpf(b: Figurenblatt, h: Haltung, B: Bau): void {
  const { N, R } = h, schulter: Abb = (x, y) => {
    const [X, Y] = R(x, y);
    return [X + h.vn.rel * 0.16 * glatt(440, 620, y), Y];
  };
  b.teil('rumpf').flaeche(B.rumpf, N, {
    f: (x, y) => B.fell(...h.rN(x, y)), rund: 78, win: (X, Y) => {
      const [x, y] = h.rN(X, Y);
      return x > 740 && y < 470 ? 2.2 : 0.25 + (y - 550) / 700;
    },
  });
  // Schulterblatt, Oberarm, Halsmuskel, Drosselrinne
  b.falte([[752, 476, 18], [796, 536, 50], [802, 616, 50], [742, 668, 38]], schulter, 0.55, 30, 0.05).falte([[716, 470, 10], [742, 560, 14], [738, 650, 12]], schulter, -0.55, 16, -0.14);
  b.falte([[790, 330, 12], [838, 400, 20], [852, 490, 18]], N, 0.24, 24, 0.03).falte([[894, 300, 9], [876, 380, 15], [846, 450, 13]], N, -0.5, 12, -0.14);
  // Rippen, Flanke, Kruppe, Bauch
  b.falte([[560, 520, 60], [640, 600, 60], [560, 640, 40]], R, 0.35, 40, 0.04).falte([[430, 480, 14], [452, 600, 16], [430, 660, 12]], R, -0.7, 18, -0.16);
  b.falte([[330, 460, 50], [330, 560, 60]], R, 0.45, 34, 0.06).falte([[500, 690, 14], [640, 706, 16], [760, 692, 12]], R, -0.5, 16, -0.2);
  for (let i = 0; i < 4; i++) b.falte([[498 + i * 44, 570, 4], [492 + i * 44, 630, 6], [506 + i * 44, 672, 4]], R, 0.22, 10, 0.03);
}

/** Ohr, das sich um seinen Ansatz dreht. */
const ohr = (K: Abb, x0: number, y0: number, w: number): Abb => (x, y) => {
  const c = Math.cos(w), s = Math.sin(w), dx = x - x0, dy = y - y0, t = glatt(8, -20, dy);
  return K(x0 + mix(dx, dx * c - dy * s, t), y0 + mix(dy, dx * s + dy * c, t));
};

export function kopf(b: Figurenblatt, h: Haltung, B: Bau): void {
  const K = kopfAbb(h, B.nick), zurueck = kopfRueck(h, B.nick), nah = ohr(K, 916, 212, h.ohr[0]), schatten = (k: number): RGB => mix3(B.fell(930, 640), B.maul, k);
  b.teil('pferdekopf').glied([[944, 208, 10], [952, 180, 11], [948, 142, 2]], ohr(K, 944, 208, h.ohr[1]), { f: schatten(0.35), rund: 8, lk: 0.55 });
  b.flaeche(B.kopf, K, { f: (x, y) => B.fell(...zurueck(x, y)), rund: 34, win: 0.95 });
  // Backe, Jochbein, Nasenbein, Augenhöhle
  b.falte([[918, 300, 28], [934, 336, 22]], K, 0.7, 14, 0.06).falte([[968, 264, 9], [1010, 330, 8], [1040, 380, 7]], K, 0.4, 8, 0.05).falte([[958, 326, 9], [1000, 380, 8]], K, -0.55, 10, -0.18);
  b.falte([[984, 250, 7], [1022, 316, 7], [1050, 362, 6]], K, 0.5, 7, 0.06).falte([[962, 284, 6], [984, 288, 5]], K, -0.5, 7, -0.16);
  maul(b, K, B);
  auge(b, K, B, schatten(0.7));
  b.glied([[916, 212, 12], [918, 178, 13], [908, 138, 2]], nah, { f: B.fell(918, 180), rund: 9, ao: 0.4 }).zug([[919, 204, 4], [920, 179, 5.5], [911, 152, 1]], nah, B.ohr);
}

function maul(b: Figurenblatt, K: Abb, B: Bau): void {
  const dunkel = mix3(B.maul, hex('#120d10'), 0.75);
  b.flaeche([[1046, 360], [1066, 380], [1072, 408], [1060, 428], [1034, 434], [1014, 428], [1008, 414], [1030, 390]], K, { f: B.maul, rund: 16, ao: 0, a: 0.7, nur: true, win: 0.9 });
  b.zug([[1050, 390, 4.4], [1059, 395, 4.4], [1062, 401, 2]], K, dunkel).zug([[1046, 386, 1.4], [1056, 388, 1.8]], K, B.fell(960, 230));
  b.zug([[1016, 418, 1.8], [1040, 420, 1.6], [1056, 418, 1]], K, dunkel);
}
/** Großes dunkles Auge mit Lid und Lichtpunkt. */
function auge(b: Figurenblatt, K: Abb, B: Bau, lid: RGB): void {
  b.zug([[948, 268, 5], [968, 281, 8], [990, 282, 3]], K, lid, { a: 0.35 });
  // Der Augapfel läuft unter `krone`: Dort liegen keine Fellstriche, er bleibt rund und klar
  b.teil('krone').zug([[958, 265, 8], [969, 265, 12.5], [981, 270, 8]], K, B.auge, { glanz: 0.5 }).zug([[964, 271, 3], [972, 273, 4], [979, 273, 2.4]], K, hex('#5a4038')).zug([[971, 259, 3.4], [975, 260, 2.8]], K, hex('#fff6e4'), { glanz: 1 });
  b.zug([[944, 262, 1.8], [956, 251, 3], [972, 249, 3.4], [990, 266, 1.6]], K, lid).teil('pferdekopf');
}
