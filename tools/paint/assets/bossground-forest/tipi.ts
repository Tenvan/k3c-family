// Das große Tipi des Wald-Häuptlings: bemalte Häute über Stangen, Eingang mit warmem Licht, dazu das kleine Zelt seiner Sippe.
import { fbm, glatt, glied, hash2, hex, klemme, kurve, mix, mix3, zufall, type Ebenen, type Gl, type Pt, type RGB } from '../../core';
import { SEIL } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';
import { balken, seilbund } from '../shared/build/timber';
import { hirsch } from '../bossground/skulls';
import { bemalt, haeute, haut, halbe, linie, mitte, ort, umriss, type Kegel, type Lage } from './cone';
import { grasfuss } from './grass';
import { pranke, tierkreis } from './emblems';

export const ROT = hex('#8e2f22'), OCKER = hex('#c98a3a'), SCHWARZ = hex('#241a18'), CREME = hex('#dfcda4'), BLAUGRUEN = hex('#2f6a66');
const STANGE = { g: hex('#6d5138'), d: hex('#38271c'), h: hex('#a07b52') };
const GLUT: RGB = [1, 0.5, 0.17];

/** Stangenenden über der Haut: Winkel und Länge. */
function stangen(b: Bau, k: Kegel, n: number, lang: number, vorn: boolean): void {
  const [ax, ay] = [mitte(k, 1), -k.hoch + 10];
  for (let i = 0; i < n; i++) {
    const s = (i / (n - 1)) * 2 - 1, r = hash2(i, k.seed + (vorn ? 9 : 2)), l = lang * (0.72 + 0.4 * r) * (1 - 0.12 * Math.abs(s)), dx = s * l * 0.62 + (r - 0.5) * 12, seite = -s * 9;
    balken(b, [ax + seite, ay + 14], [ax + dx, ay - l], Math.max(2.1, k.halb * 0.0165), k.seed + i * 3 + (vorn ? 50 : 0), { ton: STANGE, lk: vorn ? 1 : 0.72 });
    if (i % 2 === (vorn ? 0 : 1)) band(b, ax + dx, ay - l, k.halb * 0.1, i + k.seed);
  }
}

/** Stoffband an einer Stangenspitze, vom Wind nach rechts gezogen. */
function band(b: Bau, x: number, y: number, l: number, seed: number): void {
  const f = [ROT, OCKER, CREME, BLAUGRUEN][seed % 4], h = hash2(seed, 4) * 0.4;
  b.form(glied([[x, y + 3, 1.6], [x + l * 0.5, y + 1 + l * h, 2.6], [x + l, y + 6 + l * (h + 0.2), 2.2], [x + l * 1.5, y + 4 + l * (h + 0.5), 0.8]]), { f, rund: 2, ao: 0.2 });
}

/** Linie auf der Haut als Strich mit fester Breite. */
const strichzug = (p: [number, number][], d: number): Gl[] => p.map(([x, y]) => [x, y, d]);

/** Ring um das Zelt zwischen zwei Höhen. */
function ring(k: Kegel, v0: number, v1: number): [number, number][] {
  const w = Math.PI / 2;
  return [...linie(k, [-w, v0], [w, v0], 24), ...linie(k, [w, v1], [-w, v1], 24)];
}

/** Farbbänder: unten Zacken auf Rot, oben der rußige Nachthimmel mit hellen Scheiben. */
function baender(b: Bau, k: Kegel, reich: boolean): void {
  const grund = haeute(k), male = (p: [number, number][], f: RGB, a = 0.86) => b.platte(p, { f: bemalt(grund, f, a, k.seed + 7), hoch: 0, fuge: 0, r: 0.4 });
  male(ring(k, 0.055, 0.17), ROT);
  const n = reich ? 17 : 11;
  for (let i = 0; i < n; i++) {
    const w0 = -Math.PI / 2 + (i / n) * Math.PI, w1 = w0 + Math.PI / n, m = (w0 + w1) / 2;
    male([ort(k, [w0, 0.064]), ort(k, [m, 0.155]), ort(k, [w1, 0.064])], i % 2 ? OCKER : SCHWARZ);
  }
  male(ring(k, 0.18, 0.19), CREME);
  male(ring(k, 0.2, 0.216), SCHWARZ);
  male(ring(k, 0.725, 0.99), SCHWARZ, 0.72);
  male(ring(k, 0.705, 0.717), CREME);
  if (!reich) return;
  male(ring(k, 0.655, 0.69), ROT);
  for (let i = 0; i < 9; i++) {
    const [x, y] = ort(k, [-1.3 + i * 0.325, 0.775 + (i % 2) * 0.055]), r = 5.2 - (i % 2) * 1.3;
    male(kurve([[x - r * 0.8, y], [x, y - r], [x + r * 0.8, y], [x, y + r]]), CREME);
  }
}

/** Stangen drücken sich durch, dazwischen hängt die Haut; ein paar Falten laufen zum Eingang. */
function spannung(b: Bau, k: Kegel, stangenzahl: number): void {
  for (let i = 0; i < stangenzahl; i++) {
    const w = -1.32 + (i / (stangenzahl - 1)) * 2.64, d = k.halb * 0.014;
    b.wulst(glied(strichzug(linie(k, [w, 0.02], [w * 0.9, 0.97]), d)), 0.8, d * 1.3, 0.1);
    b.wulst(glied(strichzug(linie(k, [w + 0.17, 0.03], [w * 0.9 + 0.12, 0.9]), d * 1.9)), -0.45, d * 2.4, -0.16);
  }
  for (let i = 0; i < 7; i++) {
    const v = 0.24 + i * 0.09, w = -1.1 + hash2(i, k.seed) * 1.7;
    b.wulst(glied(strichzug(linie(k, [w, v], [w + 0.5, v - 0.05], 4), 1.8)), -0.5, 2.4, -0.1);
  }
}

export interface Eingang { w: number; halb: number; hoch: number }

/** Schein des Feuers von innen: Er dringt durch die Häute, die Stangen werfen Schatten darauf. */
function durchschein(b: Bau, k: Kegel, e: Eingang, staerke: number): void {
  const grund = haeute(k);
  b.leuchte((x, y) => {
    const [w, v] = haut(k, x, y), c = grund(x, y), stange = 1 - 0.55 * Math.exp(-(((((w + 1.32) / 0.33) % 1) - 0.5) ** 2) / 0.012), n = fbm(x / 24, y / 30, 2, 5);
    const a = staerke * Math.exp(-(((v - 0.2) / 0.27) ** 2)) * Math.exp(-(((w - e.w - 0.12) / 0.85) ** 2)) * stange * (0.55 + 0.9 * n);
    return [GLUT[0] * a * (c[0] + 0.15), GLUT[1] * a * (c[1] + 0.12), GLUT[2] * a * c[2]];
  });
}

/** Offener Eingang: dunkler Rand, dahinter Fellboden, hängende Kräuter und das Licht des inneren Feuers. */
function eingang(b: Bau, k: Kegel, e: Eingang): void {
  const p = (u: number, v: number): [number, number] => ort(k, [e.w + (u * e.halb) / halbe(k, v * e.hoch), v * e.hoch]), [fx, fy] = p(0.1, 0.14), H = k.hoch * e.hoch;
  const oeffnung: Pt[] = [[...p(-1, -0.005), 1], p(-0.86, 0.3), p(-0.55, 0.68), [...p(0, 1), 1], p(0.55, 0.68), p(0.86, 0.3), [...p(1, -0.005), 1]];
  const hitze = (x: number, y: number) => klemme(1 - Math.hypot((x - fx) / (e.halb * 1.35), (y - fy) / (H * 0.78)));
  b.form(kurve(oeffnung), { f: (x, y) => mix3(hex('#1b100c'), hex('#a85a26'), hitze(x, y) ** 1.3 * (0.75 + 0.5 * fbm(x / 9, y / 13, 2, 4))), rund: 9, flach: -0.7, lk: 0.3, ao: 0.6, aoR: 5 });
  b.leuchte((x, y) => { const h = hitze(x, y), a = (0.12 + 0.95 * h ** 1.7) * (0.8 + 0.4 * fbm(x / 8, y / 14, 2, 9)); return [a, a * mix(0.42, 0.68, h), a * mix(0.12, 0.3, h)]; });
  const innen = (pts: Gl[], f: RGB) => { b.form(glied(pts), { f, schnitt: true, rund: 2, ao: 0, lk: 0.4 }).leuchte([0.09, 0.035, 0.012]); };
  const loch = b.letzte, setze = (pts: Gl[], f: RGB) => { b.letzte = loch; innen(pts, f); };
  for (const [u, o] of [[-0.62, -0.1], [-0.2, 0.02], [0.5, 0.12]] as const) setze([[...p(u, 0), 2.2], [...p(o, 1), 1.8]], hex('#2c1a12'));
  setze([[...p(0.3, 0.86), 0.8], [...p(0.3, 0.6), 0.8], [...p(0.32, 0.53), 5], [...p(0.32, 0.45), 1]], hex('#2a1a10'));
  setze([[...p(-0.25, 0.8), 0.7], [...p(-0.25, 0.66), 0.7], [...p(-0.24, 0.6), 3.6], [...p(-0.24, 0.55), 2.6]], hex('#33231a'));
  setze([[...p(-0.95, 0.03), 5], [...p(-0.3, 0.05), 7], [...p(0.4, 0.04), 7], [...p(0.95, 0.03), 5]], hex('#5b3520'));
  b.letzte = loch;
}

/** Zurückgeschlagene Klappen mit hellem Fellfutter und Schnürhölzer darüber. */
function klappen(b: Bau, k: Kegel, e: Eingang): void {
  const grund = haeute(k), p = (u: number, v: number): [number, number] => ort(k, [e.w + (u * e.halb) / halbe(k, v * e.hoch), v * e.hoch]);
  for (const s of [-1, 1]) {
    const aussen = s < 0 ? 1.62 : 1.5;
    b.form(kurve([[...p(0, 1.02), 1], p(s * 0.66, 0.72), p(s * 1.12, 0.34), [...p(s * aussen, 0.005), 1], p(s * 1.25, -0.02), [...p(s * 0.93, 0), 1], p(s * 0.8, 0.3), p(s * 0.5, 0.68)]), { f: (x, y) => mix3(grund(x, y), CREME, 0.42 + 0.3 * fbm(x / 6, y / 11, 2, 8)), rund: 6, ao: 0.6, aoR: 5, win: 1.4 });
    b.wulst(glied([[...p(s * 0.5, 0.72), 1], [...p(s * 1.12, 0.12), 3.5]]), -0.7, 4, -0.16);
    for (let i = 0; i < 9; i++) {
      const [x, y] = p(s * mix(0.42, 0.9, i / 8), mix(0.74, 0.03, i / 8));
      b.strich([[x, y, 1.6], [x - s * 5, y + 5 + hash2(i, 3) * 4, 0.4]], mix3(CREME, OCKER, hash2(i, 6) * 0.6));
    }
    b.strich([[...p(s * 0.9, 0.36), 1.2], [...p(s * 1.3, 0.3), 1.2]], ROT);
  }
  for (let i = 0; i < 6; i++) {
    const [x, y] = ort(k, [e.w, e.hoch * 1.05 + i * 0.045]);
    b.strich([[x - 9, y + 1.5, 1.3], [x + 9, y - 1.5, 1.3]], hex('#d2b98c'), { ao: 0.5, aoR: 1.6 });
  }
}

/** Rauchklappen: zwei Ohren am Rauchloch, von langen Stangen aufgehalten. */
function ohren(b: Bau, k: Kegel): void {
  const grund = haeute(k), g = k.halb / 225, q = (x: number, y: number): [number, number] => [mitte(k, 1) + x * g, -k.hoch + y * g];
  for (const s of [-1, 1]) {
    b.form(kurve([[...q(s * 3, 74), 1], [...q(s * 9, -6), 1], q(s * 26, -16), [...q(s * 62, 4), 1], q(s * 40, 40)]), { f: (x, y) => mix3(grund(x, y), hex('#5a4434'), 0.4), rund: 9, ao: 0.6, aoR: 6, win: 0.8 * s });
    b.wulst(glied([[...q(s * 12, 6), 1], [...q(s * 30, 34), 2.4]]), -0.8, 3, -0.2);
    b.strich([[...q(s * 9, 58), 1.1], [...q(s * 37, 34), 1.1], [...q(s * 55, 6), 1.1]], ROT, { nur: true, a: 0.75 });
    balken(b, q(s * 58, 6), [mitte(k, 0.55) + s * halbe(k, 0.52), -k.hoch * 0.52], Math.max(1.6, k.halb * 0.009), k.seed + s, { ton: STANGE });
  }
}

/** Pflöcke und Steine am Saum. */
function saum(b: Bau, k: Kegel, e: Eingang): void {
  const r = zufall(k.seed + 31);
  for (let i = 0; i < 13; i++) {
    const w = -1.4 + i * 0.235, l: Lage = [w, 0.012], [x, y] = ort(k, l);
    if (Math.abs(w - e.w) * k.halb < e.halb * 1.7) continue;
    if (i % 3) b.strich([[x, y - 5, 1.8], [x + Math.sin(w) * 5, y + 6, 1.4]], STANGE.g, { ao: 0.5, aoR: 2 });
    else b.form(kurve([[x - 8 - r() * 4, y + 6], [x - 5, y - 4], [x + 5, y - 5 - r() * 3], [x + 10, y + 5]]), { f: (X, Y) => mix3(hex('#7d7a70'), hex('#4c5233'), fbm(X / 5, Y / 5, 2, i)), rund: 4, ao: 0.5, aoR: 3 });
  }
}

/** Runder Schild mit Federn, hängt an der Haut. */
export function schild(b: Bau, x: number, y: number, r: number, seed: number): void {
  const kreis = (q: number) => Array.from({ length: 28 }, (_v, i): [number, number] => [x + Math.cos((i / 28) * 6.283) * q * 0.92, y + Math.sin((i / 28) * 6.283) * q]);
  for (let i = 0; i < 5; i++) {
    const u = -0.75 + i * 0.375, fx = x + u * r, fy = y + r * 0.8;
    b.form(glied([[fx, fy, 1.2], [fx + u * 3, fy + r * 0.55, r * 0.13], [fx + u * 6 + 1, fy + r * 1.15, 0.6]]), { f: (_x, Y) => mix3(CREME, SCHWARZ, glatt(fy + r * 0.6, fy + r * 0.85, Y)), rund: 2, ao: 0.4, aoR: 2 });
  }
  b.form(kreis(r), { f: (X, Y) => mix3(hex('#a5794c'), hex('#6a4629'), fbm(X / 6, Y / 6, 2, seed)), rund: r * 0.4, ao: 0.6, aoR: 4 });
  b.form(kreis(r * 0.78), { f: seed % 2 ? ROT : BLAUGRUEN, rund: r * 0.5, ao: 0 });
  b.form(kreis(r * 0.42), { f: CREME, rund: r * 0.4, ao: 0 });
  b.form(kreis(r * 0.2), { f: SCHWARZ, rund: r * 0.3, ao: 0 });
}

const GROSS: Kegel = { halb: 232, hoch: 424, schief: 12, tief: 13, seed: 11 };
const TOR: Eingang = { w: -0.42, halb: 58, hoch: 0.47 };

/** Das Tipi des Häuptlings. */
export function tipi(): Ebenen {
  const b = new Bau(520, 580, 20), k = GROSS;
  stangen(b, k, 9, 138, false);
  b.grund(kurve(umriss(k), true, 3), { f: haeute(k), rund: 16, ao: 0.5, aoR: 8, win: (x) => 1.57 - x / 700 }).zylinder((y) => mitte(k, klemme(-y / k.hoch)), (y) => halbe(k, klemme(-y / k.hoch)), 0.86).neige(0, -0.2);
  const flaeche = b.letzte;
  baender(b, k, true);
  pranke(b, k, [0.42, 0.45], 1.02);
  tierkreis(b, k);
  b.letzte = flaeche;
  spannung(b, k, 9);
  durchschein(b, k, TOR, 0.95);
  b.dunkle(kurve([[-60, -470], [84, -470], [70, -380], [-40, -380]]), 0.35, 14);
  eingang(b, k, TOR);
  klappen(b, k, TOR);
  ohren(b, k);
  stangen(b, k, 5, 118, true);
  seilbund(b, mitte(k, 1), -k.hoch + 2, 12, 5);
  schild(b, ...ort(k, [-1.02, 0.4]), 21, 3);
  const [tx, ty] = ort(k, [TOR.w, TOR.hoch + 0.015]);
  hirsch(b, { x: tx, y: ty - 14, s: 0.86, w: -0.05, seed: 6 }, 0.95);
  saum(b, k, TOR);
  grasfuss(b, -236, -150, 7, 26, 3);
  grasfuss(b, -28, 238, 17, 24, 5);
  const [lx, ly] = ort(k, [TOR.w, 0.1]);
  b.licht(lx + 4, ly, 150, 0.75, 'eingang', GLUT);
  return b.fertig();
}

const KLEIN: Kegel = { halb: 108, hoch: 208, schief: -7, tief: 8, seed: 29 };

/** Das kleine Zelt der Sippe, schlicht bemalt und zugeschnürt; nur unter der Klappe glimmt es. */
export function zelt(): Ebenen {
  const b = new Bau(260, 300, 14), k = KLEIN, e: Eingang = { w: 0.25, halb: 24, hoch: 0.42 };
  stangen(b, k, 7, 74, false);
  b.grund(kurve(umriss(k), true, 3), { f: haeute(k), rund: 10, ao: 0.5, aoR: 6 }).zylinder((y) => mitte(k, klemme(-y / k.hoch)), (y) => halbe(k, klemme(-y / k.hoch)), 0.86).neige(0, -0.2);
  const flaeche = b.letzte;
  baender(b, k, false);
  b.letzte = flaeche;
  spannung(b, k, 7);
  durchschein(b, k, e, 0.75);
  eingang(b, k, e);
  klappen(b, k, e);
  ohren(b, k);
  stangen(b, k, 3, 62, true);
  saum(b, k, e);
  grasfuss(b, -112, 2, 8, 20, 7);
  grasfuss(b, 58, 112, 4, 20, 8);
  b.strich([[...ort(k, [0.7, 0.62]), 1], [...ort(k, [0.75, 0.5]), 1]], SEIL);
  b.licht(...ort(k, [e.w, 0.1]), 70, 0.6, 'eingang', GLUT);
  return b.fertig();
}
