// Zauber der Klasse Dieb: RAUCHBOMBE und RÜCKENSTICH. Rauch deckt (Farbe), Silber leuchtet (Glut). Kein Violett: Das gehört den Gegnern.
//   rauch   Die Kugel zerplatzt, 46 Ballen hüllen den König in 0,36 s ein und reißen ab 0,8 s auf; 58 flache Ballen kriechen 5 Units
//           je Seite übers Gras. Liegt ganz in der Farbe, ohne Glut: Das spart die halbe Grafik.
//   blitz   Silberblitz und Funken zum selben Augenblick, eigenes kleines Blatt mit Glut.
//   stich   Schattenlauf von links durch das Ziel mit drei Silberlinien, dann eine einzige Schnittlinie (27 Grad, 4,6 Units).
import { glatt, hash2, klemme, mix, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { aus, S, Tafel, UNIT, wurf, type Feld, type Lichtschicht, type P2 } from './lightBrush';
import { quell, Rauch } from './lightSmoke';

const RAUCH = { dichte: 21, frames: 46, fps: 16 }, BLITZ = { frames: 9, fps: 22 }, STICH = { dichte: 36, frames: 20, fps: 22 };
const ROLLE: Feld = { links: 5.6, rechts: 5.6, oben: 5.7, unten: 0.75 };
/** Einschlag der Kugel vor den Hufen, der König steht in der Mitte. */
const EINSCHLAG = 1.1 * UNIT;

/** Wolke um den König: Ballen von hinten oben nach vorn unten. */
function wolke(e: Rauch, s: number): void {
  for (let i = 0; i < 46; i++) {
    const h = klemme(1 - i / 45 + 0.16 * (hash2(i, 2, 5) - 0.5)), u = (((i * 0.618034) % 1) * 2 - 1) * (1 - 0.42 * h * h), a = klemme((s - 0.06 * hash2(i, 3, 5) - 0.05 * h) / 0.36), alt = klemme(s / (1.6 + 1.15 * hash2(i, 4, 5) + 0.35 * (1 - h)));
    if (alt >= 1 || a <= 0) continue;
    const v = aus(a, 2.6), x = mix(EINSCHLAG, 6 + u * 122, v) + 24 * alt * u + 16 * alt * alt, y = mix(-8, -10 - 172 * h, v) - 24 * alt * (0.3 + h) + 2.5 * Math.sin(s * 2.1 + i);
    e.ballen({
      x, y, r: (0.62 + 0.62 * hash2(i, 6, 5)) * UNIT * (0.3 + 0.7 * v + 0.35 * alt) * (1 - 0.18 * h), deck: 0.95 * glatt(0, 0.12, a) * (1 - glatt(0.42, 1, alt)),
      seed: 300 + i, s: s * 0.8, flach: 0.86, zer: 0.8 * glatt(0.32, 1, alt), rand: 0.18 + 0.85 * alt, hell: 0.3 * Math.exp(-s / 0.1) + (i % 2 ? -0.03 : 0.03),
    });
  }
}

/** Kriechender Bodenrauch: läuft vom Einschlag aus flach übers Gras, jeder vierte Ballen hebt sich als Fahne. */
function boden(e: Rauch, s: number, vorn: boolean, dauer: number): void {
  for (let i = vorn ? 0 : 1; i < 58; i += 2) {
    const seite = i % 4 < 2 ? 1 : -1, q = hash2(i, 11, 5), a = s - 0.1 * q, u = klemme(a / Math.min(dauer - 0.1 * q, 2.8 + 1.1 * hash2(i, 12, 5)));
    if (a <= 0 || u >= 1) continue;
    const fahne = hash2(i, 15, 5) > 0.72 ? 1 : 0, x = mix(EINSCHLAG - 30, seite * 4.6 * UNIT * (0.04 + 0.96 * q), aus(a / 1.7, 2.4)) + 10 * Math.sin(s * 1.3 + i), y = (vorn ? 8 : -4) - 10 * hash2(i, 13, 5) - (8 + 26 * fahne) * u;
    e.ballen({
      x, y, r: (0.55 + 0.5 * hash2(i, 14, 5)) * UNIT * (0.5 + 0.75 * aus(a / 0.9, 2)) * (1 - 0.35 * fahne), deck: 0.86 * glatt(0, 0.05, u) * (1 - glatt(0.78, 1, u)),
      seed: 400 + i, s: s * 0.6, flach: 0.36 + 0.2 * fahne, zer: 0.12 + 0.95 * glatt(0.35, 1, u), rand: 0.4 + 0.3 * u, hell: vorn ? 0.08 : 0,
    });
  }
}

function rauch(i: number, n: number): Ebenen {
  const s = (i + 0.8) / RAUCH.fps, t = new Tafel(ROLLE, RAUCH.dichte), e = new Rauch(t), dauer = (n + 4) / RAUCH.fps;
  boden(e, s, false, dauer);
  wolke(e, s);
  boden(e, s, true, dauer);
  e.auf();
  return t.nurFarbe();
}

/** Silberfunken im Wurf: heller Kern in Flugrichtung, fallen mit Schwerkraft g. */
function funkenwurf(l: Lichtschicht, s: number, [x, y]: P2, o: { n: number; w: number; faecher: number; v: number; g: number; seed: number; leben: number }): void {
  for (let i = 0; i < o.n; i++) {
    const u = s / (0.12 + o.leben * wurf(i, o.seed) ** 1.3);
    if (u >= 1) continue;
    const w = o.w + (wurf(i, o.seed + 1) - 0.5) * o.faecher, v = o.v * (0.25 + 0.9 * wurf(i, o.seed + 2)), br = 1 - Math.exp(-s * 2.2), vx = Math.cos(w) * v, vy = Math.sin(w) * v, zieht = Math.min(7, v * (1 - br) * 0.028);
    l.funke([x + (vx * br) / 2.2, Math.min(3, y + (vy * br) / 2.2 + 0.5 * o.g * s * s)], Math.atan2(vy * (1 - br) + o.g * s, vx * (1 - br)), 1 + zieht, 0.8 + 0.7 * wurf(i, o.seed + 3), (1 - u) ** 0.7, i, mix3(S.silber, S.tief, u), S.kern);
  }
}

function blitz(i: number): Ebenen {
  const s = (i + 0.4) / BLITZ.fps, t = new Tafel({ links: 2.2, rechts: 4, oben: 2.9, unten: 0.6 }, RAUCH.dichte), ort: P2 = [EINSCHLAG, -8];
  t.licht.schlag(ort, s / 0.3, 66, 5, 1, [S.kern, S.silber, S.mond], S.kern);
  funkenwurf(t.licht, s, ort, { n: 34, w: -1.57, faecher: 3, v: 400, g: 460, seed: 21, leben: 0.42 });
  return t.fertig({ hof: 0.8, rad: 9 });
}

/** Schnitt durch das Ziel: Anfang rechts oben, Ende links unten, Mitte in Brusthöhe. */
const SCHNITT = { a: [104, -100] as P2, b: [-104, 4] as P2, bei: 0.2, bogen: 7 };
/** Wann der Schatten sein Ziel durchquert hat. */
const LAUF = 0.17;

/** Ein einziger dünner Zug mit leichtem Bogen und weichem Hof, ohne Borsten: Sonst werden es mehrere Striche. */
function schnittlinie(l: Lichtschicht, d: number): void {
  if (d < 0) return;
  const { a, b, bogen } = SCHNITT, halt = Math.max(0, d - 0.1), k = Math.exp(-halt * 7), breit = 2.7 * Math.exp(-halt * 3), dx = b[0] - a[0], dy = b[1] - a[1], lang = Math.hypot(dx, dy), gezogen = klemme((d + 0.03) / 0.07);
  l.punkte((x, y) => {
    const u = ((x - a[0]) * dx + (y - a[1]) * dy) / (lang * lang);
    if (u <= 0 || u >= gezogen) return null;
    const quer = Math.abs(((x - a[0]) * -dy + (y - a[1]) * dx) / lang - bogen * Math.sin(Math.PI * u)), form = breit * Math.sin(Math.PI * (0.02 + 0.96 * (u / gezogen))) ** 0.9 + 0.1, trocken = 0.75 + 0.25 * wurf(Math.floor(u * 90), 8);
    const spitz = glatt(0, 0.14, u) * glatt(1, 0.9, u / gezogen);
    const kern = 1.9 * spitz * klemme(form - quer + 0.5) * trocken, hof = 0.45 * spitz * klemme(1 - quer / (form * 4.6)) ** 2.6;
    return kern + hof < 0.004 ? null : [0, 1, 2].map((c) => k * (S.kern[c] * kern + S.mond[c] * hof)) as RGB;
  });
}

/** Silbersplitter fliegen entlang der Schnittlinie ab. */
function splitter(l: Lichtschicht, d: number): void {
  const { a, b, bogen } = SCHNITT, w0 = Math.atan2(a[1] - b[1], a[0] - b[0]);
  if (d <= 0) return;
  for (let i = 0; i < 22; i++) {
    const u = 0.15 + 0.7 * wurf(i, 11), k = d / (0.25 + 0.4 * wurf(i, 12));
    if (k >= 1) continue;
    const w = w0 + (i % 2 ? 0.12 : 3.02) + (wurf(i, 13) - 0.5) * 0.6, weg = 60 * aus(k);
    l.funke([mix(a[0], b[0], u) + Math.cos(w) * weg, mix(a[1], b[1], u) - bogen * Math.sin(Math.PI * u) + Math.sin(w) * weg + 30 * k * k], w, 5 * (1 - k), 0.9, 1 - k, i, S.silber, S.kern);
  }
}

/** Schattenlauf dicht über dem Gras: Rauchband mit Kopf, darüber drei silberne Klingenlinien. */
function schattenlauf(e: Rauch, l: Lichtschicht, s: number): void {
  const p = aus((s + 0.04) / LAUF, 1.5), weht = klemme((s - LAUF * 0.8) / 0.62), von = -104, bis = 92;
  for (let i = 0; i < 30; i++) {
    const u = (i + hash2(i, 1, 3)) / 30, alt = p - u, h = 20 + 46 * hash2(i, 2, 3) * (0.45 + 0.55 * (1 - alt));
    if (alt < 0 || weht >= 1) continue;
    e.ballen({
      x: mix(von, bis, u) - 14 * weht * (1 - u), y: -h * (0.5 + 0.5 * hash2(i, 3, 3)) - 18 * weht, r: (14 + 18 * hash2(i, 4, 3)) * (1 + 0.5 * weht) * Math.min(1, 0.55 + 1.6 * u), deck: 0.92 * (1 - glatt(0.3, 1, weht)) * (0.5 + 0.5 * (1 - alt)),
      seed: 3 + i, s: s * 0.8, flach: 0.6, zer: 0.25 * alt + 0.85 * glatt(0.1, 1, weht), rand: 0.26 + 0.6 * weht,
    });
  }
  const st = (1 - klemme((s - 0.05) / 0.4)) ** 2.4, kopf = mix(von, bis + 14, p);
  for (const [dy, breit, k] of [[-60, 1.9, 0.75], [-36, 2.4, 0.9], [-14, 1.6, 0.65]]) l.faden((u) => [mix(von, kopf, u), dy + 5 * Math.sin(u * 5 + dy) - 9 * u * (dy < -30 ? 1 : 0)], [0, 1], 26, breit, k * st, 50 - dy, S.silber);
}

function stich(i: number): Ebenen {
  const s = (i + 0.7) / STICH.fps, d = s - SCHNITT.bei, t = new Tafel({ links: 2.75, rechts: 2.75, oben: 2.75, unten: 0.45 }, STICH.dichte), e = new Rauch(t);
  schattenlauf(e, t.licht, s);
  quell(e, s, (q) => [(hash2(q, 7, 1) - 0.5) * 86, -8 - 66 * hash2(q, 8, 1)], { von: SCHNITT.bei, dauer: 0.12, n: 18, r: 25, deck: 0.7, seed: 131, steig: 34, wind: 12, leben: 0.62 });
  e.auf();
  schnittlinie(t.licht, d);
  splitter(t.licht, d);
  return t.fertig({ hof: 0.6, rad: 8, ton: 0.8 });
}

export const stuecke: Stueck[] = [
  { id: 'zauber/rueckenstich', masstab: STICH.dichte, bewegungen: { stich: { frames: STICH.frames, fps: STICH.fps, male: stich } } },
  { id: 'zauber/rauchbombe', masstab: RAUCH.dichte, bewegungen: { rauch: { frames: RAUCH.frames, fps: RAUCH.fps, male: rauch }, blitz: { ...BLITZ, male: blitz } } },
];
