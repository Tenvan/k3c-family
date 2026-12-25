// Der Ofen des Schmelz-Titanen: ein Hochofen als Untier. Rost als Gebiss, Luken als Augen, Abzugsrohre als Hörner, im Rachen brennt es.
import { Bild, fbm, glatt, glied, hash2, klemme, kurve, mix, mix3, skaliere, type Ebenen, type Pt, type RGB, type Stueck } from '../../core';
import { FILMDICHTE, flach } from '../bossground/film';
import { flamme, funken, kreis } from '../shared/build/flames';
import { Bau, type Zug } from '../shared/build/sheet';
import { fertig } from '../things/common';
import { bronze, EISEN_H, eisen, FEUERLICHT, glut, kasten, niete, reiheNieten, rohr, RUSS, rund, schlacke, STEIN, stab } from './metal';

/** Halbe Breite des Ofens in der Höhe y (negativ = oben). */
const KNOTEN: [number, number][] = [[10, 262], [-60, 246], [-170, 232], [-262, 214], [-330, 176], [-392, 126], [-438, 92]];
const halb = (y: number): number => { for (let i = 1; i < KNOTEN.length; i++) if (y >= KNOTEN[i][0]) { const [a, c] = [KNOTEN[i - 1], KNOTEN[i]]; return mix(a[1], c[1], glatt(a[0], c[0], y)); } return 92; };
const MAUL: Pt[] = [[-136, -26, 1], [-142, -96], [-112, -168], [-56, -206], [0, -216], [56, -206], [112, -168], [142, -96], [136, -26, 1]];
const maul = (k = 1): Zug => kurve(MAUL.map(([x, y, e]): Pt => [x * k, -110 + (y + 110) * k, e]), true, 5);
const AUGEN = [[-78, -292], [78, -292]] as const;

/** Zähne des Rosts: oben und unten versetzt; `oben` mit gerader, unten mit gebogener Wurzel. */
function zaehne(): Zug[] {
  const z: Zug[] = [];
  for (let i = 0; i < 7; i++) {
    const x = -102 + i * 34, w = 15.5, y = -206 + 0.0047 * x * x, l = i % 2 ? 62 : 84;
    z.push(kurve([[x - w, y - 26, 1], [x + w, y - 26, 1], [x + w * 0.9, y + l * 0.35], [x + 1, y + l, 1], [x - w * 0.9, y + l * 0.35]]));
  }
  for (let i = 0; i < 6; i++) {
    const x = -88 + i * 35, w = 15, l = i % 2 ? 50 : 66;
    z.push(kurve([[x - w, -8, 1], [x + w, -8, 1], [x + w * 0.85, -26 - l * 0.4], [x - 1, -26 - l, 1], [x - w * 0.85, -26 - l * 0.4]]));
  }
  return z;
}

/** Leib: unten Quader im Verband, oben genietete Eisenplatten. */
function leib(b: Bau): void {
  const seite = (s: number): Zug => Array.from({ length: 23 }, (_v, i) => { const y = 10 - i * 20.4; return [s * halb(y), y]; });
  b.grund([...seite(-1), ...seite(1).reverse()], { f: eisen(3, 0.75), rund: 26, ao: 0.4, aoR: 16, glanz: 0.35 }).zylinder(() => 0, (y) => halb(y) * 1.06, 0.88);
  const leibform = b.letzte;
  for (let r = 0; r < 9; r++) {
    const y1 = 8 - r * 27, y0 = y1 - 26, h = halb(y0), n = 8;
    for (let i = -1; i <= n; i++) {
      const w = (u: number) => Math.sin(klemme(u, -1, 1) * 1.45) / Math.sin(1.45) * h, u0 = ((i + (r % 2) * 0.5) / n) * 2 - 1, u1 = u0 + 2 / n, s = r * 31 + i, ton = hash2(s, 2);
      if (u1 <= -1 || u0 >= 1) continue;
      b.platte(kasten(w(u0) + 1, y0 + 1, w(u1) - 1, y1 - 1).map(([x, y], k) => [x + (hash2(s, k) - 0.5) * 2.4, y + (hash2(s, k + 5) - 0.5) * 2.4]), { f: (x, y) => mix3(mix3(STEIN, RUSS, 0.25 + 0.5 * ton), [0.62, 0.5, 0.44], klemme(fbm(x / 7, y / 7, 3, s) * 1.2 - 0.3) * 0.6), hoch: 1.5, r: 2, fuge: 0.7 });
    }
  }
  for (const [y, k] of [[-250, 11], [-336, 8], [-408, 8]]) {
    const h = halb(y) * 1.025;
    b.form(kurve([[-h, y - k, 1], [0, y - k + 9], [h, y - k, 1], [h, y + k, 1], [0, y + k + 9], [-h, y + k, 1]]), { f: bronze(y), rund: k * 0.6, ao: 0.7, aoR: 9, glanz: 0.75 }).zylinder(() => 0, () => h, 0.9);
    for (let i = 0; i < 15; i++) { const u = Math.sin(mix(-1.4, 1.4, i / 14)); niete(b, u * h * 0.985, y + 9 * (1 - u * u), 4.2); }
  }
  for (const u of [-0.72, -0.3, 0.3, 0.72]) { const p: [number, number][] = [-262, -326, -396, -434].map((y) => [u * halb(y), y + 6]); b.wulst(glied(p.map(([x, y]) => [x, y, 2.2])), -1, 3, -0.3); for (let i = 0; i < 3; i++) reiheNieten(b, [p[i][0] + 9, p[i][1]], [p[i + 1][0] + 9, p[i + 1][1]], 4, 2.6); }
  b.letzte = leibform;
}

/** Hals und Schlot, seitlich die Abzugsrohre als Hörner. */
function krone(b: Bau): void {
  for (const s of [-1, 1]) {
    rohr(b, [[s * 118, -344, 30], [s * 188, -386, 28], [s * 232, -440, 25], [s * 238, -506, 21], [s * 214, -566, 16]], 20 + s, [0.24, 0.5, 0.76]);
    b.form(rund(s * 213, -569, 16, 18, 0.45), { f: RUSS, rund: 3, flach: -0.8, ao: 0.3 }).leuchte(glut(0.45), 0.7);
  }
  b.form([[-74, -430], [74, -430], [58, -520], [-58, -520]], { f: eisen(9, 0.8), rund: 12, ao: 0.6, aoR: 10, glanz: 0.4 }).zylinder(() => 0, () => 70, 0.8);
  for (let i = 0; i < 7; i++) { const x = -54 + i * 18; b.form([[x - 9, -516], [x + 9, -516], [x + 7, -540 - (i % 2) * 14], [x - 7, -540 - (i % 2) * 14]], { f: bronze(i + 2), rund: 4, ao: 0.4, aoR: 4, glanz: 0.7 }); }
  b.form(kasten(-68, -524, 68, -508), { f: bronze(4), rund: 6, ao: 0.6, aoR: 7, glanz: 0.7 });
  reiheNieten(b, [-64, -516], [64, -516], 9, 3.4);
}

/** Augenluken unter schweren Eisenbrauen. */
function augen(b: Bau): void {
  for (const [x, y] of AUGEN) {
    const s = Math.sign(x);
    b.form(rund(x, y, 40), { f: bronze(11 + s), rund: 9, ao: 0.8, aoR: 12, glanz: 0.8 });
    for (let i = 0; i < 8; i++) niete(b, x + Math.cos(i * 0.785 + 0.39) * 34, y + Math.sin(i * 0.785 + 0.39) * 34, 3.4, EISEN_H);
    b.form(rund(x, y, 27), { f: glut(0.4), rund: 4, flach: -0.7, ao: 0 }).leuchte((X, Y) => { const d = Math.hypot(X - x, Y - y) / 27, k = 0.72 - 0.3 * d + 0.3 * (fbm(X / 9, Y / 9, 3, 5) - 0.5); return glut(k).map((c) => c * 0.95) as RGB; });
    for (const u of [-10, 10]) stab(b, [[x + u, y - 28, 3.4], [x + u, y + 28, 3.4]], eisen(14, 0.4), { ao: 0 });
    b.form(kurve([[x - s * 52, y - 34, 1], [x + s * 6, y - 38], [x + s * 60, y - 60, 1], [x + s * 60, y - 40, 1], [x + s * 8, y - 16], [x - s * 48, y - 8, 1]]), { f: eisen(17 + s, 0.7), rund: 8, ao: 0.9, aoR: 14, glanz: 0.6 });
    b.licht(x, y, 110, 0.5, undefined, FEUERLICHT);
  }
  // Nasenplatte mit Hammerzeichen
  b.form(kurve([[-26, -330, 1], [26, -330, 1], [34, -262], [0, -228, 1], [-34, -262]]), { f: eisen(23, 0.5), rund: 7, ao: 0.8, aoR: 10, glanz: 0.6 });
  b.form(kasten(-19, -318, 19, -298), { f: bronze(27), rund: 4, ao: 0.6, aoR: 5, glanz: 0.9 }).form(kasten(-4.5, -300, 4.5, -250), { f: bronze(28), rund: 3, ao: 0.6, aoR: 4, glanz: 0.9 });
}

function rachen(b: Bau): void {
  b.form(maul(1.2), { f: eisen(31, 0.6), rund: 12, ao: 0.9, aoR: 18, glanz: 0.55 });
  for (let i = 0; i < 15; i++) { const w = mix(0.06, 3.08, i / 14); niete(b, Math.cos(w) * 157, -98 - Math.sin(w) * 128, 5, EISEN_H); }
  b.form(maul(1.03), { f: RUSS, rund: 8, flach: -0.8, ao: 0.4, aoR: 8 });
  b.leuchte((x, y) => { const d = Math.hypot(x / 150, (y + 70) / 170), k = klemme(0.62 - 0.52 * d + 0.34 * (fbm(x / 24, y / 34, 4, 8) - 0.5)); return glut(k).map((c) => c * (0.3 + 0.7 * k)) as RGB; });
  schlacke(b, 0, -22, 150, 34, 74, 13, 33, 1.1);
  for (const [i, z] of zaehne().entries()) {
    b.form(z, { f: eisen(40 + i, 0.45), rund: 8, ao: 0.4, aoR: 7, glanz: 0.9, lk: 0.9 });
    // Zur Spitze hin angelaufen von der Hitze
    b.leuchte((X, Y) => { const k = klemme(1 - Math.hypot(X / 1.5, Y + 78) / 66) * 0.34 * (0.6 + 0.8 * fbm(X / 6, Y / 6, 2, i)); return [k, k * 0.24, k * 0.05]; });
  }
  b.form(kurve([[-172, -30, 1], [0, -22], [172, -30, 1], [180, 9, 1], [-180, 9, 1]]), { f: eisen(37, 0.7), rund: 10, ao: 0.9, aoR: 14, glanz: 0.5 });
  reiheNieten(b, [-164, -8], [164, -8], 13, 5, EISEN_H);
  // Schlacke läuft in schmalen, zähen Bahnen über die Lippe und staut sich am Boden
  for (const [x, w, l, v] of [[-71, 5, 38, 5], [-46, 8, 41, -4], [-20, 3.4, 24, 2], [24, 10, 42, 6], [52, 4, 30, -3], [94, 6, 41, 7]]) {
    b.form(glied([[x - v * 0.2, -31, w * 0.3], [x + v * 0.3, -21, w * 0.8], [x + v, -8, w * 0.85], [x + v * 0.8, -32 + l, w * 1.15]], 6), { f: glut(0.2), rund: 4, ao: 0.5, aoR: 5 }).leuchte((X, Y) => { const k = klemme(0.66 - (Y + 32) / (l * 2.6) + (fbm(X / 3.4, Y / 9, 3, 3) - 0.5) * 1.2); return glut(k).map((c) => c * k * 0.9) as RGB; });
  }
  b.form(kurve([[-104, 9, 1], [-70, -3], [-18, 4], [30, -5], [80, 2], [112, 9, 1]]), { f: glut(0.2), rund: 4, ao: 0.5 }).leuchte((X, Y) => { const k = klemme((fbm(X / 13, Y / 5, 3, 13) - 0.3) * 1.7) * glatt(120, 60, Math.abs(X)); return glut(k).map((c) => c * k) as RGB; });
  b.licht(0, -70, 330, 0.95, 'maul', FEUERLICHT);
}

export function ofen(): Ebenen {
  const b = new Bau(620, 590, 20);
  krone(b);
  leib(b);
  augen(b);
  rachen(b);
  // Ruß über Rachen, Luken und Schlot
  b.dunkle(kurve([[-120, -236], [0, -262], [120, -236], [60, -330], [-60, -330]]), 0.34, 26);
  for (const [x, y] of AUGEN) b.dunkle(kasten(x - 34, y - 96, x + 34, y - 44), 0.42, 22);
  b.dunkle(kasten(-60, -540, 60, -470), 0.4, 20);
  b.dunkle(kasten(-270, -40, 270, 12), 0.3, 20);
  schlacke(b, -236, 9, 62, 40, 34, 13, 61, 0.5);
  schlacke(b, 240, 9, 58, 34, 30, 13, 65, 0.4);
  return b.fertig();
}

/** Deckung des Rachens ohne Zähne, in der Dichte des Films. */
let maske: Ebenen | undefined;
function oeffnung(): Ebenen {
  if (maske) return maske;
  const b = new Bau(320, 250, 6);
  b.form(maul(1.02), { f: [1, 1, 1], rund: 0, ao: 0 });
  for (const [x, y] of AUGEN) if (y > -240) b.form(rund(x, y, 26), { f: [1, 1, 1], rund: 0, ao: 0 });
  for (const z of zaehne()) b.form(z, { f: [0, 0, 0], rund: 0, ao: 0 });
  b.form(kasten(-200, -30, 200, 12), { f: [0, 0, 0], rund: 0, ao: 0 });
  return (maske = fertig(b, FILMDICHTE / 45.3));
}

/** Feuer im Rachen, nur hinter dem Gebiss zu sehen; davor steigen Funken. */
function lodern(i: number, n: number): Ebenen {
  const m = oeffnung(), { w, h } = m.farbe, F = 2, g = new Bild(w * F, h * F), t = i / n, k = (FILMDICHTE / 45.3) * F, X = m.fx * F, Y = m.fy * F;
  for (const [x, hoch, b, seed] of [[-78, 118, 40, 1], [78, 124, 42, 2], [0, 176, 60, 3], [-34, 128, 34, 4], [42, 132, 36, 5]]) flamme(g, { x: X + x * k, y: Y - 22 * k, h: hoch * k, b: b * k, seed, zungen: 6, unruhe: 0.7 }, t);
  const feuer = skaliere(g, w, h), atem = 0.86 + 0.1 * kreis(t, 1, 0) + 0.04 * kreis(t, 2, 0.3);
  for (let j = 0; j < feuer.d.length; j += 4) for (let c = 0; c < 4; c++) feuer.d[j + c] *= (m.farbe.d[j] || 0) * atem * 0.85;
  const vorn = new Bild(w * F, h * F);
  funken(vorn, { x: X, y: Y - 40 * k, h: 190 * k, b: 120 * k, n: 18, seed: 9, dick: 2.2 }, t);
  const s = skaliere(vorn, w, h);
  for (let j = 0; j < s.d.length; j++) feuer.d[j] += s.d[j];
  const farbe = new Bild(w, h);
  farbe.punkt(w >> 1, h >> 1, [0, 0, 0], 0.02);
  return { farbe, normal: flach(farbe), glut: feuer, fx: m.fx, fy: m.fy };
}

export const bestie: Stueck[] = [{ id: 'bossplatz/ironhold-ofenglut', masstab: FILMDICHTE, bewegungen: { idle: { frames: 12, fps: 10, male: lodern } } }];
