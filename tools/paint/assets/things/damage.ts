// Schaden an Mauerwerk: Risse in drei Stufen zum Überlegen (90 breit, 120 hoch, Fuß unten Mitte) und Schutt am Boden.
import { Blatt, fbm, hash2, hex, klemme, kurve, mix3, zufall, type Ebenen, type Pt, type Stueck } from '../../core';
import { fertig, holz, stein, still, stueck, type P2 } from './common';
import { quader } from './resourceIcons';
import { brocken } from './rock';

const TIEF = hex('#241c18'), BRUCH = stein(41, 0, hex('#b9ae98'), hex('#857c6d'), hex('#dcd2bb'));

/** Gezackter Weg: Start, Richtung, Länge; folgt grob den Fugen, darum wechseln steile und flache Stücke. */
function weg([x, y]: P2, w: number, lang: number, seed: number): P2[] {
  const r = zufall(seed), p: P2[] = [[x, y]], n = Math.max(3, Math.round(lang / 8));
  for (let i = 0; i < n; i++) {
    const a = w + (i % 2 ? 0.75 : -0.55) * (0.6 + r() * 0.7), l = (lang / n) * (0.75 + r() * 0.6);
    x += Math.cos(a) * l;
    y += Math.sin(a) * l;
    p.push([x, y]);
  }
  return p;
}

/** Riss als kantige Fläche, an beiden Enden spitz; `mitte` ist die breiteste Stelle (0 = am Anfang, für Äste), `rand` die Farbe der hellen Bruchkante. */
export function riss(b: Blatt, p: P2[], breite: number, seed: number, mitte = 0.4, rand = hex('#d8cdb4')): void {
  const n = p.length - 1, flaeche = (k: number, d: number): P2[] => {
    const links: P2[] = [], rechts: P2[] = [];
    p.forEach(([x, y], i) => {
      const [ax, ay] = p[Math.max(0, i - 1)], [cx, cy] = p[Math.min(n, i + 1)], l = Math.hypot(cx - ax, cy - ay) || 1, t = i / n, voll = t < mitte ? t / mitte : (1 - t) / (1 - mitte), w = k * breite * (0.12 + 0.88 * voll) * (0.6 + 0.8 * hash2(i, seed));
      links.push([x + ((cy - ay) / l) * w + d, y - ((cx - ax) / l) * w + d]);
      rechts.unshift([x - ((cy - ay) / l) * w * (0.5 + hash2(i, seed + 1)) + d, y + ((cx - ax) / l) * w * (0.5 + hash2(i, seed + 1)) + d]);
    });
    return [...links, ...rechts];
  };
  b.form(flaeche(1.1, breite * 0.5), { f: rand, rund: breite, ao: 0, a: 0.45, lk: 0.7 });
  b.form(flaeche(1, 0), { f: TIEF, rund: breite, flach: -1, ao: 0, a: 0.94, lk: 0.1 });
}

/** Hauptriss mit Ästen. */
function geaest(b: Blatt, start: P2, w: number, lang: number, breite: number, seed: number, aeste: number): void {
  const p = weg(start, w, lang, seed);
  for (let i = 0; i < aeste; i++) {
    const k = 1 + Math.floor(hash2(i, seed + 1) * (p.length - 2)), s = i % 2 ? 1 : -1;
    riss(b, weg(p[k], w + s * (0.75 + 0.5 * hash2(i, seed + 2)), lang * (0.24 + 0.2 * hash2(i, seed + 3)), seed + 7 + i), breite * 0.6, seed + i, 0);
  }
  riss(b, p, breite, seed);
}

/** Ausgebrochene Stelle: helle Bruchflächen am Rand, innen dunkel mit Resten von Füllstein. */
function loch(b: Blatt, x: number, y: number, rx: number, ry: number, seed: number): void {
  const n = 13, rand = (k: number): Pt[] => Array.from({ length: n }, (_v, i) => { const w = (i / n) * Math.PI * 2, q = k * (0.78 + 0.44 * hash2(i, seed)); return [x + Math.cos(w) * rx * q, y + Math.sin(w) * ry * q, 1]; });
  b.form(kurve(rand(1), true, 3), { f: BRUCH, rund: 3.4, flach: -1.5, ao: 0, a: 0.96, win: 0.6 });
  b.form(kurve(rand(0.74).map(([u, v]) => [u - 1, v - 1.2, 1]), true, 3), { f: (u, v) => mix3(hex('#4a3e34'), TIEF, klemme((y + ry * 0.5 - v) / ry + (fbm(u / 4, v / 4, 2, seed) - 0.5))), rund: 3, flach: -1, ao: 0.5, aoR: 2, lk: 0.3 });
  for (let i = 0; i < 5; i++) {
    const u = x + (hash2(i, seed + 4) - 0.5) * rx * 1.1, w = 5 + hash2(i, seed + 5) * 5;
    brocken(b, { x: u, y: y + ry * (0.62 - 0.2 * hash2(i, seed + 6)), b: w, h: w * 0.8, n: 10, seed: seed + i, f: (p, q) => mix3(BRUCH(p, q), hex('#4a4038'), 0.35), lk: 0.85 });
  }
}

const blatt = () => new Blatt(110, 130, 4, -55, -125);

function risse(stufe: 1 | 2 | 3): Ebenen {
  const b = blatt();
  if (stufe === 1) {
    geaest(b, [14, -117], 1.95, 74, 1.7, 11, 3);
    geaest(b, [-30, -44], 1.25, 40, 1.2, 23, 1);
  } else if (stufe === 2) {
    geaest(b, [18, -119], 1.9, 98, 2.6, 11, 5);
    geaest(b, [-36, -92], 1.05, 74, 2, 31, 3);
    loch(b, 2, -72, 13, 11, 5);
    loch(b, 32, -26, 8, 7, 9);
  } else {
    geaest(b, [24, -119], 1.85, 108, 3.4, 11, 6);
    geaest(b, [-27, -113], 1.35, 96, 2.8, 31, 5);
    geaest(b, [40, -72], 2.3, 62, 2.2, 47, 2);
    loch(b, 0, -76, 25, 23, 5);
    loch(b, 27, -28, 13, 11, 9);
    loch(b, -29, -30, 11, 10, 14);
  }
  return fertig(b);
}

/** Zerborstener Balken; das Ende splittert. */
function balken(b: Blatt, x0: number, y0: number, x1: number, y1: number, d: number, seed: number): void {
  const w = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(w) * d, ny = Math.cos(w) * d, vor = (k: number, s: number): P2 => [x1 + Math.cos(w) * k + nx * s, y1 + Math.sin(w) * k + ny * s];
  b.form([[x0 + nx, y0 + ny], vor(0, 1), vor(6, 0.55), vor(1, 0.3), vor(9, -0.1), vor(2, -0.4), vor(5, -0.8), vor(-1, -1), [x0 - nx, y0 - ny]], { f: holz(seed, w, hex('#76553b'), hex('#3a281d'), hex('#a47e56')), rund: d * 0.8, ao: 0.65, aoR: 4, win: w });
}

function haufen(b: Blatt, breite: number, hoch: number, n: number, seed: number): void {
  const farben = [stein(1, 0.35, hex('#9c9588'), hex('#67635d'), hex('#c4baa4')), stein(2, 0.2, hex('#847d74'), hex('#514e4b'), hex('#a9a091')), stein(3, 0, hex('#b3a791'), hex('#7a7162'), hex('#d6cab0'))];
  for (let i = 0; i < n; i++) {
    const t = i / n, u = (hash2(i, seed) * 2 - 1) * (0.5 + 0.5 * t), h = hoch * (1 - Math.abs(u) ** 1.5) * (1 - t), w = (0.115 + 0.12 * hash2(i, seed + 1)) * breite * (1 - 0.55 * t), y = 5 - h;
    const x = klemme(u * breite * 0.5, -breite / 2 + w * 0.55, breite / 2 - w * 0.55);
    brocken(b, { x, y, b: w, h: w * (0.62 + 0.25 * hash2(i, seed + 2)), n: 9 + (i % 5), seed: seed + i * 3, f: farben[i % 3] });
  }
}

/** Mörtelstaub und Splitter am Fuß. */
function staub(b: Blatt, breite: number, seed: number): void {
  b.form(kurve([[-breite * 0.5, 5, 1], [-breite * 0.36, 0], [0, -4], [breite * 0.36, 0.4], [breite * 0.5, 5, 1]]), { f: stein(17, 0, hex('#8f8577'), hex('#605850'), hex('#aea38f')), rund: 4, win: 0 });
  for (let i = 0; i < breite * 0.4; i++) { const x = (hash2(i, seed) - 0.5) * breite, s = 0.6 + 1.3 * hash2(i, seed + 2); b.strich([[x, 4.4 - hash2(i, seed + 1) * 3, s], [x + s, 4 - hash2(i, seed + 1) * 3, s * 0.7]], mix3(hex('#6b645a'), hex('#c9bfa9'), hash2(i, seed + 3)), { ao: 0.4, aoR: 1 }); }
}

function schutt(): Ebenen {
  const b = new Blatt(172, 66, 4, -86, -58);
  staub(b, 158, 3);
  balken(b, -14, -2, -50, -42, 3.6, 5);
  balken(b, 14, -4, 40, -38, 3, 6);
  haufen(b, 146, 24, 24, 51);
  quader(b, [-52, -2], [20, 14, 11], 21);
  balken(b, -8, 3, 54, -17, 3.4, 7);
  quader(b, [30, 5], [22, 14, 11], 22);
  haufen(b, 150, 4, 12, 83);
  return fertig(b);
}

function schuttKlein(): Ebenen {
  const b = new Blatt(92, 42, 5, -46, -34);
  staub(b, 80, 5);
  balken(b, -22, 1, 10, -20, 2.4, 8);
  haufen(b, 72, 14, 13, 23);
  quader(b, [6, 4], [15, 10, 8], 23);
  haufen(b, 76, 2, 7, 97);
  return fertig(b);
}

export const schaden: Stueck[] = [
  ...([1, 2, 3] as const).map((s) => stueck(`objekte/riss-${s}`, { idle: still(() => risse(s)) })),
  stueck('objekte/schutt', { idle: still(schutt) }),
  stueck('objekte/schutt-klein', { idle: still(schuttKlein) }),
];
