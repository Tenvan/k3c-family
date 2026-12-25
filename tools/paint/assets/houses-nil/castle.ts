// Burg der Welt Nil: Pylontor mit Fahnenmasten, geböschte Mauer mit runden Zinnen, dahinter der Stufenbau mit Säulenhalle und ein Obelisk.
// Maße, Fußpunkt und Merkpunkte wie `stronghold/castle.ts`, damit sie den Platz der Waldburg einnimmt.
import { glied, kurve, MASSSTAB, type Ebenen, type Stueck } from '../../core';
import { banner } from '../shared/build/cloth';
import { druse, kristall } from '../shared/build/crystals';
import { FENSTERLICHT, KRISTALLLICHT, stimme, type Stoff } from '../shared/build/materials';
import { fenster, tuer } from '../shared/build/openings';
import { Bau } from '../shared/build/sheet';
import { farbband, koenigsbild, saeule, schrift } from './columns';
import { boeschung, durchgang, fahnenmast, fluegelsonne, hohlkehle, rundzinnen, sandfuss } from './parts';
import { lehmhof } from './courtyard';
import { STUFEN_NIL } from './stuffs';

type Steinnr = 2 | 3 | 4 | 5;
/** Höhe und Breite wie die Waldburg; Oberkanten von Mauer, Pylon, Ecktürmen und den drei Stufen des Palasts; Spitze des Obelisken. */
interface Plan { hoch: number; breit: number; mauer: number; pylon: number; ecke: number; stufen: [number, number, number]; spitze: number }
const PLAN: Record<Steinnr, Plan> = {
  2: { hoch: 500, breit: 640, mauer: -150, pylon: -232, ecke: -206, stufen: [-262, -326, -378], spitze: -470 },
  3: { hoch: 540, breit: 650, mauer: -160, pylon: -250, ecke: -224, stufen: [-282, -350, -406], spitze: -510 },
  4: { hoch: 572, breit: 664, mauer: -166, pylon: -262, ecke: -240, stufen: [-296, -370, -430], spitze: -540 },
  5: { hoch: 602, breit: 680, mauer: -172, pylon: -274, ecke: -254, stufen: [-308, -386, -450], spitze: -560 },
};

/** Schmale, hohe Fensterschlitze in einer Reihe, warm erleuchtet. */
function schlitze(b: Bau, s: Stoff, x0: number, x1: number, y: number, n: number, h = 17, w = 3.4): void {
  for (let i = 0; i < n; i++) fenster(b, { x: x0 + ((x1 - x0) * (i + 0.5)) / n, y, w, h, art: 'eckig', stoff: s, licht: 0.95, kreuz: false, bank: false });
}

/** Obelisk hinter dem Palast; seine Spitze trägt den Kristall der fünften Stufe. */
function obelisk(b: Bau, s: Stoff, p: Plan): void {
  const x = 52, y = p.spitze + 22, w = 11;
  b.grund([[x - w * 1.5, -240], [x - w, y], [x + w, y], [x + w * 1.5, -240]], { f: stimme(s.mauer, 0.05), rund: 3, ao: 0.5, aoR: 5 }).neige(-0.1, 0);
  b.form([[x + w * 1.5, -240], [x + w, y], [x + w + 5, y - 1], [x + w * 1.5 + 6, -240]], { f: stimme(s.mauer, -0.75), rund: 1.5, ao: 0.2, aoR: 2 }).neige(0.7, 0);
  schrift(b, x, y + 14, Math.floor((-p.stufen[2] + y) / -14) + 4, 5, s.nr, s.nr < 3 ? stimme(s.mauer, -0.9) : undefined);
  const z = s.nr > 2 ? s.zier : s.mauer;
  b.form([[x + w, y], [x, y - 22], [x + w + 5, y - 1]], { f: stimme(z, -0.5), rund: 1, glanz: s.zierGlanz }).neige(0.6, -0.2);
  b.form([[x - w - 1, y], [x, y - 22], [x + w, y]], { f: stimme(z, 0.45), rund: 1.6, glanz: s.zierGlanz, ao: 0.3, aoR: 2 }).neige(-0.2, -0.4);
  if (s.nr === 5) {
    kristall(b, { x, y: y - 14, h: 30, b: 6, seed: 5, k: 1.2 });
    b.licht(x, -571, 90, 0.8, 'kristall', [0.4, 0.85, 1]);
  }
}

/** Stufenbau: drei geböschte Geschosse, oben eine offene Halle mit Säulen und Zeltdach. */
function palast(b: Bau, s: Stoff, p: Plan): void {
  const halb = [168, 122, 80], [a, c, d] = p.stufen;
  boeschung(b, { x0: -halb[0], x1: halb[0], oben: a, unten: -60, stoff: s, seed: 21, anlauf: 26, dunkel: 0.12 });
  hohlkehle(b, { x0: -halb[0], x1: halb[0], y: a, h: 11, stoff: s, dunkel: 0.08 });
  schlitze(b, s, -156, 156, a + 40, 13, 15);
  boeschung(b, { x0: -halb[1], x1: halb[1], oben: c, unten: a - 13, stoff: s, seed: 22, anlauf: 9, dunkel: 0.06 });
  if (s.nr > 2) farbband(b, -halb[1] + 3, halb[1] - 3, c + 13, 6, s, 3, 0.05);
  hohlkehle(b, { x0: -halb[1], x1: halb[1], y: c, h: 10, stoff: s, dunkel: 0.04 });
  schlitze(b, s, -112, 112, a - 24, 9, 20, 4);
  const y = c - 13;
  b.form([[-halb[2] + 4, y], [-halb[2] + 4, d + 8], [halb[2] - 4, d + 8], [halb[2] - 4, y]], { f: stimme(s.mauer, -0.9), rund: 4, lk: 0.5, ao: 0.4, aoR: 5 });
  b.leuchte((X, Y) => { const v = Math.max(0, 1 - Math.hypot(X / 84, (Y - y + 12) / 44)) * 0.75; return [FENSTERLICHT[0] * v, FENSTERLICHT[1] * v * 0.8, FENSTERLICHT[2] * v * 0.7]; });
  for (let i = 0; i < 7; i++) saeule(b, { x: -halb[2] + 9 + (i * (halb[2] * 2 - 18)) / 6, y0: y, y1: d + 9, d: 5, stoff: s, seed: 30 + i });
  boeschung(b, { x0: -halb[2], x1: halb[2], oben: d, unten: d + 9, stoff: s, seed: 24, stab: false });
  hohlkehle(b, { x0: -halb[2], x1: halb[2], y: d, h: 10, stoff: s });
  rundzinnen(b, { x0: -halb[2] - 3, x1: halb[2] + 3, y: d - 12, n: 9, h: 10, stoff: s, seed: 41, leuchtet: false });
  for (const q of [-1, 1]) rundzinnen(b, { x0: q > 0 ? halb[1] + 4 : -halb[0] - 4, x1: q > 0 ? halb[0] + 4 : -halb[1] - 4, y: a - 13, n: 3, h: 11, stoff: s, seed: 43 + q, dunkel: 0.06, leuchtet: false });
}

/** Mauer zwischen Pylon und Eckturm: Nischen wie an alten Palästen, Wehrgang, runde Zinnen. */
function mauerzug(b: Bau, s: Stoff, p: Plan, q: 1 | -1): void {
  const x0 = q > 0 ? 120 : -284, x1 = q > 0 ? 284 : -120, y = p.mauer;
  boeschung(b, { x0, x1, oben: y, stoff: s, seed: 50 + q, stab: false });
  for (let i = 0; i < 4; i++) {
    const x = x0 + 26 + i * 37;
    boeschung(b, { x0: x - 11, x1: x + 11, oben: y + 26, stoff: s, seed: 54 + i + q * 7, anlauf: 3, stab: false, dunkel: -0.05 });
    b.dunkle([[x + 12, y + 24], [x + 18, y + 24], [x + 18, 2], [x + 12, 2]], 0.4, 3);
    fenster(b, { x: x + 18.5, y: y + 64, w: 2.6, h: 14, art: 'eckig', stoff: s, licht: 0.9, kreuz: false, bank: false });
  }
  if (s.nr > 2) farbband(b, x0 + 2, x1 - 2, y + 18, 7, s, 7 + q);
  b.form(glied([[x0, y + 6, 2.2], [x1, y + 6, 2.2]]), { f: stimme(s.nr > 3 ? s.zier : s.mauer, 0.35), rund: 2, ao: 0.6, aoR: 4, win: 0, glanz: s.nr > 3 ? s.zierGlanz : 0 });
  rundzinnen(b, { x0, x1, y: y + 1, n: 9, h: 15, stoff: s, seed: 60 + q });
}

/** Eckturm: rechteckig, stark geböscht, mit vorkragendem Gesims und Wimpel. */
function eckturm(b: Bau, s: Stoff, p: Plan, q: 1 | -1): void {
  const x = q * 288, y = p.ecke, halb = 29;
  boeschung(b, { x0: x - halb, x1: x + halb, oben: y, stoff: s, seed: 70 + q, anlauf: 10 });
  hohlkehle(b, { x0: x - halb, x1: x + halb, y, h: 11, stoff: s });
  rundzinnen(b, { x0: x - halb - 5, x1: x + halb + 5, y: y - 13, n: 4, h: 14, stoff: s, seed: 74 + q });
  schlitze(b, s, x - 22, x + 22, y + 48, 2, 19, 4);
  fenster(b, { x, y: y + 112, w: 3, h: 17, art: 'eckig', stoff: s, licht: 0.9, kreuz: false, bank: false });
}

/** Zwei mächtige Tortürme mit Königsbildern, dazwischen das Tor unter der Flügelsonne. */
function pylontor(b: Bau, s: Stoff, p: Plan): void {
  const y = p.pylon, bunt = s.nr > 2;
  durchgang(b, 0, 48, 156, 0.9);
  for (const q of [-1, 1] as const) {
    const innen = 52, aussen = 116, x0 = q > 0 ? innen : -aussen, x1 = q > 0 ? aussen : -innen;
    boeschung(b, { x0: x0 + (q > 0 ? 0 : 0), x1, oben: y, stoff: s, seed: 80 + q, anlauf: 14 });
    if (bunt) farbband(b, x0 + 3, x1 - 3, y + 14, 7, s, 11 + q);
    koenigsbild(b, q * 86, -64, 96, q > 0 ? -1 : 1, bunt, s.mauer.g);
    schrift(b, q * 108, -156, 5, 4.4, 2 + q, bunt ? undefined : stimme(s.mauer, -0.85));
    schlitze(b, s, x0 + 8, x1 - 8, y + 46, 3, 15, 3.2);
    hohlkehle(b, { x0, x1, y, h: 14, stoff: s });
  }
  for (const q of [-1, 1]) tuer(b, { x: q * 34, y: 3, w: 9, h: 140, art: 'eckig', stoff: { ...s, zier: STUFEN_NIL[3].zier, zierGlanz: 0.5 }, seed: 90 + q, rahmen: s.mauer });
  boeschung(b, { x0: -54, x1: 54, oben: -186, unten: -146, stoff: s, seed: 85, stab: false });
  fluegelsonne(b, 0, -165, 44, s);
  hohlkehle(b, { x0: -53, x1: 53, y: -186, h: 13, stoff: s });
  for (const x of [-236, -200, 200, 236]) fahnenmast(b, x, 4, -y + (Math.abs(x) < 210 ? 92 : 52), Math.abs(x) + (x > 0 ? 1 : 0), s);
  b.licht(0, -70, 130, 0.5);
}

/** Zier der höheren Stufen vor der Mauer: Banner, Feuerschalen, Kristalldrusen. */
function schmuck(b: Bau, s: Stoff, p: Plan): void {
  for (const q of [-1, 1]) {
    banner(b, { x: q * 288, y: p.ecke + 58, w: 11, h: 44, seed: 5 + q });
    b.form(kurve([[q * 150 - 9, -34, 1], [q * 150 + 9, -34, 1], [q * 150 + 5, -27], [q * 150, -25], [q * 150 - 5, -27]], true, 4), { f: stimme(s.zier, 0), rund: 2, glanz: s.zierGlanz, ao: 0.5, aoR: 3 });
    b.form(glied([[q * 150, -26, 1.8], [q * 150, 4, 3]]), { f: stimme(s.mauer, 0.2), rund: 1.6, ao: 0.6, aoR: 3 });
    b.form(kurve([[q * 150 - 6, -34, 1], [q * 150 - 4, -43], [q * 150 + 1, -53, 1], [q * 150 + 4, -43], [q * 150 + 6, -34, 1]], true, 5), { f: [0.7, 0.3, 0.08], rund: 2, ao: 0 }).leuchte([1, 0.6, 0.2], 1);
    b.licht(q * 150, -44, 74, 0.8);
  }
  if (s.nr !== 5) return;
  for (const [x, h, n] of [[-206, 34, 5], [214, 30, 5], [-330, 24, 4], [328, 26, 4]] as const) druse(b, x, 5, h * 0.42, h, n, Math.abs(x), 0.9);
  b.licht(-206, -14, 50, 0.4, undefined, KRISTALLLICHT).licht(214, -14, 50, 0.4, undefined, KRISTALLLICHT);
}

function burg(nr: Steinnr): Ebenen {
  const p = PLAN[nr], s = STUFEN_NIL[nr], b = new Bau(p.breit + 16, p.hoch + 6, 10);
  obelisk(b, s, p);
  palast(b, s, p);
  for (const q of [-1, 1] as const) mauerzug(b, s, p, q);
  for (const q of [-1, 1] as const) eckturm(b, s, p, q);
  pylontor(b, s, p);
  schmuck(b, s, p);
  sandfuss(b, -326, -56, 3);
  sandfuss(b, 56, 326, 4);
  return b.fertig();
}

const einmal = (male: () => Ebenen, punkte?: Record<string, [number, number]>) => ({ frames: 1, fps: 1, ...(punkte ? { punkte: () => punkte } : {}), male });
const TOR: [number, number] = [0, -45 / MASSSTAB];

export const burgen: Stueck = {
  id: 'gebaeude-nil/burg',
  bewegungen: {
    stand: einmal(lehmhof), 'stand.s2': einmal(() => burg(2), { tor: TOR }), 'stand.s3': einmal(() => burg(3), { tor: TOR }), 'stand.s4': einmal(() => burg(4), { tor: TOR }),
    'stand.s5': einmal(() => burg(5), { tor: TOR, kristall: [52 / MASSSTAB, -571 / MASSSTAB] }),
  },
};
