// Das Volk der Ratten-Königin: Beim Ruf graben sich vier Ratten aus dem Boden, wittern und tauchen wieder ab; die echten schickt das Spiel.
// Es sind die Tiere des Rattenschwarms: Jedes wird auf ein eigenes Blatt gemalt und dann gedreht oder gespiegelt aufgesetzt.
import { fbm, glatt, hex, klemme, kurve, mix, mix3, zufall, type Pt } from '../../core';
import { Fellblatt } from '../foes/fur';
import type { Glut } from '../foes/glow';
import { kreuz, type P2 } from '../foes/rig';
import { AUGE, male } from './ratBody';
import { lauf, steht } from './ratMoves';
import { gerippe, pfote, type Gerippe, type Pose } from './ratPose';
import type { Koerper } from './ratQueenPose';

/** Einheiten der Königin je Einheit der Ratte, dazu etwas Übergröße, damit man das Fell sieht. */
const JE = 0.63;
/** Loch am Boden, Größe, Blick (1 rechts, -1 links), Verzug in Bildern, vor der Königin. */
interface Ratte { x: number; g: number; s: number; spaet: number; vorn: boolean }
export const RATTEN: Ratte[] = [{ x: -640, g: 1.4, s: -1, spaet: 0.5, vorn: true }, { x: 310, g: 1.2, s: 1, spaet: 0, vorn: false }, { x: 560, g: 1.45, s: 1, spaet: 0.9, vorn: true }, { x: -330, g: 1.15, s: -1, spaet: 1.4, vorn: true }];
/** Bild, auf dem die erste Ratte den Boden aufbricht. */
export const BRICHT = 4;
const FELD = [-740, -500, 420, 40];
const ERDE = hex('#2c2320');
const ERDE_H = hex('#6e5b49');

/** Lage eines Tiers: Haltung, Fußpunkt, Drehung in Grad, wie weit es aus dem Loch ist 0..1. */
interface Tier { pose: Pose; ort: P2; w: number; auf: number }

/** Erst klettern (Schnauze voran), dann wittern, zuletzt ein Satz nach vorn und kopfüber in den Boden. */
function tier(o: Ratte, i: number): Tier {
  const c = klemme((i - BRICHT - o.spaet) / 2.4), auf = 1 - (1 - c) ** 2, q = klemme((i - 9.7 - o.spaet * 0.7) / 2.5), g = o.g * JE;
  if (q > 0) return { pose: { ...lauf(0.32 + 0.5 * q, 700), y: -30 }, ort: [o.x + o.s * (70 + 230 * q) * g, (-330 * Math.sin(Math.PI * q) + 860 * q ** 2.4) * g], w: mix(-24, 84, glatt(0, 0.85, q)), auf: 1 - q };
  const u = klemme(c - 0.3) * 0.28 + 0.045 * Math.max(0, i - BRICHT - o.spaet - 1.8), pose = steht(0.12 + u);
  // Beim Klettern greifen die Vorderpfoten über den Rand
  return { pose: c < 0.9 ? { ...pose, kopf: -0.1, kiefer: 0.35, ...pfote('vn', 210, -120 * (1 - c), 0.2), ...pfote('vf', 250, -90 * (1 - c), 0.2) } : pose, ort: [o.x + o.s * 70 * g * auf, 400 * g * (1 - auf)], w: -72 * (1 - auf), auf };
}

/** Punkt der Ratte in der Welt. */
const welt = (o: Ratte, t: Tier) => (u: number, v: number): P2 => kreuz(t.ort, t.w * o.s)(u * o.s * o.g * JE, v * o.g * JE);

const blaetter = new Map<string, { b: Fellblatt; g: Gerippe }>();
function gemalt(o: Ratte, t: Tier, S: number): { b: Fellblatt; g: Gerippe } {
  const s = S * o.g * JE, name = `${s.toFixed(4)}|${Object.values(t.pose).map((v) => v.toFixed(2)).join()}`;
  let q = blaetter.get(name);
  if (!q) {
    const g = gerippe(t.pose), b = new Fellblatt(FELD[2] - FELD[0], FELD[3] - FELD[1], s, FELD[0], FELD[1]);
    male(b, g);
    blaetter.set(name, (q = { b, g }));
  }
  return q;
}

/** Setzt das Blatt eines Tiers gedreht und gespiegelt auf; was unter dem Boden liegt, bleibt weg. */
function setze(b: Fellblatt, o: Ratte, t: Tier): void {
  const { b: k } = gemalt(o, t, b.S), rad = (t.w * o.s * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad), X = (t.ort[0] - b.ox) * b.S, Y = (t.ort[1] - b.oy) * b.S, boden = Math.min(b.h, (-5 - b.oy) * b.S), R = Math.hypot(k.w, k.h);
  for (let y = Math.max(0, Math.floor(Y - R)); y < Math.min(boden, Y + R); y++) for (let x = Math.max(0, Math.floor(X - R)); x < Math.min(b.w, X + R); x++) {
    const dx = x + 0.5 - X, dy = y + 0.5 - Y, u = Math.floor((dx * c + dy * s) * o.s - k.ox * k.S), v = Math.floor(-dx * s + dy * c - k.oy * k.S);
    if (u < 0 || v < 0 || u >= k.w || v >= k.h) continue;
    const j = v * k.w + u, i = y * b.w + x, a = k.a[j], r = 1 - a;
    if (a <= 0) continue;
    for (let n = 0; n < 3; n++) b.alb[i * 3 + n] = k.alb[j * 3 + n] * a + b.alb[i * 3 + n] * r;
    b.nx[i] = (k.nx[j] * o.s * c - k.ny[j] * s) * a + b.nx[i] * r;
    b.ny[i] = (k.nx[j] * o.s * s + k.ny[j] * c) * a + b.ny[i] * r;
    b.lk[i] = k.lk[j] * a + b.lk[i] * r;
    b.gl[i] = k.gl[j] * a + b.gl[i] * r;
    b.fein[i] = Math.max(0.45, k.fein[j]) * a + b.fein[i] * r;
    b.a[i] = a + b.a[i] * r;
    if (a > 0.5) b.dir[i] = (o.s > 0 ? k.dir[j] : Math.PI - k.dir[j]) + rad;
  }
}

/** Aufgeworfene Erde am Loch; sie verdeckt, wo das Tier im Boden steckt. */
function haufen(b: Fellblatt, o: Ratte, n: number, k: number): void {
  if (k < 0.05) return;
  const r = zufall(300 + n), B = 150 * o.g, H = 52 * o.g * k, rand: Pt[] = [[o.x - B, -2]];
  for (let i = 1; i < 8; i++) rand.push([o.x - B + (2 * B * i) / 8, -2 - H * Math.sin((Math.PI * i) / 8) * (0.65 + 0.6 * r())]);
  b.form(kurve([...rand, [o.x + B, -2]]), { f: (x, y) => mix3(ERDE, ERDE_H, klemme(fbm(x / 26 + 50, y / 18 + 50, 3, 12) * 1.8 - 0.5)), rund: 18, ao: 0.5, aoR: 16 });
  for (let i = 0; i < 14; i++) {
    const x = o.x + (r() * 2 - 1) * B * 0.9, y = -4 - H * r() * 0.8, d = 6 + 8 * r();
    b.haar([[x - d, y, d], [x + d, y, d * 0.8]], mix3(ERDE, ERDE_H, r()), undefined, { nk: 0.9 });
  }
}

export function volk(b: Fellblatt, k: Koerper, vorn: boolean): void {
  const i = k.h.volk;
  for (const [n, o] of RATTEN.entries()) if (o.vorn === vorn && i > BRICHT + o.spaet) {
    const t = tier(o, i);
    if (i < 12.7 + o.spaet * 0.7) setze(b, o, t);
    haufen(b, o, n, klemme((i - BRICHT - o.spaet) / 0.8) * glatt(13.8, 12.4, i));
  }
}

/** Glühende Augen der Ratten. */
export function volksaugen(l: Glut, k: Koerper): void {
  const i = k.h.volk;
  for (const o of RATTEN) if (i > BRICHT + o.spaet) {
    const t = tier(o, i), kopf = gerippe(t.pose), p = welt(o, t)(...kopf.kopf(...AUGE));
    if (p[1] < -24 && i < 12.7 + o.spaet * 0.7) l.auge({ ort: p, win: ((t.w * Math.PI) / 180 + kopf.kopfW + 0.3) * o.s, l: 13 * o.g, b: 8, k: 0.75 });
  }
}
