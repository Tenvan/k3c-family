// Wirbel im Steinkreis: Nebel, der in drei Armen in die Tiefe zieht. Die Striche bleiben an ihrem Platz und wechseln nur die Farbe, so läuft die
// Schleife ohne Naht. Farbe liegt in der Glut, darunter dunkler Grund; Spiralen und Steinkanten glühen mit, darum gehört das Blatt VOR die Steine.
import { Bild, fbm, glatt, hash2, hex, klemme, mix, mix3, reihe, skaliere, strich, zufall, type Bewegung, type Ebenen, type Stueck } from '../../core';
import { inUnits, stueck, type P2 } from '../things/common';
import { Glut, puls } from '../things/glow';
import { OEFFNUNG, RITZUNG, steintor } from './henge';

const TAU = Math.PI * 2, REIHE = ['#070d20', '#122a52', '#2a4f9c', '#5f7fd8', '#a9b8f6', '#f0f4ff'].map(hex), BLAU = hex('#4a74e8'), HELL = hex('#b4c8ff'), VIOLETT = hex('#8a5ce0');
const B = 276, HOCH = 342, FX = 138, FY = 309;
/** Weicher Wirbel: zwei Drittel der Dichte genügen, wie beim Portal. */
const DICHTE = 2 / 3;

/** Zustand eines Bilds: t Lage in der Schleife, um Drehung, hell Hitze, weit/hoch Öffnung, wild Unruhe, ritz Glut der Spiralen. */
interface Lauf { t: number; um: number; hell: number; weit: number; hoch: number; wild: number; ritz: number }
interface Zug { d: number; w: number; ton: number; l: number; b: number; kr: number; lage: number }

let vorrat: Zug[] | null = null;
function zuege(): Zug[] {
  if (vorrat) return vorrat;
  const r = zufall(29), alle: Zug[] = [];
  for (const [lage, n] of [860, 820, 600].entries()) for (let i = 0; i < n; i++) {
    const d = Math.sqrt(r()), w = r() * TAU, ton = (fbm(Math.cos(w) * d * 3 + 4, Math.sin(w) * d * 7 + 4, 3, 19) - 0.5) * 0.6;
    alle.push({ d, w, ton, l: (10 + 18 * d) * [1.25, 0.9, 0.6][lage] * (0.6 + r() * 0.8), b: [4.8, 2.4, 1.1][lage] * (0.6 + r() * 0.8), kr: 0.8 * r(), lage });
  }
  return (vorrat = alle);
}

const TOR = 4;
/** Rand der Öffnung in Richtung w: eine Überellipse, damit der Nebel das hohe Tor bis in die Ecken füllt. */
function saum(w: number, q: Lauf): number {
  const c = Math.abs(Math.cos(w)), s = Math.abs(Math.sin(w)), form = (c ** TOR + s ** TOR) ** (-1 / TOR);
  return form * (0.93 + 0.12 * (fbm(Math.cos(w) * 2 + 5, Math.sin(w) * 2 + 5, 3, 18) - 0.5) + (0.02 + 0.045 * q.wild) * Math.sin(w * 4 + TAU * q.t) + (0.015 + 0.035 * q.wild) * Math.sin(w * 7 - TAU * q.t * 2));
}
const punkt = (q: Lauf, w: number, d: number): P2 => [FX + OEFFNUNG.x + Math.cos(w) * d * OEFFNUNG.a * q.weit, FY + OEFFNUNG.y + Math.sin(w) * d * OEFFNUNG.h * q.hoch];
const laengs = (q: Lauf, w: number) => Math.atan2(Math.cos(w) * OEFFNUNG.h * q.hoch, -Math.sin(w) * OEFFNUNG.a * q.weit);

/** Dunkle Tiefe hinter dem Nebel. */
function grund(m: Bild, q: Lauf): void {
  const A = OEFFNUNG.a * q.weit, H = OEFFNUNG.h * q.hoch;
  for (let y = 0; y < HOCH; y++) for (let x = 0; x < B; x++) {
    const u = (x + 0.5 - FX - OEFFNUNG.x) / A, v = (y + 0.5 - FY - OEFFNUNG.y) / H, k = Math.abs(u) < 1.4 && Math.abs(v) < 1.4 ? saum(Math.atan2(v, u), q) - Math.hypot(u, v) : -1;
    if (k > 0) m.punkt(x, y, REIHE[1], klemme(k * A * 0.25));
  }
}

function wirbelbild(q: Lauf): Bild {
  const m = new Bild(B, HOCH), gr = Math.min(1, Math.sqrt(q.weit * q.hoch) + 0.15);
  if (OEFFNUNG.a * q.weit < 1.5) return m;
  grund(m, q);
  for (const [i, s] of zuege().entries()) {
    const d = s.d * 1.3;
    if (d > saum(s.w, q) - 0.02) continue;
    const [x, y] = punkt(q, s.w, d), arm = 0.5 + 0.5 * Math.sin(s.w * 3 + Math.log(d + 0.12) * 4.6 + q.um + s.ton * 8);
    let h = 0.08 + arm ** 1.4 * (0.62 + 0.12 * q.wild) * glatt(0.1, 0.42, d) + s.ton * 0.7 - glatt(0.8, 1.05, d) * 0.06 + q.hell;
    if (s.lage === 2 && h < 0.46) continue;
    if (s.lage === 2) h += 0.15;
    const f = reihe(REIHE, klemme(h));
    strich(m, x, y, laengs(q, s.w) - 0.36, s.l * gr, s.b * gr, mix3(f, VIOLETT, 0.34 * glatt(0.5, 1, d) * (1 - klemme(h))), 0.75 * (s.lage === 2 ? glatt(0.58, 0.68, h) : 1), i, { kr: -s.kr, sperre: true, trocken: 0.7 });
  }
  fransen(m, q);
  return m;
}

/** Nebelfransen am Rand; bei Unruhe schlagen sie hinaus. */
function fransen(m: Bild, q: Lauf): void {
  for (let i = 0; i < 90; i++) {
    const w = hash2(i, 153) * TAU, [x, y] = punkt(q, w, saum(w, q)), zuck = 0.5 + 0.5 * Math.sin(TAU * (q.t * (1 + (i % 2)) + hash2(i, 157)));
    if (y > FY + 2) continue;
    strich(m, x, y, laengs(q, w) + (0.7 - hash2(i, 154)) * (0.9 + q.wild * 0.6), (7 + hash2(i, 155) * 16) * (1 + q.wild * zuck * 1.1), 1.2 + hash2(i, 156) * 1.8, reihe(REIHE, klemme(0.42 + 0.34 * zuck + q.hell)), 0.6, i, { kr: 0.6 });
  }
}

let steine: { deckung: Bild; normal: Bild } | null = null;
function steinbild(): { deckung: Bild; normal: Bild } {
  if (steine) return steine;
  const b = steintor(1.5), d = new Bild(b.w, b.h), n = new Bild(b.w, b.h);
  for (let i = 0; i < b.a.length; i++) {
    d.d[i * 4 + 3] = b.a[i];
    n.d.set([b.nx[i], b.ny[i], b.lk[i], b.a[i]], i * 4);
  }
  return (steine = { deckung: skaliere(d, B, HOCH), normal: skaliere(n, B, HOCH) });
}

/** Kaltes Licht auf den Kanten, die dem Nebel zugewandt sind. */
function steinlicht(e: Ebenen, q: Lauf): void {
  const { normal } = steinbild(), g = e.glut!, kraft = (0.36 + q.hell * 0.9) * Math.min(1, q.weit * 1.4);
  for (let y = 0; y < HOCH; y++) for (let x = 0; x < B; x++) {
    const i = (y * B + x) * 4, a = normal.d[i + 3];
    if (a < 0.05) continue;
    const dx = FX + OEFFNUNG.x - x, dy = (FY + OEFFNUNG.y - y) * 0.5, r = Math.hypot(dx, dy) || 1, zu = glatt(0.1, 0.8, (normal.d[i] * dx + normal.d[i + 1] * dy) / r + 0.15);
    const k = kraft * zu * Math.exp(-(((r - 50) / 42) ** 2)) * normal.d[i + 2];
    for (let c = 0; c < 3; c++) g.d[i + c] += BLAU[c] * k;
  }
}

/** Spiralen glühen nacheinander auf. */
function ritzglut(g: Glut, q: Lauf): void {
  for (const [i, z] of RITZUNG.entries()) {
    const k = q.ritz * (0.45 + 0.55 * puls(q.t, (i % 7) / 7 + 0.06, 0.24)) * (1 + 0.5 * q.wild);
    if (k <= 0.02) continue;
    g.zug(z.map(([x, y]) => [x, y, 4.4]), (_t, rand) => [BLAU, 0.3 * k * (1 - rand) ** 1.6]);
    g.zug(z.map(([x, y]) => [x, y, 1.15]), (_t, rand) => [mix3([0.92, 0.96, 1], HELL, rand), 0.9 * k * (1 - 0.5 * rand)]);
  }
}

/** Lichtflocken, die in das Tor hineingezogen werden. */
function flocken(g: Glut, q: Lauf, n: number): void {
  for (let i = 0; i < n; i++) {
    const p = (q.t * (1 + (i % 2)) + hash2(i, 171)) % 1, w = hash2(i, 172) * TAU - p * 1.6, d = mix(1.1 + hash2(i, 173) * 0.8, 0.5, p * p), k = glatt(0, 0.15, p) * glatt(1, 0.75, p);
    const x = klemme(OEFFNUNG.x + Math.cos(w) * d * OEFFNUNG.a, -118, 118), y = OEFFNUNG.y + Math.sin(w) * d * OEFFNUNG.h;
    if (y < 2 && y > -298) g.strich(x, y, w - 1.2, 1.4 + hash2(i, 174) * 2.6, 1, HELL, 0.95 * k * q.ritz, i, { form: 2, var: 0 });
  }
}

/** Bögen aus Licht vom Nebel zu den Spiralen, springen alle vier Bilder (unter drei Sprüngen je Sekunde). */
function boegen(g: Glut, q: Lauf, bild: number): void {
  const n = q.wild > 0.5 ? 3 : 0, takt = Math.floor(bild / 4);
  for (let i = 0; i < n; i++) {
    const s = takt * 7 + i, seite = i % 2 ? 1 : -1, y0 = -40 - hash2(s, 181) * 170, y1 = y0 - 20 + hash2(s, 182) * 40, p: [number, number, number][] = [];
    for (let k = 0; k <= 8; k++) p.push([seite * mix(OEFFNUNG.a * 0.45, 88, k / 8), mix(y0, y1, k / 8) - 16 * Math.sin((Math.PI * k) / 8) + (hash2(s, 190 + k) - 0.5) * 9, 0.9 * (1 - k / 10)]);
    const k = (0.55 + 0.45 * Math.cos(((bild % 4) / 4) * Math.PI)) * q.wild;
    g.zug(p.map(([x, y]) => [x, y, 4]), (_t, rand) => [BLAU, 0.28 * k * (1 - rand) ** 2]);
    g.zug(p, (t) => [mix3([0.94, 0.97, 1], HELL, t), k]);
  }
}

function bild(q: Lauf, nummer = 0, funken = 46): Ebenen {
  const m = wirbelbild(q), { deckung } = steinbild(), farbe = new Bild(B, HOCH), e: Ebenen = { farbe, fx: FX, fy: FY }, g = new Glut(e);
  for (let i = 0; i < m.d.length; i += 4) {
    const frei = 1 - klemme(deckung.d[i + 3]), a = klemme(m.d[i + 3]) * frei;
    if (a <= 0) continue;
    for (let c = 0; c < 3; c++) {
      farbe.d[i + c] = Math.min(m.d[i + c], 1) * 0.14 * frei;
      g.bild.d[i + c] = m.d[i + c] * 0.92 * frei;
    }
    farbe.d[i + 3] = a;
  }
  g.schein(OEFFNUNG.x, OEFFNUNG.y, 128, BLAU, 0.1 + q.hell * 0.5 * q.weit, 1.8);
  steinlicht(e, q);
  ritzglut(g, q);
  flocken(g, q, funken);
  boegen(g, q, nummer);
  return e;
}

const idle = (i: number, n: number) => bild({ t: i / n, um: (TAU * i) / n, hell: 0.02, weit: 1, hoch: 1, wild: 0, ritz: 0.8 }, i);
const offen = (i: number, n: number) => bild({ t: i / n, um: (TAU * 2 * i) / n, hell: 0.09 + 0.05 * Math.sin((TAU * 2 * i) / n), weit: 1.04, hoch: 1.02, wild: 1, ritz: 1.15 }, i, 80);

/** Das Tor erlischt: Aufhellen, der Nebel stürzt zu einem Spalt zusammen, ein letzter Schein, sinkende Funken. */
function bruch(i: number, n: number): Ebenen {
  const s = i / (n - 1), zu = glatt(0.16, 0.72, s), weit = s > 0.78 ? 0 : 1.04 * (1 - zu) ** 1.3 + 0.05 * (1 - glatt(0.66, 0.78, s));
  const q: Lauf = { t: s, um: TAU * 3.4 * s ** 1.6, hell: 0.32 * glatt(0, 0.14, s) * (1 - 0.35 * zu), weit, hoch: 1.02 * (1 - 0.85 * glatt(0.52, 0.8, s)), wild: s < 0.7 ? 1 : 0, ritz: 1 - glatt(0.45, 0.9, s) };
  const e = bild(q, i, Math.round(80 * (1 - s))), g = new Glut(e), blitz = Math.exp(-(((s - 0.818) / 0.06) ** 2));
  g.schein(OEFFNUNG.x, OEFFNUNG.y, 124, HELL, 0.7 * blitz, 1.9);
  for (let k = 0; k < 46 && blitz > 0.05; k++) {
    const w = (k / 46) * TAU + hash2(k, 164), l = (18 + 44 * hash2(k, 165) ** 2) * blitz, d = 6 + l * 0.9;
    g.strich(OEFFNUNG.x + Math.cos(w) * d, OEFFNUNG.y + Math.sin(w) * d * 1.25, Math.atan2(Math.sin(w) * 1.25, Math.cos(w)), l, 1.4 + 2.4 * hash2(k, 166), mix3([0.96, 0.98, 1], HELL, hash2(k, 167)), 0.75 * blitz, k, { trocken: 0.7 });
  }
  if (s > 0.8) for (let k = 0; k < 60; k++) {
    const u = (s - 0.8) / 0.2, w = hash2(k, 161) * TAU, d = (16 + 92 * hash2(k, 162)) * (1 - (1 - u) ** 2), x = OEFFNUNG.x + Math.cos(w) * d, y = OEFFNUNG.y + Math.sin(w) * d * 1.2 + 60 * u * u;
    if (y < 4 && Math.abs(x) < 120) g.strich(x, y, w + u, 3.4 * (1 - 0.5 * u), 1.1, mix3([0.95, 0.97, 1], BLAU, u), (1 - u) * 1.05, k, { form: 2, var: 0 });
  }
  return e;
}

/** Verkleinert auf die Dichte des Wirbels; ohne Normalen, der dunkle Grund fängt kein Licht. */
function klein(e: Ebenen): Ebenen {
  const m = (b: Bild) => skaliere(b, B * DICHTE, HOCH * DICHTE);
  return { farbe: m(e.farbe), glut: m(e.glut!), fx: FX * DICHTE, fy: FY * DICHTE };
}

const licht = () => inUnits({ licht: [OEFFNUNG.x, OEFFNUNG.y] }), lauf = (fps: number, male: Bewegung['male']): Bewegung => ({ frames: 12, fps, male: (i, n) => klein(male(i, n)), punkte: licht });
export const steinkreisWirbel: Stueck = stueck('objekte/steinkreis-wirbel', { idle: lauf(8, idle), offen: lauf(11, offen), bruch: lauf(10, bruch) }, DICHTE);
