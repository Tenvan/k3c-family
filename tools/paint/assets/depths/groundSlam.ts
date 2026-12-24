// Flächenschlag der Bosse: `schlagriss` ist der aufgeplatzte Boden, genau so breit wie der getroffene Bereich, `schlagbrocken` sind die
// Stücke, die davonfliegen (je Bild ein anderes, Fußpunkt in der Mitte, das Spiel wirft und dreht sie), `schlagstaub` ist eine Wolke
// der Staubwelle, hell und ohne Farbe: Das Spiel färbt sie je Boss. Zeichnen: fx/painted_slams.rs.
import { Blatt, hash2, hex, klemme, MASSSTAB, mix, zufall, type Ebenen, type RGB, type Stueck } from '../../core';
import { ballen, leer } from '../effects/common';
import { EISEN, EISEN_D, fertig, holz, lage, metall, stueck, type P2 } from '../things/common';
import { brocken } from '../things/rock';
import { FELS, gestein, Glut, innenlicht, kristall, toene, type Edelstein } from './common';

/** Halbmesser in Units, für die der Riss gemalt ist: Endbosse und Troll-König (data/bosses.json); kleinere streckt das Spiel. */
export const SCHLAGRADIEN = { schmal: 3, breit: 5 } as const;
/** Bilder, in denen der Riss nach außen läuft; danach steht das letzte. */
const RISS_BILDER = 6, RISS_FPS = 24, DICHTE = 0.8;
/** Der Boden liegt flach: Tiefe des getroffenen Kreises im Bild, in Punkten. */
const TIEF = 18;
const KLUFT: RGB = hex('#0f0d11'), KANTE: RGB = hex('#b3afb8');

/** Ein Riss von der Mitte nach außen: Richtung `w`, Länge 0 … 1 des Halbmessers, Breite. */
interface Lauf { w: number; lang: number; dick: number; seed: number }
function laeufe(seed: number): Lauf[] {
  const r = zufall(seed), o: Lauf[] = [{ w: 0.05, lang: 1, dick: 6, seed: 1 }, { w: Math.PI + 0.04, lang: 1, dick: 6, seed: 2 }];
  for (let i = 0; i < 11; i++) o.push({ w: (i / 11) * Math.PI * 2 + 0.3 + (r() - 0.5) * 0.4, lang: 0.45 + 0.5 * r(), dick: 2.6 + 2.2 * r(), seed: 3 + i });
  return o;
}

/** Punkte eines Laufs bis zum Anteil `t`; die Zacken hängen nur an Stelle und Seed, nicht am Bild. */
function zacken(l: Lauf, halb: number, t: number): P2[] {
  const n = Math.max(3, Math.round((l.lang * halb) / 9)), ende = Math.max(1, Math.ceil(n * t)), o: P2[] = [];
  for (let i = 0; i <= ende; i++) {
    const q = Math.min(i / n, 1), ab = (hash2(i, l.seed, 5) - 0.5) * (i % 2 ? 1 : 0.5) * 9 * Math.min(1, (n - i) / 2 + 0.1) * Math.min(1, i / 2), R = q * l.lang * halb;
    const quer = Math.abs(Math.sin(l.w));
    o.push([Math.cos(l.w) * R + ab * quer * 1.6, Math.sin(l.w) * q * l.lang * TIEF + ab * (1 - quer * 0.5)]);
  }
  return o;
}

/** Bild `bild` des Risses für den Halbmesser `r`; die Glut darin zeigt das Spiel nur bei Kristall. */
function schlagriss(r: number, seed: number, bild: number): Ebenen {
  const halb = r * MASSSTAB, t = ((bild + 1) / RISS_BILDER) ** 0.7, alle = laeufe(seed);
  const b = new Blatt(Math.ceil(halb * 2) + 16, TIEF * 2 + 34, 4, -Math.ceil(halb) - 8, -TIEF - 20);
  // Trichter in der Mitte, flach und dunkel
  b.form(Array.from({ length: 40 }, (_v, i): P2 => { const w = (i / 40) * Math.PI * 2, k = 0.75 + 0.5 * hash2(i, seed); return [Math.cos(w) * halb * 0.13 * k * t, Math.sin(w) * 6.5 * k * t]; }), { f: KLUFT, a: 0.82, rund: 5, flach: -1, ao: 0, lk: 0.4 });
  // Erst alle hellen Bruchkanten, dann die Klüfte darüber: So bleibt kein Riss von der Kante des nächsten durchschnitten
  for (const kante of [true, false]) for (const l of alle) {
    const p = zacken(l, halb, t), n = p.length - 1, d = l.dick * (0.75 + 0.25 * t), breit = (i: number) => Math.max(0.55, d * (1 - 0.85 * (i / n)));
    if (kante) b.strich(p.map(([x, y], i) => [x, y + breit(i) * 0.8, breit(i) * 0.7]), KANTE, { a: 0.7 });
    else b.strich(p.map(([x, y], i) => [x, y, breit(i)]), KLUFT, { lk: 0.2, rund: d });
  }
  schollen(b, halb, t, seed);
  const e = fertig(b, DICHTE), g = new Glut(e, DICHTE);
  for (const l of alle) {
    const p = zacken(l, halb, t), n = p.length - 1;
    g.zug(p.map(([x, y], i) => [x, y, Math.max(0.3, l.dick * 0.42 * (1 - i / n))]), (u, rand) => [[1, 1, 1], 0.95 * (1 - u) ** 0.6 * (1 - 0.5 * rand)]);
  }
  g.schein(0, 0, halb * 0.45, [1, 1, 1], 0.3 * t, 2, 0.16);
  return e;
}

/** Hochgedrückte Schollen neben der Mitte; nach außen kleiner und seltener. */
function schollen(b: Blatt, halb: number, t: number, seed: number): void {
  const r = zufall(seed * 7 + 3), l = Array.from({ length: Math.round(halb / 8) }, (_v, i, n = Math.round(halb / 8)) => ({ q: ((i + r()) / n) * 1.8 - 0.9, y: (r() - 0.45) * TIEF * 1.5, s: r(), seed: Math.floor(r() * 900) }));
  for (const { q, y, s, seed: n } of l.sort((a, c) => a.y - c.y)) {
    if (Math.abs(q) > t) continue;
    const g = (9 + 17 * s) * (1.1 - 0.75 * Math.abs(q));
    brocken(b, { x: q * halb * 0.93, y: y + 3, b: g * 1.25, h: g * 0.72, n: 10, seed: n, f: gestein(n), grat: 1.3 });
  }
}

const KLAR: Edelstein[] = [{ toene: toene('#3f8fd8', '#1b3f86', '#c9f0ff'), licht: hex('#58c4ff') }, { toene: toene('#8a62d6', '#3d2682', '#e3ccff'), licht: hex('#b684ff') }];
/** Größe der Brocken je Bild in Punkten. */
const GROSS = [30, 24, 20, 17, 26, 14];
const blatt = () => new Blatt(56, 56, 5, -28, -28);

function fels(i: number): Ebenen {
  const b = blatt(), g = GROSS[i];
  brocken(b, { x: 0, y: g * 0.42, b: g * 1.12, h: g * 0.86, n: 13, seed: 300 + i * 7, f: gestein(300 + i, FELS), grat: 1.4 });
  return fertig(b);
}

/** Grube: abwechselnd geborstene Bohlen und verbogene Eisenstücke mit Nieten. */
function eisen(i: number): Ebenen {
  const b = blatt(), g = GROSS[i], w = -0.35 + 0.2 * (i % 3), q = lage(0, 0, w), z = (k: number) => hash2(k, i, 31);
  if (i % 2 === 0) {
    const L = g * 0.85, d = g * 0.2, kopf = (s: number): P2[] => [-1, -0.45, 0.1, 0.5, 1].map((v, k): P2 => [s * L * (0.72 + 0.3 * z(k + (s > 0 ? 9 : 0)) + (k % 2 ? 0.14 : -0.1)), v * d]);
    b.form(q.li([...kopf(1), ...kopf(-1).reverse()]), { f: holz(40 + i, w), rund: d * 0.5, ao: 0.7, aoR: 3, win: w });
    for (const v of [-0.4, 0.3]) b.strich(q.gl([[-L * 0.7, d * v, 0.3], [0, d * (v + 0.15), 0.9], [L * 0.7, d * v, 0.3]]), hex('#2b1c14'), { nur: true, a: 0.7 });
    return fertig(b);
  }
  const a = g * 0.72, h = g * 0.3, blank = hex('#aeb4bd');
  b.form(q.li([[-a, h * 0.5], [-a * 0.86, -h * 0.7], [-a * 0.1, -h * 1.1], [a * 0.75, -h * 0.5], [a, h * 0.25], [a * 0.55, h * 0.8], [-a * 0.05, h * 0.25], [-a * 0.6, h * 0.95]]), { f: metall(EISEN, EISEN_D, blank, w, g * 0.5, i), rund: 3, glanz: 0.9, ao: 0.6, aoR: 3 });
  b.strich(q.gl([[-a * 0.8, -h * 0.55, 0.4], [-a * 0.1, -h * 0.9, 1], [a * 0.7, -h * 0.38, 0.4]]), blank, { nur: true, a: 0.85 });
  for (const x of [-0.55, 0.45]) b.form(q.li(Array.from({ length: 12 }, (_v, k): P2 => [a * x + Math.cos((k * Math.PI) / 6) * 2.1, -h * 0.2 + Math.sin((k * Math.PI) / 6) * 2.1])), { f: hex('#8a5a3a'), rund: 2, glanz: 0.6, ao: 0.8, aoR: 1.5 });
  return fertig(b);
}

/** Kristallsplitter: an beiden Enden gebrochen oder spitz, mit Licht im Innern. */
function splitter(i: number): Ebenen {
  const b = blatt(), g = GROSS[i], s = KLAR[i % 3 === 2 ? 1 : 0], k = [0, g * 0.62, g * 1.3, g * 0.5, 0.25 - 0.12 * i, 70 + i] as const;
  kristall(b, k, s);
  const e = fertig(b);
  innenlicht(new Glut(e), k, s, 0.75, mix(0.3, 0.55, klemme(i / 5)));
  return e;
}

/** Staubwolke: Ballen quellen vom Boden auf, rollen auseinander und vergehen. */
function staub(i: number, n: number): Ebenen {
  const f = 0.8, e = leer([-50, 50], -50, f), r = zufall(23), t = (i + 0.5) / n, d = e.farbe.d;
  for (let k = 0; k < 14; k++) {
    const w = ((k * 5) % 14) / 6.5 - 1, a = r(), hoch = r(), u = klemme((t - 0.1 * r()) / 0.9), lauf = 1 - (1 - u) ** 2.6, g = (13 + 7 * a) * (0.55 + 0.6 * lauf) * (1 - 0.35 * Math.abs(w));
    ballen(e, f, { x: w * (7 + 20 * lauf), y: -g * 0.42 - 14 * hoch * (1 - Math.abs(w) * 0.8) * lauf, r: g, a: (0.6 + 0.2 * a) * Math.min(1, 0.4 + u * 8) * (1 - u ** 1.6) ** 1.3, seed: 400 + k * 5, dreh: Math.sign(w) * lauf * 1.4 + k, platt: 0.74, hell: 0.1 });
  }
  // Entfärbt und aufgehellt, damit die Farbe aus dem Spiel gilt; die Farbe liegt mit der Deckung verrechnet im Blatt
  for (let q = 0; q < d.length; q += 4) d.fill(Math.min(d[q + 3], (d[q] * 0.3 + d[q + 1] * 0.59 + d[q + 2] * 0.11) * 1.15), q, q + 3);
  return e;
}

const je = (male: (i: number) => Ebenen) => ({ frames: GROSS.length, fps: 1, male });

export const flaechenschlag: Stueck[] = [
  {
    id: 'effekte/schlagriss', masstab: MASSSTAB * DICHTE,
    bewegungen: Object.fromEntries(Object.entries(SCHLAGRADIEN).map(([name, r], k) => [name, { frames: RISS_BILDER, fps: RISS_FPS, male: (i: number) => schlagriss(r, 61 + k * 10, i) }])),
  },
  { id: 'effekte/schlagstaub', masstab: MASSSTAB * 0.8, bewegungen: { idle: { frames: 10, fps: 16, male: staub } } },
  stueck('effekte/schlagbrocken', { fels: je(fels), eisen: je(eisen), kristall: je(splitter) }),
];
