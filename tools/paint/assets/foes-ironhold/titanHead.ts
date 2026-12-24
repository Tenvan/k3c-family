// Kopf des Schmelz-Titans: Topfhelm mit schmalem Sehschlitz, darauf ein Tiegel als Krone, aus dem Flammen schlagen und Schmelze tropft. x zur Nase, y nach unten.
import { glied, klemme, kurve, type Gl, type Pt } from '../../core';
import { F, G, type Abb, type P2 } from '../foes/rig';
import type { Glutlage } from './bossRock';
import { scholle } from './bossRock';
import { teil, type Glutblatt } from './bossSheet';
import { bronze, platte, SCHWARZ } from './bossSteel';

/** Augen im Kopfkreuz: nah und fern. */
export const AUGEN = [{ u: 62, v: -36, l: 38 }, { u: 192, v: -30, l: 29 }];
/** Rand des Tiegels, wo die Flammen stehen. */
export const TIEGEL: P2 = [10, -250];

const KRONE: Pt[] = [[262, -170, 1], [322, -318, 1], [196, -250], [132, -412, 1], [44, -262], [-48, -430, 1], [-104, -258], [-236, -356, 1], [-214, -170, 1], [10, -128]];

/** Verschiebung des Gesichts, wenn er den Kopf zur Seite dreht. */
export const DREH = 34;

/** `blick` 0..1 dreht den Helm: Gesicht und Augen wandern zur Seite, die Krone kaum. */
export function titankopf(b: Glutblatt, kopf: Abb, q: Glutlage, blick: number): void {
  const o = kopf(0, 0), x = kopf(1, 0), K = teil(o, (Math.atan2(x[1] - o[1], x[0] - o[0]) * 180) / Math.PI), V = teil(K.hin(-DREH * blick, 0), K.w), schlitz = (p: Pt[]): void => void b.feinform(kurve(F(p, V.hin)), { f: SCHWARZ, rund: 10, ao: 0.4, lk: 0.3 }, 0.8);
  scholle(b, K, [[-250, 120], [-190, 10], [190, 10], [270, 130], [180, 230], [-170, 230]], { seed: 430, lk: 0.7, saum: 0.6 * q.k });
  // Glut im Tiegel hinter den vorderen Zacken
  b.form(kurve(F([[-190, -200], [0, -290], [240, -210], [20, -150]], K.hin)), { f: SCHWARZ, rund: 14, ao: 0, heiss: () => klemme(0.95 * q.k * 1.3, 0, 0.85) });
  platte(b, K, [[212, 118, 1], [270, -58], [208, -196], [-146, -206], [-232, -77], [-212, 118, 1], [-40, 186], [126, 178, 1]], { seed: 140, rund: 66, win: 1.4, hell: 0.2, niet: [[-172, -60], [-160, 70]] });
  schlitz([[288, -14, 1], [258, -84, 1], [-86, -84, 1], [-104, -4, 1], [96, 34]]);
  platte(b, V, [[304, -84, 1], [96, -52], [-136, -92, 1], [-146, -146, 1], [78, -132], [282, -146, 1]], { seed: 141, rund: 18, win: 0, hell: 0.6, kante: 0.4 });
  platte(b, V, [[280, 22, 1], [106, 56], [-104, 22, 1], [-86, 142], [66, 208, 1], [222, 158]], { seed: 142, rund: 34, hell: 0.3, saum: [[216, 150], [66, 196], [-80, 136]] });
  for (const u of [204, 146, 88, 30, -28]) b.form(glied(G([[u, 80, 10], [u - 4, 144, 9]], V.hin), 2), { f: SCHWARZ, rund: 5, ao: 0, lk: 0.4, heiss: () => klemme(0.62 * q.k) });
  b.form(kurve(F(KRONE, K.hin)), { f: bronze(K, 143), rund: 26, ao: 0.8, aoR: 20, glanz: 0.75, win: 1.5, saum: 0.55 * q.k });
  b.form(glied(G([[-226, -166, 24], [10, -122, 26], [272, -166, 24]], K.hin), 6), { f: bronze(K, 144), rund: 18, ao: 0.7, glanz: 1, win: 0 });
  // Schmelze läuft über den Rand
  for (const [u, l, d] of [[-150, 150, 15], [70, 90, 12], [236, 130, 14]]) b.form(glied(G([[u, -196, d * 1.3], [u + 3, -196 + l * 0.6, d * 0.8], [u, -196 + l, d]] as Gl[], K.hin), 4), { f: SCHWARZ, rund: 9, ao: 0.3, aoR: 8, heiss: () => klemme(0.95 * q.k * 1.2, 0, 0.84) });
}
