// Leib des Lavaschleims: zähe Glut, darauf erkaltete Haut mit Rissen, am Boden läuft die Lava in Zungen aus.
import { fbm, glatt, glied, klemme, kurve, mix, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { TAU, type P2 } from '../foes/rig';
import { glut, scholle as zelle } from './ember';
import { brauen, maul } from './slimeHead';
import { BASALT, BASALT_D, type Leib } from './slimePose';
import { panzer } from './slimeSlabs';

/** Farbe der Haut: unten offene Glut, nach oben kühlt sie zu Schollen mit glühenden Rissen. */
function haut(g: Leib): (x: number, y: number) => RGB {
  const puls = (u: number) => 0.06 * Math.sin(TAU * (g.o.ph - u * 1.4));
  return (x, y) => {
    const [u, v] = g.innen(x, y), a = u * 9.5, c = v * 4.2, n = fbm(a * 0.8 + 9, c * 0.8 + 9, 3, 5), w = fbm(a * 1.6 + 3, c * 1.6 + 3, 2, 6) - 0.5, { rand, nr } = zelle(a * 0.75 + w, c * 0.8 + w * 0.8, 21);
    // Risse werden nach unten breiter, bis nur noch Inseln erkalteter Haut auf der Glut treiben
    const tief = glatt(0.5, 0, v + (n - 0.5) * 0.4), kalt = glatt(0, 0.08, rand - 0.045 - 0.3 * tief ** 2 - 0.1 * nr * tief) * (1 - 0.6 * glatt(0.5, 0.7, v)), hitze = 0.52 + 0.2 * glatt(0.42, 0.7, v) + 0.26 * tief - 0.3 * glatt(0, 0.4, rand) + (n - 0.5) * 0.7 + puls(u), insel = mix3(BASALT_D, BASALT, 0.15 + 0.4 * nr + 0.5 * (n - 0.4));
    return mix3(glut(g.glimm(u, hitze)), [insel[0] + 0.14 * g.glimm(u, tief), insel[1], insel[2]], kalt);
  };
}

/** Wülste am Fuß: Hier quillt die offene Glut hervor, zu den Enden flacher und schon halb erkaltet. */
function fuss(b: Fellblatt, g: Leib): void {
  const r = zufall(41), N = 13;
  for (let i = 0; i < N; i++) {
    const u = 0.04 + (0.94 * i) / (N - 1), mitte = Math.sin(Math.PI * klemme(0.12 + u * 0.8)) ** 0.8, [x, y0] = g.haut(u, 0), s = (30 + 74 * r() ** 1.6) * (0.35 + 0.65 * mitte), puls = 1 + 0.14 * Math.sin(TAU * (g.o.ph + r())), hebt = Math.min(0, y0 + 14), t = 0.5 + 0.2 * r(), [xa, ya] = g.haut(u - 0.04, 0), [xb, yb] = g.haut(u + 0.04, 0), steil = klemme((ya - yb) / Math.max(20, xb - xa), 0, 1.2) * 0.9;
    const f = (X: number, Y: number): RGB => glut(g.glimm(u, (t - 0.14 + 0.28 * glatt(-s * 0.9, 0, Y - hebt)) * (0.66 + 0.34 * mitte) + (fbm((X - x) / 40 + 30, Y / 22 + 30, 2, 60 + i) - 0.5) * 0.8 + 0.05 * Math.sin(TAU * (g.o.ph - u * 2))));
    b.form(glied([[x - s * 0.9, hebt + s * 0.75 * steil - s * 0.2, s * 0.32], [x, hebt - s * 0.4 * puls, s * 0.56 * puls], [x + s, hebt - s * 0.8 * steil - s * 0.18, s * 0.28]]), { f, rund: s * 0.5, lk: 0.6, ao: 0.6, aoR: 20, win: 0.1 });
  }
}

/** Zungen der Lache: Ansatz (Anteil der halben Breite), Länge, Tiefe im Bild, halbe Dicke. */
const ZUNGEN: [number, number, number, number][] = [[-0.45, -0.6, -4, 9], [0.5, 0.52, -3, 8], [-0.55, -0.34, 15, 10], [0.45, 0.4, 17, 9], [-0.2, -0.7, 25, 7], [0.1, 0.62, 28, 7], [-0.62, -0.46, 7, 6]];
/** Lache unter dem Leib: in der Mitte heiß, an den Rändern läuft sie in ungleichen Zungen aus und erkaltet. */
function lache(b: Fellblatt, g: Leib): void {
  const { o } = g, [xl] = g.haut(0, 0), [xr] = g.haut(1, 0), auf = klemme(o.kopf ?? 0), mitte = mix(xl, xr, 0.52 - 0.16 * auf), halb = (xr - xl) * (0.5 - 0.13 * auf);
  const f = (X: number, Y: number): RGB => {
    const d = Math.abs(X - mitte) / halb, n = fbm((X - mitte) / 85 + 40, Y / 10 + 40, 3, 17);
    return glut(g.glimm(0.55 + (X - mitte) / (2.4 * halb), 0.6 - 0.3 * glatt(0.35, 1.25, d) + (n - 0.5) * (0.7 + 0.5 * d) + 0.03 * Math.sin(TAU * (o.ph - d))));
  };
  const zunge = ([von, lang, y, dick]: (typeof ZUNGEN)[number], i: number) => {
    const x = (t: number) => mitte + halb * (von + lang * t), q = 1 + 0.1 * Math.sin(TAU * (o.ph + i * 0.3));
    b.form(glied([[x(0), y, dick], [x(0.4), y + 2, dick * 0.95 * q], [x(0.62), y - 1, dick * 0.55], [x(0.85), y + 1, dick * 0.5 * q], [x(1), y, 1.5]], 5), { f, rund: dick, lk: 0.6, ao: 0, win: 0 });
  };
  if (o.spur) for (let i = 0; i < 6; i++) {
    const alter = (o.ph + i / 6) % 1, x = -430 - o.spur * alter - 60 * Math.sin(i * 2.4), l = (90 + 40 * Math.sin(i * 1.7) ** 2) * (1 - alter * 0.5), t = mix(0.7, 0.16, alter / 0.42);
    if (alter < 0.42) b.form(glied([[x - l, 4, 2], [x - l * 0.3, 1, 10], [x + l * 0.5, 6, 7], [x + l, 3, 2]], 5), { f: (X, Y) => glut(t * (0.6 + 0.8 * fbm((X - x) / 60 + 9, Y / 9 + 9, 2, i + 3))), rund: 9, lk: 0.6, ao: 0, a: klemme((0.42 - alter) * 6), win: 0 });
  }
  ZUNGEN.slice(0, 2).forEach(zunge);
  b.form(kurve([-1, -0.82, -0.5, -0.15, 0.2, 0.55, 0.85, 1].map((t, i): Pt => [mitte + halb * t * 0.86, -12 - 9 * (i % 2)]).concat([0.8, 0.52, 0.3, 0, -0.35, -0.6, -0.85].map((t, i): Pt => [mitte + halb * t * 0.86, (1 - t * t) * 17 + 3 + 9 * (i % 2)]))), { f, rund: 18, lk: 0.6, ao: 0, win: 0 });
  ZUNGEN.slice(2).forEach(zunge);
}

/** Bugwelle: Beim Aufschlag wirft der vordere Rand der Lache eine helle Woge auf. */
function woge(b: Fellblatt, g: Leib): void {
  const k = g.o.woge, [x] = g.haut(1, 0), vor = 170 + 190 * (1 - k), h = 175 * k;
  if (k < 0.04) return;
  const f = (X: number, Y: number): RGB => glut(0.62 + 0.3 * k * glatt(0, -h, Y) + (fbm((X - x) / 45 + 20, Y / 30 + 20, 2, 71) - 0.5) * 0.6);
  b.form(kurve([[x - 230, 10], [x - 150, -h * 0.35], [x - 20, -h * 0.72], [x + vor * 0.42, -h, 1], [x + vor * 0.5, -h * 0.55], [x + vor * 0.78, -h * 0.62, 1], [x + vor * 0.86, -h * 0.2], [x + vor * 1.25, 6, 1], [x, 24]]), { f, rund: 30, lk: 0.6, ao: 0.3, win: 0.2 });
}

/** Fäden aus Lava, die vom angehobenen Vorderleib zum Boden reißen. */
function faeden(b: Fellblatt, g: Leib): void {
  if (g.o.kopf < 0.35) return;
  for (const [i, u] of [0.7, 0.79, 0.88, 0.96].entries()) {
    const [x, y] = g.haut(u, 0), lang = Math.min(-y, 90 + 70 * ((i * 7) % 3)), p: Gl[] = [[x, y - 30, 26], [x + 4, y + lang * 0.5, 9], [x, y + lang, 13]];
    b.form(glied(p), { f: (_X, Y) => glut(0.6 + 0.35 * glatt(y, y + lang, Y)), rund: 12, lk: 0.6, ao: 0 });
  }
}

/** Beim Herabklatschen zieht der Vorderleib Fäden hinter sich her: Sie weisen nach oben hinten, wo er eben noch war. */
function nachzug(b: Fellblatt, g: Leib): void {
  const { zieh } = g.o;
  if (zieh < 0.05) return;
  for (const [i, [u, l, d]] of [[0.7, 0.62, 17], [0.79, 1.08, 27], [0.9, 0.74, 20], [0.985, 0.98, 25]].entries()) {
    const [x, y] = g.haut(u, 0.86), L = l * (0.35 + 0.65 * zieh), an = (t: number): P2 => [x - 330 * L * t ** 1.5, y - 470 * L * t * (1 - 0.22 * t)], f = (_X: number, Y: number): RGB => glut(0.82 - 0.5 * klemme((y - Y) / (400 * L)));
    b.feinform(glied([[...an(0), d], [...an(0.3), d * 0.5], [...an(0.62), d * 0.34], [...an(0.8), 2]], 6) as P2[], { f, rund: 12, lk: 0.6, ao: 0.3 }, 0.6);
    // Am Ende hängt der Tropfen, der schon abgerissen ist
    const [tx, ty] = an(0.95 + 0.04 * i);
    b.feinform(glied([[tx + 12, ty + 20, d * 0.62], [tx - 6, ty - 14, d * 0.3]]) as P2[], { f, rund: 10, lk: 0.6, ao: 0 }, 0.6);
  }
}

export function male(b: Fellblatt, g: Leib): void {
  lache(b, g);
  faeden(b, g);
  b.form(kurve(g.rand.map(([x, y]) => [x, Math.min(0, y)] as Pt), true, 2), { f: haut(g), rund: 190, lk: 0.95, ao: 0.4, win: 0.35 });
  fuss(b, g);
  maul(b, g);
  panzer(b, g);
  brauen(b, g);
  nachzug(b, g);
  woge(b, g);
}
