// Der Riesentiegel: an Ketten im Eisengerüst gekippt, sein Guss läuft in eine Form am Boden. Guss und Spiegel sind ein eigener Film.
import { Bild, fbm, klemme, kurve, skaliere, type Ebenen, type RGB, type Stueck } from '../../core';
import { FILMDICHTE, flach } from '../bossground/film';
import { guss } from '../ironhold/melt';
import { Bau, type Zug } from '../shared/build/sheet';
import { bronze, eisen, FEUERLICHT, glut, kasten, kette, niete, reiheNieten, RUSS, rund, schlacke, zahnrad, stab } from './metal';

/** Lippe des Tiegels und Spiegel in der Form, in Punkten ab Fußpunkt. */
const LIPPE = { x: 62, y: -262 } as const, FORM = { x: 96, y: -38, b: 70 } as const;

function geruest(b: Bau): void {
  for (const [x, lk] of [[-128, 0.55], [152, 0.55], [-152, 1], [176, 1]]) {
    b.form(kasten(x - 13, -462, x + 13, 8), { f: eisen(x, 0.7), rund: 3, ao: 0.5, aoR: 8, glanz: 0.4, lk });
    b.form(kasten(x - 6, -456, x + 6, 0), { f: eisen(x + 3, 0.9), rund: 3, flach: -0.5, ao: 0.6, aoR: 4, lk: lk * 0.75 });
    for (let y = -30; y > -450; y -= 42) for (const e of [-9.5, 9.5]) niete(b, x + e, y, 2.4);
    b.form([[x - 26, 9], [x + 26, 9], [x + 18, -22], [x - 18, -22]], { f: eisen(x + 5, 0.7), rund: 5, ao: 0.6, aoR: 8, glanz: 0.4, lk });
  }
  for (const s of [-1, 1]) stab(b, [[12 + s * 160, -330, 7], [12 + s * 84, -446, 7]], eisen(8 + s, 0.8), { ao: 0.5, aoR: 6, glanz: 0.4 });
  b.form(kasten(-196, -482, 220, -448), { f: eisen(12, 0.6), rund: 5, ao: 0.7, aoR: 12, glanz: 0.5 });
  for (const y of [-479, -451]) b.form(kasten(-198, y - 5, 222, y + 5), { f: eisen(13, 0.5), rund: 3, ao: 0.5, aoR: 5, glanz: 0.6 });
  reiheNieten(b, [-190, -465], [214, -465], 17, 4);
  zahnrad(b, -20, -478, 50, 14, 0.2, 31);
  zahnrad(b, 58, -500, 30, 10, 0.1, 35);
}

function tiegel(b: Bau): void {
  const w = 0.42, c = Math.cos(w), s = Math.sin(w), P = (u: number, v: number): [number, number] => [-24 + u * c - v * s, -262 + u * s + v * c], Q = (p: number[][]): Zug => kurve(p.map(([u, v, e]) => [...P(u, v), e]));
  kette(b, [P(-96, -4), [-66, -446]], 20, 3);
  kette(b, [P(90, -2), [46, -446]], 20, 5);
  b.form(Q([[-104, -34, 1], [104, -34, 1], [97, 30], [70, 92], [0, 116], [-70, 92], [-97, 30]]), { f: eisen(41, 0.65), rund: 44, ao: 0.6, aoR: 14, glanz: 0.5 });
  b.leuchte((X, Y) => { const v = (Y + 262) * c - (X + 24) * s, k = klemme(0.34 - Math.abs(v - 30) / 190) * (0.5 + fbm(X / 26, Y / 26, 3, 4)); return [k * 0.75, k * 0.2, k * 0.05]; });
  for (const v of [-22, 46]) {
    const h = v < 0 ? 109 : 94;
    b.form(Q([[-h, v - 12, 1], [0, v - 4], [h, v - 12, 1], [h, v + 10, 1], [0, v + 18], [-h, v + 10, 1]]), { f: bronze(43 + v), rund: 6, ao: 0.7, aoR: 9, glanz: 0.8 });
    for (let i = 0; i < 11; i++) { const u = -1 + i * 0.2; niete(b, ...P(u * h * 0.93, v + 7 * (1 - u * u) - 1), 4); }
  }
  // Rand mit glühendem Spiegel und Schnabel
  b.form(Q([[-108, -36], [-60, -48], [40, -50], [98, -44], [126, -30, 1], [100, -24], [0, -20], [-70, -24]]), { f: eisen(47, 0.4), rund: 5, ao: 0.5, aoR: 6, glanz: 0.7 });
  b.form(Q([[-94, -36], [-50, -43], [40, -44], [92, -39], [118, -30, 1], [90, -29], [0, -27], [-62, -30]]), { f: glut(0.7), rund: 2, ao: 0 }).leuchte((X, Y) => glut(0.72 + 0.5 * (fbm(X / 14, Y / 5, 3, 6) - 0.5)));
  for (const u of [-100, 100]) { const [x, y] = P(u, 2); b.form(rund(x, y, 17), { f: bronze(51), rund: 6, ao: 0.7, aoR: 8, glanz: 0.9 }).form(rund(x, y, 7), { f: RUSS, rund: 2, ao: 0.3 }); }
  b.licht(...P(70, -40), 210, 0.8, undefined, FEUERLICHT);
}

/** Gussform am Boden: eiserner Kasten in Gestalt einer Hammerkopfform, voll Glut. */
function gussform(b: Bau): void {
  const { x, y, b: h } = FORM;
  b.form([[x - h - 24, 8], [x + h + 24, 8], [x + h + 14, y - 8], [x - h - 14, y - 8]], { f: eisen(61, 0.6), rund: 6, ao: 0.6, aoR: 12, glanz: 0.5 });
  b.form(rund(x, y - 8, h + 14, 34, 0.17), { f: eisen(63, 0.4), rund: 3, ao: 0.4, aoR: 4, glanz: 0.7 }).form(rund(x, y - 8, h, 34, 0.13), { f: glut(0.7), rund: 1, ao: 0 }).leuchte((X, Y) => glut(0.68 + 0.6 * (fbm(X / 12, Y / 3, 3, 9) - 0.5)).map((c) => c * 0.9) as RGB);
  for (const u of [-0.8, -0.27, 0.27, 0.8]) b.form(kasten(x + u * h - 7, y - 4, x + u * h + 7, 8), { f: bronze(65), rund: 4, ao: 0.6, aoR: 6, glanz: 0.7 });
  b.licht(x, y - 20, 170, 1, 'form', FEUERLICHT);
}

export function tiegelkran(): Ebenen {
  const b = new Bau(480, 540, 18);
  geruest(b);
  tiegel(b);
  schlacke(b, -66, 9, 70, 30, 36, 11, 71, 0.5);
  gussform(b);
  return b.fertig();
}

function guesse(i: number, n: number): Ebenen {
  const D = FILMDICHTE / 45.3, F = 2, x0 = 10, x1 = 190, hoch = 290, w = Math.round((x1 - x0) * D), h = Math.round((hoch + 6) * D), z = new Bild(w * F, h * F), k = D * F;
  guss(z, { x: (LIPPE.x + 6 - x0) * k, y: (hoch + LIPPE.y + 30) * k, yb: (hoch + FORM.y - 8) * k, dir: 1, b: 13 * k, seed: 5 }, i / n);
  const glutbild = skaliere(z, w, h), farbe = new Bild(w, h);
  for (let j = 0; j < farbe.d.length; j += 4) { const a = klemme(glutbild.d[j + 3] || glutbild.d[j]) * 0.5; [farbe.d[j], farbe.d[j + 1], farbe.d[j + 2], farbe.d[j + 3]] = [0.4 * a, 0.1 * a, 0.03 * a, a]; }
  return { farbe, normal: flach(farbe), glut: glutbild, fx: -x0 * D, fy: hoch * D };
}
export const gussfilm: Stueck = { id: 'bossplatz/ironhold-guss', masstab: FILMDICHTE, bewegungen: { idle: { frames: 12, fps: 9, male: guesse } } };
