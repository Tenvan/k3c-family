// Hinterhalt: Sichel der Klinge und das Laub, das der Ninja beim Hervorspringen mitreißt. Blick nach rechts, Fußpunkt = Fußpunkt des Ninjas.
import { Bild, glatt, hex, klemme, MASSSTAB, mix3, strich, weich, zufall, zug, type Ebenen, type RGB, type Stueck } from '../../core';

const LAUB = [hex('#4d7a5c'), hex('#2f5648'), hex('#7d9468'), hex('#b07f9c')], BLASS = hex('#bfe4f6'), WEISS = hex('#ffffff'), TIEF = hex('#5f86c8');

/** Weiches Licht: Das Blatt braucht nur gut die halbe Feinheit. */
const FEIN = 0.6;

/** Lichtspur der Klinge bei t = 0..1: Die Spitze läuft den Bogen ab, dahinter verblasst die Spur. */
function klingenbogen(t: number): Ebenen {
  const b = new Bild(132, 96), fx = 54, fy = 90, r = zufall(3), M: [number, number] = [fx + 14 * FEIN, fy - 62 * FEIN], kopf = glatt(0, 0.45, t), aus = 1 - glatt(0.4, 1, t);
  for (let i = 0; i < 5; i++) {
    const R = (66 - i * 3.4) * FEIN, von = -2.5 + i * 0.3 + 1.5 * glatt(0.35, 1, t), bis = -2.3 + (2.47 - i * 0.03) * kopf, a = (0.6 * (1 - i / 5) ** 1.2 + 0.05) * aus;
    if (bis < von + 0.1) continue;
    const p = Array.from({ length: 14 }, (_v, k): [number, number, number] => { const q = k / 13, w = von + (bis - von) * q; return [M[0] + Math.cos(w) * R * 1.02, M[1] + Math.sin(w) * R * 0.62 + 6 * FEIN * q, 0.25 + (i ? 3 : 1.2) * FEIN * q ** 1.3]; });
    zug(b, p, (q) => mix3(TIEF, i < 2 ? WEISS : BLASS, klemme(q * 1.1)) as RGB, a);
  }
  const s = weich(b, FEIN);
  for (let i = 0; i < 9; i++) { const w = -1.6 + r() * 1.7, R = (60 + r() * 12 + 22 * t) * FEIN; if (w < -2.3 + 2.5 * kopf) strich(s, M[0] + Math.cos(w) * R, M[1] + Math.sin(w) * R * 0.62 + 4 * FEIN, w + 1.57, (3 + r() * 4) * FEIN, 0.4, hex('#e8f8ff'), 0.7 * aus, i, { form: 1, var: 0 }); }
  // Als Licht: Das Spiel addiert die Glut, die Farbebene bleibt leer
  return { farbe: new Bild(b.w, b.h), glut: s, fx, fy };
}

/** Laub und Halme dicht am Boden, die Spur zeigt nach hinten (links); sie steigt auf, treibt aus und sinkt. */
function laubspur(t: number): Ebenen {
  const b = new Bild(300, 110), fx = 240, fy = 96, r = zufall(17), auf = 1 - (1 - t) ** 2.2, aus = 1 - glatt(0.6, 1, t);
  for (let i = 0; i < 8; i++) { const y = fy - 6 - i * 6.4 - r() * 3, l = (34 + r() * 74) * (0.5 + 0.5 * auf), x = fx - 20 - r() * 60; zug(b, [[x - l, y + 1, 0.2], [x - l * 0.4, y, 0.7], [x, y - 1, 0.2]], () => hex('#9fb8dc'), 0.3 * (1 - glatt(0.2, 0.7, t))); }
  for (let i = 0; i < 52; i++) {
    const q = r(), x = fx - q * 200 * (0.55 + 0.45 * auf) - 14 * t * r(), hoch = r() ** 1.6 * (14 + 52 * Math.sin(Math.PI * klemme(0.2 + q * 0.8))), y = fy - 2 - hoch * Math.sin(Math.PI * klemme(0.12 + 0.8 * auf));
    strich(b, x, y, (r() - 0.5) * 2.4 + t * 5 * (r() - 0.5), 2.4 + r() * 2.6, 1 + r() * 0.7, LAUB[i % 9 === 0 ? 3 : i % 3], 0.95 * aus, i, { form: 1, var: 0.15 });
  }
  return { farbe: b, fx, fy };
}

export const hinterhalt: Stueck[] = [
  { id: 'effekte/klingenbogen', masstab: MASSSTAB * FEIN, bewegungen: { idle: { frames: 9, fps: 26, male: (i, n) => klingenbogen((i + 0.6) / n) } } },
  { id: 'effekte/laubspur', bewegungen: { idle: { frames: 12, fps: 18, male: (i, n) => laubspur((i + 0.5) / n) } } },
];
