// Der Hochofen am Ende der Halle, zwei Bauformen: Turm mit Maul, zwei Rinnen auf Stelzen, Lavafälle als Schleife. Licht und Dunst sind
// fertig gemalt (Art „farbe“); im Spiel hängen die Stücke als `light` an der Quelle und wiederholen sich mit ihr.
import { Bild, fbm, glatt, klemme, mix, mix3, kurve, ringfbm, strich, uebermale, type Ebenen, type RGB, type Stueck } from '../../core';
import { bewegt, GL, glut, HALB, HEISS, QUELLE, ruhend, STOFF } from './common';
import { fahne, schein } from './glow';
import { fleckig, kiste } from './masonry';
import { guss, rinnenglut, type Guss } from './melt';
import { Blech, type P2 } from './sheet';
import { leuchte, type Quelle, type Stimmung } from './strokes';

const { stein: ST, steinD: SD, eisen: E, eisenD: ED, rost: RO, bronze: BR } = STOFF;
/** Kaltes Grundlicht und Dunst der Ebene. */
const OBENLICHT: RGB = [0.25, 0.388, 0.549], MITTE: RGB = [0.329, 0.447, 0.565], TIEF: RGB = [0.141, 0.216, 0.306], HELL: RGB = [0.91, 0.541, 0.267];
const FUSS = 556;

/** Bauform: Maßstab des Turms, Rinnen [Ende x, y], Fälle. */
interface Ofen { s: number; rinnen: readonly P2[]; faelle: readonly Guss[]; schlote: readonly (readonly [number, number, number])[] }
const OEFEN: Ofen[] = [
  { s: 0.92, rinnen: [[956, 363], [1486, 329]], faelle: [{ x: 950, y: 356, dir: -1, b: 17, yb: FUSS, seed: 501 }, { x: 1490, y: 322, dir: 1, b: 21, yb: FUSS, seed: 502 }], schlote: [[-92, 388, 15], [98, 352, 13]] },
  { s: 0.8, rinnen: [[1018, 404], [1548, 372]], faelle: [{ x: 1012, y: 397, dir: -1, b: 13, yb: FUSS, seed: 503 }, { x: 1552, y: 365, dir: 1, b: 25, yb: FUSS, seed: 504 }], schlote: [[-104, 330, 13], [-78, 404, 15], [112, 296, 17]] },
];

/** Dunst: am Ofen orange, zum Rand tief blaugrau. */
export function dunstfarbe(x: number, y: number): RGB {
  const dx = (x - QUELLE.x) / 600, dy = (y - QUELLE.y - 30) / (y < QUELLE.y ? 330 : 260), g = Math.exp(-((dx * dx + dy * dy) ** 0.75)), boden = Math.exp(-(((y - 575) / 95) ** 2)) * 0.34 * Math.exp(-(((x - QUELLE.x) / 900) ** 2));
  return mix3(TIEF, HELL, klemme(g * 0.84 + boden));
}

/** Grundlicht: kalt von oben, der See als Band darunter. z = Lage des Sees (negativ: dahinter). */
function stimmung(z: number, k: number, r: number, mehr: Quelle[]): Stimmung {
  return {
    amb: (_x, y) => mix3(OBENLICHT, MITTE, glatt(0, 560, y)), unten: [0.17, 0.12, 0.115],
    quellen: [{ x: QUELLE.x - 420, x1: QUELLE.x + 420, y: 570, z, f: GL, k, r }, { x: QUELLE.x, y: 430, z: z * 0.6, f: HEISS, k: k * 0.5, r: r * 0.7 }, { x: -300, y: -500, z: 420, f: [0.42, 0.62, 0.9], k: 0.3, r: 2600 }, ...mehr],
  };
}

/** Eine Stufe des Turms mit Gesims. */
function stufe(b: Blech, X: (u: number) => number, Y: (v: number) => number, [w0, w1, u, o]: readonly number[], s: number, hell: boolean): void {
  const f = hell ? fleckig(ST, RO, 0.45, 72, 14, 30) : fleckig(SD, ED, 0.8, 71, 18, 26);
  b.form([[X(-w0), Y(u)], [X(-w1), Y(o)], [X(w1), Y(o)], [X(w0), Y(u)]], { f, rund: 7 * s, ao: 0.4, aoR: 9 * s, win: 1.57 });
  b.form(kiste(X(-w1 - 7), Y(o + 5), X(w1 + 7), Y(o - 7)), { f: mix3(ST, BR, 0.3), rund: 4 * s, ao: 0.5, aoR: 7 * s, win: 0 });
}

function schlot(b: Blech, X: (u: number) => number, Y: (v: number) => number, [u, h, w]: readonly [number, number, number], s: number): void {
  b.form([[X(u - w), Y(150)], [X(u - w * 0.7), Y(h)], [X(u + w * 0.7), Y(h)], [X(u + w), Y(150)]], { f: fleckig(ST, RO, 0.45, 72, 14, 30), rund: 8 * s, ao: 0.3, win: 1.57 });
  b.form(kiste(X(u - w * 1.05), Y(h + 4), X(u + w * 1.05), Y(h - 12)), { f: E, rund: 4 * s, ao: 0.4, aoR: 5, win: 0 });
  for (const q of [0.45, 0.75]) b.form(kiste(X(u - w * 0.95), Y(h * q + 80), X(u + w * 0.95), Y(h * q + 72)), { f: ED, rund: 3 * s, ao: 0.3, aoR: 4, win: 0 });
}

/** Lage von Maul und Fenstern. */
function mass({ s }: Ofen): { maul: [number, number, number, number]; fenster: [number, number, number][] } {
  const X = (u: number) => QUELLE.x + u * s, Y = (v: number) => FUSS - v * s;
  const fenster = [[-100, 40], [100, 40], [-128, 40], [128, 40], [-24, 232], [0, 232], [24, 232], [-20, 320], [20, 320], [-86, 116], [86, 116]].map(([u, v]): [number, number, number] => [X(u), Y(v), 3.6 * s]);
  return { maul: [X(-38), Y(168), X(38), Y(80)], fenster };
}

/** Turm in fünf Stufen mit Strebepfeilern und Umrandung des Mauls. */
function turm(b: Blech, o: Ofen): void {
  const s = o.s, X = (u: number) => QUELLE.x + u * s, Y = (v: number) => FUSS - v * s, g = fleckig(ST, RO, 0.45, 72, 14, 30);
  for (const q of o.schlote) schlot(b, X, Y, q, s);
  for (const [i, q] of [[182, 170, -10, 74], [140, 124, 74, 196], [104, 86, 196, 292], [66, 52, 292, 352], [38, 32, 352, 392]].entries()) stufe(b, X, Y, q, s, i % 2 === 1);
  for (const k of [-1, 1]) for (const [u, w, h, t] of [[150, 13, 150, 118], [112, 11, 236, 90], [72, 8, 318, 60]]) {
    b.form([[X(k * (u + w)), Y(-10)], [X(k * (t + w)), Y(h)], [X(k * (t - w * 0.4)), Y(h + 10)], [X(k * (u - w)), Y(-10)]], { f: g, rund: 5 * s, ao: 0.4, aoR: 7 * s, win: 1.57 });
  }
  b.form([[X(-54), Y(78)], [X(-54), Y(150)], [X(-32), Y(186)], [X(32), Y(186)], [X(54), Y(150)], [X(54), Y(78)]], { f: mix3(ST, BR, 0.35), rund: 7 * s, ao: 0.4, aoR: 8 * s, win: 1.57 });
}

/** Rinne auf Stelzen mit Bögen von x0 (am Turm) bis x1. */
function rinne(b: Blech, x0: number, [x1, y]: P2, seed: number): void {
  const k = Math.sign(x1 - x0), L = Math.abs(x1 - x0), n = Math.max(2, Math.round(L / 62)), d = L / n, f = fleckig(ST, RO, 0.35, seed, 12, 26);
  for (let i = 0; i < n; i++) {
    const a = x0 + k * d * i, c = a + k * d, m = (a + c) / 2, w = d / 2 - 6, bogen = Array.from({ length: 13 }, (_v, j): P2 => [m - k * Math.cos((j / 12) * Math.PI) * w, y + 40 - Math.sin((j / 12) * Math.PI) * 24]);
    b.form([[a, y + 4], [c, y + 4], [c, y + 40], ...bogen.reverse(), [a, y + 40]], { f, rund: 4, ao: 0.4, aoR: 6, win: 0 });
  }
  for (let i = 0; i <= n; i++) {
    const x = x0 + k * d * i, w = 6 + (i % 2);
    b.form([[x - w * 0.85, y + 34], [x + w * 0.85, y + 34], [x + w * 1.3, FUSS], [x - w * 1.3, FUSS]], { f, rund: 4, ao: 0.4, aoR: 5, win: 1.57 });
    for (const v of [0.35, 0.7]) b.form(kiste(x - w * 1.5, mix(y + 34, FUSS, v), x + w * 1.5, mix(y + 34, FUSS, v) + 5), { f: mix3(ST, BR, 0.25), rund: 2, ao: 0.4, aoR: 3, win: 0 });
  }
  b.form(kiste(Math.min(x0, x1) - 3, y - 3, Math.max(x0, x1) + 3, y + 9), { f: fleckig(E, RO, 0.6, seed, 14, 8), rund: 3, ao: 0.6, aoR: 6, glanz: 0.5, win: 0 });
}

const RAHMEN = { x: 900, y: 150, w: 690, h: 424 };
/** Der ruhende Ofen samt Rinnen; Glutspiegel, Fenster und Maulrand sind schon eingemalt. */
function ofen(o: Ofen): Ebenen {
  const b = new Blech(RAHMEN);
  for (const [i, r] of o.rinnen.entries()) rinne(b, QUELLE.x + Math.sign(r[0] - QUELLE.x) * 104 * o.s, r, 40 + i);
  turm(b, o);
  const M = mass(o), [mx0, , mx1, my1] = M.maul, mc = (mx0 + mx1) / 2;
  const nah: Quelle[] = [{ x: mc, y: my1, z: 34, f: HEISS, k: 1.3, r: 46 }, ...o.faelle.map((f): Quelle => ({ x: f.x + f.dir * f.b, y: f.y + 70, z: 22, f: GL, k: 1.1, r: 44 }))];
  const z = leuchte(b, stimmung(90, 0.72, 150, nah), { dunst: (x, y) => [dunstfarbe(x, y), klemme(0.25 + 0.16 * glatt(420, 590, y) - 0.1 * glatt(300, 0, y))], rau: 0.5, l: 7, b: 1.6, abstand: 3.2 });
  for (const [i, r] of o.rinnen.entries()) rinnenglut(z, QUELLE.x + Math.sign(r[0] - QUELLE.x) * 104 * o.s - RAHMEN.x, r[0] - RAHMEN.x, r[1] - 7 - RAHMEN.y, 50 + i);
  for (const [i, [x, y, s]] of M.fenster.entries()) strich(z, x - RAHMEN.x, y - RAHMEN.y, 1.57, s * 1.5, s * 0.8, [1, 0.8, 0.44], 0.85, i, { form: 2, var: 0 });
  return { farbe: z, fx: QUELLE.x - RAHMEN.x, fy: QUELLE.y - RAHMEN.y };
}

/** Bild einer Schleife mit eigenem Ausschnitt, in den mit Punkten des Vorbilds gemalt wird. */
const ausschnitt = (lage: readonly [number, number, number, number], male: (z: Bild, x: number, y: number) => void): Ebenen => {
  const [x, y, w, h] = lage.map(Math.round), z = new Bild(w, h);
  male(z, x, y);
  return { farbe: z, fx: QUELLE.x - x, fy: QUELLE.y - y };
};

const fall = (g: Guss) => (i: number, n: number): Ebenen => {
  const w = g.b * 6 + 20, x = g.dir > 0 ? g.x - g.b * 1.9 : g.x + g.b * 1.9 - w, y = g.y - 14;
  return ausschnitt([x, y, w, FUSS + 14 - y], (z) => guss(z, { ...g, x: g.x - x, y: g.y - y, yb: g.yb - y }, i / n));
};

/** Glut im Maul und die zwei Läufe, die daraus in den See fallen. */
const maul = (o: Ofen) => (i: number, n: number): Ebenen => {
  const M = mass(o).maul, [mx0, my0, mx1, my1] = M, mc = (mx0 + mx1) / 2, p = i / n;
  return ausschnitt([mx0 - 14, my0 - 6, mx1 - mx0 + 34, FUSS + 14 - my0], (z, x0, y0) => {
    const m = new Bild(z.w, z.h).fuelle((a, c) => {
      const x = a + x0, y = c + y0, t = (y - my0) / (my1 - my0), h = ((mx1 - mx0) / 2) * (0.62 + 0.38 * glatt(0, 0.4, t));
      if (t < 0 || t > 1 || Math.abs(x - mc) > h) return null;
      return [...glut(0.36 + 0.62 * t - (0.34 * Math.abs(x - mc)) / h + (ringfbm(y + p * 48, x, 48, 8, 7, 3, 3) - 0.5) * 0.6), klemme(h - Math.abs(x - mc))];
    });
    z.d.set(uebermale(m, { abstand: 3, l: 6, b: 1.4, winkel: () => -1.2, dreh: 0.8, seed: 3, deck: 0.7, ton: 0.1, sperre: true }).d);
    guss(z, { x: mc - 9 - x0, y: my1 - 7 - y0, yb: FUSS + 4 - y0, dir: 0, b: 15 * o.s + 2, seed: 7 }, p);
    guss(z, { x: mc + 19 - x0, y: my1 - 5 - y0, yb: FUSS + 4 - y0, dir: 0, b: 6, seed: 27 }, p);
  });
};

/** Alles Leuchten um den Ofen in einem Blatt: Höfe von Maul, Fällen und Fenstern, Glanz auf dem See. Halber Maßstab, wird addiert. */
function ofenschein(o: Ofen): Ebenen {
  const x0 = 520, y0 = 130, z = new Bild(720, 250), hof = (x: number, y: number, r: readonly [number, number], f: RGB, k: number) => schein(z, (x - x0) / 2, (y - y0) / 2, [r[0] / 2, r[1] / 2], f, k), M = mass(o);
  hof(QUELLE.x, 520, [640, 330], [1, 0.42, 0.13], 0.5);
  hof(QUELLE.x, 474, [190, 150], HEISS, 0.5);
  for (const g of o.faelle) {
    const x = g.x + g.dir * g.b * 1.5, h = g.yb - g.y;
    hof(x, g.y + h * 0.4, [g.b * 6 + 30, h * 0.8], GL, 0.5);
    hof(x, g.y + h * 0.22, [g.b * 3 + 8, h * 0.4], HEISS, 0.3);
    hof(x, 560, [g.b * 8, 40], HEISS, 0.7);
  }
  for (const [x, y, s] of M.fenster) hof(x, y, [s * 6, s * 6], GL, 0.4);
  // Glanz auf dem See: waagerechte Streifen, zur Mitte hell
  z.fuelle((a, c) => {
    const i = (c * z.w + a) * 4, x = a * 2 + x0, y = c * 2 + y0, k = Math.exp(-((Math.abs(x - QUELLE.x) / 400) ** 1.5)) * glatt(551, 556, y) * (1 - 0.5 * glatt(560, 604, y)) * glatt(0.4, 0.7, fbm(x / 60, y / 3.4, 3, 12)) * glatt(612, 600, y);
    const q: RGB = [z.d[i] + k * 0.85, z.d[i + 1] + k * 0.52, z.d[i + 2] + k * 0.2], rand = glatt(0, 60, Math.min(a, z.w - 1 - a));
    return Math.max(...q) > 0.004 ? [klemme(q[0] * rand), klemme(q[1] * rand), klemme(q[2] * rand), 1] : null;
  });
  return { farbe: z, fx: (QUELLE.x - x0) / 2, fy: (QUELLE.y - y0) / 2 };
}

/** Umgriff der Stelle, an der das Eisen über die Lippe des Mauls läuft. */
function lippe(o: Ofen): Ebenen {
  const [mx0, , mx1, my1] = mass(o).maul, mc = (mx0 + mx1) / 2, b = new Blech({ x: mx0 - 16, y: my1 - 14, w: mx1 - mx0 + 32, h: 30 });
  b.form(kurve([[mx0 - 7, my1 - 3, 1], [mc, my1 - 7], [mx1 + 7, my1 - 3, 1], [mx1 - 2, my1 + 9], [mc, my1 + 7], [mx0 + 2, my1 + 9]]), { f: SD, rund: 4, win: 0 });
  return { farbe: leuchte(b, stimmung(60, 0.6, 120, [{ x: mc, y: my1, z: 34, f: HEISS, k: 1.3, r: 46 }]), { dunst: (x, y) => [dunstfarbe(x, y), 0.1] }), fx: QUELLE.x - b.ox, fy: QUELLE.y - b.oy };
}

const halb = { masstab: HALB };
export const hochofen: Stueck[] = OEFEN.flatMap((o, i) => [
  ruhend(`ofen-${i + 1}`, () => ofen(o)), ruhend(`ofen-lippe-${i + 1}`, () => lippe(o)), ruhend(`ofenschein-${i + 1}`, () => ofenschein(o), halb),
  bewegt(`ofen-maul-${i + 1}`, 6, 8, maul(o)), bewegt(`lavafall-links-${i + 1}`, 6, 8, fall(o.faelle[0])), bewegt(`lavafall-rechts-${i + 1}`, 6, 8, fall(o.faelle[1])),
]).concat([
  bewegt('schlotrauch', 8, 5, (i, n) => fahne({ h: 90, b: 9, wind: 0.5, seed: 31, deck: 0.8, warm: [0.4, 0.27, 0.2], kuehl: [0.2, 0.2, 0.22], licht: [0.75, 0.46, 0.27] }, i / n), halb),
]);
