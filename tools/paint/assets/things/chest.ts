// Schatztruhe: Eichenbretter, Eisenbänder, Messingschloss; offen mit Goldhaufen und warmem Schein.
import { Blatt, fbm, glied, hash2, hex, klemme, kurve, mix3, type Ebenen, type Gl, type Pt, type RGB, type Stueck } from '../../core';
import { EISEN, EISEN_D, fertig, GOLD, GOLD_D, GOLD_H, holz, kippe, lage, oval, STAHL, still, stueck, type Farbe, type P2 } from './common';
import { Glut, GLUT_GOLD } from './glow';

export const EICHE = holz(11, 0, hex('#7d5233'), hex('#442a1a'), hex('#ad7b4c')), SEITE: Farbe = (x, y) => mix3(EICHE(x * 2.4, y), hex('#2d1c13'), 0.42);
/** Halbe Breite, Höhe des Kastens, Tiefe nach rechts hinten. */
const B = 27, K = 26, T: P2 = [8, -5];

/** Eisenband mit Nieten durch die Punkte. */
export function band(b: Blatt, p: Gl[], nieten: P2[]): void {
  b.form(glied(p), { f: (x, y) => mix3(EISEN, x + y * 0.4 < p[0][0] ? STAHL : EISEN_D, klemme(fbm(x / 3, y / 5, 2, 4) - 0.25)), rund: 1.6, ao: 0.6, aoR: 2, glanz: 0.7 });
  for (const [x, y] of nieten) b.strich([[x, y, 0.95], [x + 0.1, y, 0.95]], hex('#b9b7b2'), { glanz: 1, ao: 0.4, aoR: 0.8 });
}

/** Kasten mit drei Brettern, Bändern und Eckbeschlag. */
function kasten(b: Blatt): void {
  b.form([[B - 1, 1], [B + T[0], T[1] + 1], [B + T[0], T[1] - K], [B - 1, -K]], { f: SEITE, rund: 2, ao: 0.4 });
  kippe(b, 0.75, 0);
  b.form(kurve([[-B, 0.8, 1], [B, 0.8, 1], [B + 0.6, -K, 1], [-B - 0.6, -K, 1]]), { f: EICHE, rund: 2.6, ao: 0.4, aoR: 3, win: 0 });
  for (const y of [-8.6, -17.4]) b.wulst(glied([[-B, y, 0.7], [0, y + 0.4, 0.8], [B, y - 0.2, 0.7]]), -1.4, 0.8, -0.85);
  for (const x of [-18.5, 18.5]) band(b, [[x, 1, 2.6], [x, -K, 2.6]], [[x, -4], [x, -13], [x, -22]]);
  for (const x of [-B + 1.4, B - 1.4]) band(b, [[x, 1, 1.9], [x, -K, 1.9]], []);
  band(b, [[B + T[0] - 1.2, T[1] + 1, 1.2], [B + T[0] - 1.2, T[1] - K, 1.2]], []);
}

/** Schloss: Messingplatte mit Schlüsselloch und Überwurf. */
function schloss(b: Blatt, y: number): void {
  b.form(kurve([[-6.4, y - 6, 1], [6.4, y - 6, 1], [6, y + 5], [0, y + 9.4], [-6, y + 5]]), { f: (u, v) => mix3(GOLD, u + v < y ? GOLD_H : GOLD_D, 0.55), rund: 1.8, ao: 0.7, aoR: 2, glanz: 1 });
  b.strich([[0, y - 0.6, 1.7], [0.1, y - 0.6, 1.7]], hex('#1a110c'), { lk: 0.2 });
  b.strich([[0, y, 0.8], [0, y + 4.4, 1.2]], hex('#1a110c'), { lk: 0.2 });
}

function truhe(): Ebenen {
  const b = new Blatt(96, 72, 5, -46, -58);
  kasten(b);
  const y = -K, r = 17;
  const bogen = (x: number, dy: number): Pt[] => [[x, y + dy, 1], [x + 0.4, y - r * 0.62 + dy], [x + 4.4, y - r + dy]];
  b.form(kurve([[B, y, 1], [B + T[0], y + T[1], 1], [B + T[0] - 0.4, y + T[1] - r * 0.62], [B + T[0] - 6, y + T[1] - r], [B - 5, y - r, 1], [B - 0.6, y - r * 0.6]]), { f: SEITE, rund: 2.4, ao: 0.4 });
  kippe(b, 0.7, -0.15);
  b.form(kurve([...bogen(-B - 0.6, 0), [-B + 14, y - r + T[1], 1], [B + T[0] - 7, y - r + T[1], 1], [B - 4.4, y - r, 1], [B - 0.4, y - r * 0.62], [B + 0.6, y, 1]]), { f: EICHE, rund: 9, ao: 0.6, aoR: 3, win: 0 });
  for (const h of [0.34, 0.68]) b.wulst(glied([[-B, y - r * h, 0.6], [0, y - r * h - 0.4, 0.7], [B, y - r * h, 0.6]]), -1.3, 0.8, -0.8);
  for (const x of [-18.5, 18.5]) band(b, [[x, y, 2.6], [x + 0.5, y - r * 0.6, 2.6], [x + 3.6, y - r - 1, 2.4], [x + 8, y - r + T[1] + 0.6, 1.8]], [[x, y - 4], [x + 0.8, y - 11.4]]);
  b.form(glied([[-B - 1, y - 0.4, 1.9], [0, y + 0.2, 1.9], [B + 1, y - 0.4, 1.9]]), { f: EISEN, rund: 1.6, ao: 0.6, aoR: 2, glanz: 0.6, win: 0 });
  schloss(b, y + 2);
  const e = fertig(b);
  new Glut(e).stern(-3, y - 1.4, 6, 0.45);
  return e;
}

/** Goldhaufen: viele kleine Münzen, darin Rubin, Saphir und Kristall. */
export function gold(b: Blatt): void {
  b.form(kurve([[-B + 2, -K + 3, 1], [-20, -K - 5], [-8, -K - 14], [6, -K - 15.6], [18, -K - 9.6], [B + 3, -K + 1, 1]]), { f: hex('#a9691c'), rund: 6, ao: 0.4, glanz: 0.6 });
  const haufen = b.letzte;
  for (let i = 0; i < 110; i++) {
    const u = hash2(i, 1) * 2 - 1, hoch = 16 * (1 - Math.abs(u) ** 2.2), x = u * (B - 1) + 1, y = -K + 1.6 - hash2(i, 2) * hoch, w = (hash2(i, 3) - 0.5) * 1.4;
    b.form(oval(x, y, 3.1, 1 + 1.6 * hash2(i, 4), w, 14), { f: mix3(GOLD_D, GOLD_H, 0.25 + 0.75 * hash2(i, 5)), rund: 0.9, ao: 0.55, aoR: 1, glanz: 1 });
  }
  b.letzte = haufen;
  for (const [x, y, f, s] of [[-11, -K - 8.6, '#d3283c', 3], [9, -K - 10.4, '#3c78e0', 2.8], [19, -K - 3.6, '#5fd8ee', 3], [-19, -K - 1.6, '#4cb46a', 2.5]] as [number, number, string, number][]) {
    const l = lage(x, y, 0.3, s);
    b.form(l.li([[-1, 0.1], [-0.55, -0.8], [0.55, -0.8], [1, 0.1], [0, 1]]), { f: (u) => mix3(hex(f), [1, 1, 1], u < x ? 0.05 : 0.4), rund: 0.8, ao: 0.5, aoR: 1, glanz: 1 });
  }
}

function offeneTruhe(): Ebenen {
  const b = new Blatt(120, 110, 5, -58, -92), y = -K, hoehe = 27, innen = (x: number, v: number): RGB => mix3(hex('#5a3a25'), hex('#24160f'), klemme((v + 58) / 30 + 0.12 * Math.sin(x)));
  // Deckel steht hinten offen: man sieht seine gewölbte Innenseite
  b.form(kurve([[-B + 5, y - 2, 1], [-B + 3, y - hoehe * 0.8], [-B + 12, y - hoehe - 5], [4, y - hoehe - 8], [B - 2, y - hoehe - 5], [B + 9, y - hoehe * 0.8], [B + 8, y - 4, 1]]), { f: EICHE, rund: 4, win: 0 });
  b.form(kurve([[-B + 8, y - 2, 1], [-B + 7, y - hoehe * 0.74], [-B + 14, y - hoehe - 1.4], [4, y - hoehe - 4], [B - 4, y - hoehe - 1.4], [B + 5, y - hoehe * 0.74], [B + 5, y - 4, 1]]), { f: innen, rund: 8, flach: -1, ao: 0.4, aoR: 2, lk: 0.8, win: 1.57 });
  for (const x of [-10, 3, 16]) b.wulst(glied([[x, y - 4, 0.6], [x + 0.4, y - hoehe, 0.6]]), -1.2, 0.8, -0.6);
  for (const x of [-15, 20]) band(b, [[x, y - 6, 1.9], [x + 0.6, y - hoehe * 0.7, 1.9], [x + (x < 0 ? 3 : -2.4), y - hoehe - 4.6, 1.8]], [[x + 0.4, y - hoehe * 0.6]]);
  gold(b);
  kasten(b);
  b.form(glied([[-B - 1, y + 0.6, 1.7], [0, y + 1.2, 1.7], [B + 1, y + 0.6, 1.7]]), { f: EISEN, rund: 1.5, ao: 0.6, aoR: 2, glanz: 0.6, win: 0 });
  schloss(b, y + 8);
  const e = fertig(b), g = new Glut(e);
  g.eigenGold(1, y - 3, 42, 0.6).eigen((x, v) => 0.4 * Math.max(0, 1 - Math.hypot(x - 2, v - y + 10) / 34), [1, 0.86, 0.52]);
  g.schein(2, y - 8, 48, GLUT_GOLD, 0.36, 1.6, 0.85);
  for (const [x, v, r, k] of [[-11, y - 11, 8, 0.9], [8, y - 14, 10, 1], [20, y - 6, 6, 0.7]]) g.stern(x, v, r, k);
  for (let i = 0; i < 16; i++) g.strich((hash2(i, 31) - 0.5) * 50, y - 14 - hash2(i, 32) * 36, -1.57, 1.3 + hash2(i, 33), 0.8, [1, 0.8, 0.4], 0.85 * (1 - hash2(i, 32) * 0.6), i, { form: 2, var: 0 });
  return e;
}

export const truhen: Stueck[] = [
  stueck('objekte/truhe', { idle: still(truhe) }),
  stueck('objekte/truhe-offen', { idle: still(offeneTruhe, { licht: [2, -36] }) }),
];
