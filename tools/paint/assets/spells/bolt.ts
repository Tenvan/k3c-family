// Blitz: gezackter Hauptkanal mit Ästen und Zweigen, von Hand gezogen, mit Hof; danach treibt der Kanal in Lichtzügen auseinander.
// Dazu der Einschlag im Gras: Strahlenkranz, Kriechfunken, Funkenflug, Glimmen, Rauch.
import { Bild, glatt, hash2, hex, klemme, mix, rausch, reihe, strich, weich, zufall, zug, type RGB } from '../../core';
import { TAU } from './sheet';

type P2 = [number, number];
type P3 = [number, number, number];
/** Blitz außen nach innen; Gold nur als Hauch im Kern und in den Funken. */
const BLITZ = ['#1d4fae', '#5fa4f0', '#cfe8ff', '#ffffff'].map(hex), GOLD = hex('#ffe3a0'), GLIMM = ['#1c3f7a', '#4f9bea', '#ffdf9a', '#fffaf0'].map(hex);

/** Gezackter Weg durch wiederholtes Teilen und Versetzen. */
function zacke(r: () => number, a: P2, b: P2, rauh: number, tiefe: number): P2[] {
  let p: P2[] = [a, b], d = Math.hypot(b[0] - a[0], b[1] - a[1]) * rauh;
  for (let n = 0; n < tiefe; n++) {
    const o: P2[] = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1], l = Math.hypot(bx - ax, by - ay) || 1, v = (r() - 0.5) * 2 * d, t = 0.38 + 0.24 * r();
      o.push([mix(ax, bx, t) - ((by - ay) / l) * v, mix(ay, by, t) + ((bx - ax) / l) * v * 0.6], [bx, by]);
    }
    p = o;
    d *= 0.54;
  }
  return p;
}

interface Ast { p: P2[]; b: number; rang: 0 | 1 | 2 }
export interface Blitz { haupt: P2[]; hof: Bild; zeichnung: Bild; seed: number }

function verzweige(r: () => number, haupt: P2[], dick: number): Ast[] {
  const [a, b] = [haupt[0], haupt[haupt.length - 1]], lang = Math.hypot(b[0] - a[0], b[1] - a[1]), richtung = Math.atan2(b[1] - a[1], b[0] - a[0]), aeste: Ast[] = [{ p: haupt, b: 1.9 * dick, rang: 0 }], n = 8;
  for (let i = 0; i < n; i++) {
    const t = 0.1 + (0.74 * (i + r() * 0.8)) / n, [x, y] = haupt[Math.min(haupt.length - 2, Math.round(t * haupt.length))], w = richtung + (i % 2 ? 1 : -1) * (0.38 + 0.62 * r()), l = lang * (0.14 + 0.2 * r()) * (1.1 - t * 0.55), p = zacke(r, [x, y], [x + Math.cos(w) * l, y + Math.sin(w) * l], 0.16, 5);
    aeste.push({ p, b: (1.1 - 0.35 * t) * dick, rang: 1 });
    for (let j = 0; j < 2 + (r() < 0.5 ? 1 : 0); j++) {
      const q = p[Math.round((0.25 + 0.55 * r()) * (p.length - 1))], v = w + (r() < 0.5 ? 1 : -1) * (0.3 + 0.7 * r()), m = l * (0.22 + 0.32 * r());
      aeste.push({ p: zacke(r, q, [q[0] + Math.cos(v) * m, q[1] + Math.sin(v) * m], 0.18, 4), b: 0.65 * dick, rang: 2 });
    }
  }
  return aeste;
}

/** Malt einen Blitz von `von` nach `nach` auf ein Blatt von w × h Punkten. */
export function maleBlitz(seed: number, von: P2, nach: P2, [w, h]: P2, dick = 1): Blitz {
  const r = zufall(seed * 77 + 5), haupt = zacke(r, von, nach, 0.13, 6), aeste = verzweige(r, haupt, dick), roh = new Bild(w, h), z = new Bild(w, h);
  const ziehe = (b: Bild, a: Ast, br: number, f: (t: number) => RGB, al: number) => zug(b, a.p.map(([x, y], i): P3 => [x, y, Math.max(0.2, br * (a.rang ? 1 - 0.85 * (i / a.p.length) : 1) * (0.62 + 0.76 * hash2(i, seed + a.rang, 3)))]), f, al);
  const kern = (rang: number) => (t: number): RGB => (rang === 0 ? [mix(1.15, 1.25, t), mix(1.15, 1.12, t), mix(1.15, 0.9, t)] : [1.05, 1.08, 1.12]);
  for (const a of [...aeste].reverse()) {
    ziehe(roh, a, a.b * 1.7, () => [1, 1, 1], [1, 0.8, 0.5][a.rang]);
    ziehe(z, a, a.b * 1.25, () => BLITZ[1], a.rang === 0 ? 0.9 : 0.7);
    ziehe(z, a, a.b * 0.72, () => BLITZ[2], 0.95);
    if (a.rang < 2) ziehe(z, a, a.b * 0.42, kern(a.rang), 1);
  }
  // Trockene Züge entlang der Bahn, damit der Blitz gemalt und nicht gestochen wirkt
  for (const a of aeste) for (let i = 1; i < a.p.length; i += a.rang ? 3 : 2) {
    const [x, y] = a.p[i], [u, v] = a.p[i - 1];
    strich(z, x + (r() - 0.5) * 5, y + (r() - 0.5) * 4, Math.atan2(y - v, x - u) + (r() - 0.5) * 0.5, 4 + 7 * r(), (0.5 + 0.9 * r()) * (a.rang ? 0.6 : 1), reihe(BLITZ, 0.35 + 0.5 * r()), 0.4 * r(), i, { trocken: 0.9 });
  }
  const nah = weich(roh, 3), weit = weich(roh, 10), hof = new Bild(w, h);
  for (let i = 0; i < hof.d.length; i += 4) for (let c = 0; c < 3; c++) hof.d[i + c] = [0.24, 0.55, 1][c] * nah.d[i] + [0.18, 0.46, 1.1][c] * weit.d[i];
  return { haupt, hof, zeichnung: z, seed };
}

/** Der Blitz in voller Stärke `k` 0..1, mit Hof. */
export function setzeBlitz(z: Bild, b: Blitz, k: number): void {
  for (let i = 0; i < z.d.length; i += 4) for (let c = 0; c < 3; c++) z.d[i + c] += (b.zeichnung.d[i + c] + b.hof.d[i + c] * 0.34 * (1 - b.zeichnung.d[i + 3])) * k;
}

/** Nachleuchten: Der Hauptkanal reißt in Stücke, die mit dem Wind treiben; `k` 1 → 0. */
export function nachleuchten(z: Bild, b: Blitz, k: number, t: number): void {
  let lauf: P3[] = [];
  const male = () => {
    const l = lauf;
    lauf = [];
    if (l.length < 2) return;
    zug(z, l.map(([x, y, w]): P3 => [x, y, w * 2.8]), () => BLITZ[1], 0.2 * k);
    zug(z, l, (u) => reihe(BLITZ, 0.3 + 0.5 * k * Math.sin(Math.PI * klemme(u))), 0.8 * k);
  };
  b.haupt.forEach(([x, y], i) => {
    const grenze = 0.62 * (1 - k), da = glatt(grenze - 0.06, grenze + 0.14, rausch(i * 0.21, 11, b.seed));
    if (da < 0.06) male();
    else lauf.push([x - t * (8 + 46 * rausch(i * 0.16, 3, b.seed)), y - t * 14 * rausch(i * 0.2, 7, b.seed), 0.3 + 1.05 * da * k]);
  });
  male();
}

/** Knisternde Lichtbögen von (x, y) im Umkreis `r`; `takt` wechselt die Form. */
export function boegen(z: Bild, [x, y]: P2, r: number, n: number, k: number, takt: number, seed: number, flach = 1): void {
  for (let i = 0; i < n; i++) {
    if (hash2(i, takt, seed) > 0.8) continue;
    const g = zufall(seed * 991 + takt * 31 + i), w = g() * TAU, l = r * (0.4 + 0.6 * g()), p = zacke(g, [x + (g() - 0.5) * 5, y + (g() - 0.5) * 5], [x + Math.cos(w) * l, y + Math.sin(w) * l * flach], 0.24, 4), N = p.length;
    zug(z, p.map(([a, b], j): P3 => [a, b, 2.1 * (1 - j / N) + 0.5]), () => BLITZ[1], 0.42 * k);
    zug(z, p.map(([a, b], j): P3 => [a, b, 1 * (1 - j / N) + 0.3]), () => [1.05, 1.05, 1.08], 0.95 * k);
  }
}

/** Funkenflug: dünne Leuchtspuren, die flach vom Boden abprallen; jede vierte golden. */
export function funkenflug(z: Bild, [x, y]: P2, n: number, t: number, seed: number, boden: number): void {
  for (let i = 0; i < n && t > 0; i++) {
    const p = t / (0.25 + 0.45 * hash2(i, seed, 41)), w = -Math.PI / 2 + (hash2(i, seed, 42) - 0.5) * 2.8, v = 80 + 310 * hash2(i, seed, 43) ** 1.6;
    if (p >= 1) continue;
    const ort = (s: number): P2 => {
      const Y = y + Math.sin(w) * v * s + 290 * s * s;
      return [x + Math.cos(w) * v * s * (1 - 0.3 * s), Y > boden ? boden - Math.min(10, (Y - boden) * 0.3) * (1 - klemme((Y - boden) / 60)) : Y];
    };
    const a = ort(t), b = ort(Math.max(0, t - 0.02)), c = ort(Math.max(0, t - 0.045)), al = (1 - p) ** 0.7 * (0.75 + 0.25 * Math.sin(t * 70 + i * 3)), f: RGB = i % 4 === 0 ? [1.1, 0.86, 0.5] : reihe(BLITZ, 0.45 + 0.55 * (1 - p));
    strich(z, a[0], a[1], 0, 3.6, 3.6, i % 4 === 0 ? [0.5, 0.36, 0.14] : [0.12, 0.3, 0.6], 0.34 * al, i, { form: 2, var: 0, plus: true });
    zug(z, [[c[0], c[1], 0.15], [b[0], b[1], 0.45], [a[0], a[1], 1.1 * (1 - 0.5 * p) + 0.35]], () => f, al);
  }
}

/** Strahlenkranz am Boden, nur im ersten Augenblick; `k` 1 → 0. */
export function kranz(z: Bild, [x, y]: P2, k: number, seed: number): void {
  for (let i = 0; i < 34; i++) {
    const s = hash2(i, seed, 21) * 2 - 1, w = -Math.PI / 2 + Math.sign(s) * Math.abs(s) ** 0.55 * 1.52, lang = (7 + 34 * hash2(i, seed, 23) ** 2.2) * k + 1.2, r = (9 + 44 * (1 - k)) * (0.5 + hash2(i, seed, 22)) + lang * 0.6;
    strich(z, x + Math.cos(w) * r, y + Math.sin(w) * r * 0.62, w + (hash2(i, seed, 24) - 0.5) * 0.5, lang, 1.6 * k + 0.5, i % 3 === 0 ? BLITZ[1] : i % 7 === 0 ? GOLD : [1.05, 1.1, 1.2], 0.85 * k, i, { form: i % 2 ? 1 : 0, var: 0.1, kr: hash2(i, seed, 25) - 0.5 });
  }
  strich(z, x, y - 3, 0, 34 * k + 4, 7 * k + 1, [1.3, 1.3, 1.3], k, 3, { form: 1, var: 0 });
}

/** Glimmende Halme im Brandfleck; `k` 1 → 0. */
export function glimmen(z: Bild, [x, y]: P2, k: number, t: number, seed: number): void {
  for (let i = 0; i < 24; i++) {
    const u = hash2(i, seed, 11) + hash2(i, seed, 12) - 1, fl = 0.6 + 0.4 * Math.sin(t * 23 + i * 2.3);
    strich(z, x + u * 28, y + 3 * hash2(i, seed, 13) - 2, (hash2(i, seed, 14) - 0.5) * 1.2, 1.8 + 2.6 * hash2(i, seed, 15), 0.9, reihe(GLIMM, klemme(0.25 + 0.8 * k * fl)), klemme(k * 1.5) * fl, i, { form: 1, var: 0 });
  }
}
