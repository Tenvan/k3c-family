// Treffer: Funkenschlag mit kurzem Kern, Funken in Wurfbahnen und ein paar dunklen Splittern. Fußpunkt ist die Trefferstelle.
import { hex, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import { ballen, bild, leer, tupfer, type P2 } from './common';
import { glutfarbe, GOLD, Licht, WEISS } from './light';

const DICHTE = 1.25, BILDER = 11, FPS = 26, SPLITTER = hex('#4a3a30'), SPLITTER_H = hex('#9a8468');

interface Funke { w: number; v: number; leben: number; dick: number }

/** Funken einer Spielart: die meisten in einer Garbe nach vorn oben, wenige ringsum. */
function garbe(seed: number): Funke[] {
  const z = zufall(seed);
  return Array.from({ length: 19 }, (_v, i) => {
    const vorn = i % 4 !== 0, a = z(), b = z(), c = z(), d = z();
    return { w: vorn ? -0.55 + (a - 0.5) * 1.9 : a * 6.283, v: (vorn ? 560 : 360) * (0.3 + 0.8 * b * b), leben: 0.18 + 0.23 * c, dick: 0.5 + 0.55 * d };
  });
}

/** Ort eines Funkens nach s Sekunden: bremst in der Luft, fällt leicht. */
const bahn = (k: Funke, s: number): P2 => {
  const weg = (k.v * (1 - Math.exp(-9 * s))) / 9;
  return [Math.cos(k.w) * weg, Math.sin(k.w) * weg + 260 * s * s];
};

function funken(l: Licht, alle: Funke[], s: number): void {
  for (const k of alle) {
    const t = s / k.leben;
    if (t >= 1) continue;
    const kopf = bahn(k, s), mitte = bahn(k, Math.max(0, s - 0.026)), ende = bahn(k, Math.max(0, s - 0.062)), hell = (1 - t) ** 0.6;
    l.zug([[...ende, 0.1], [...mitte, k.dick * 0.7], [...kopf, k.dick * (1 - 0.45 * t)]], (u, rand) => [glutfarbe(t * 0.85 + (1 - u) * 0.4), hell * (0.25 + 0.95 * u) * (1 - 0.45 * rand)]);
    l.schein(kopf, 4 * (1 - 0.5 * t), GOLD, 0.1 * hell);
  }
}

/** Kern: unregelmäßiger Stern, nur die ersten drei Bilder. */
function kern(l: Licht, s: number, seed: number): void {
  const k = 1 - s / 0.12, z = zufall(seed + 40);
  if (k <= 0) return;
  l.schein([0, 0], 26, GOLD, 0.3 * k, 2.2).schein([0, 0], 6, WEISS, 0.75 * k * k, 1.6);
  for (let i = 0; i < 7; i++) {
    const w = (i / 7) * 6.283 + z() * 0.7, r = (7 + 20 * z() ** 2) * (0.6 + 0.5 * (1 - k)) + 2;
    l.zug([[0, 0, 0.9 * k], [Math.cos(w) * r, Math.sin(w) * r, 0.1]], (u) => [glutfarbe(u * 0.5), 0.75 * k * (1 - u * 0.7)]);
  }
}

function splitter(e: Ebenen, s: number, seed: number): void {
  const z = zufall(seed + 9), ende = (BILDER - 1) / FPS;
  for (let i = 0; i < 3; i++) ballen(e, DICHTE, { x: (i - 1) * 7 * (0.5 + s * 5), y: -s * 26 - i * 2, r: 9 + s * 30, a: 0.5 * (1 - s / ende) ** 1.2, seed: seed + i, dreh: s * 4 });
  for (let i = 0; i < 9; i++) {
    const w = -1.57 + (z() - 0.5) * 2.6, v = 60 + 95 * z(), g = 0.8 + 1.2 * z(), x = Math.cos(w) * v * s, y = Math.sin(w) * v * s + 330 * s * s;
    tupfer(e, DICHTE, [x, y], w + s * 14 + i, [g * 1.5, g * 0.7], mix3(SPLITTER, SPLITTER_H, z()), Math.min(1, (1 - s / ende) * 1.7), i + seed);
  }
}

function treffer(seed: number) {
  const alle = garbe(seed);
  return (i: number): Ebenen => {
    const e = leer([-72, 72], -66, DICHTE, 42), s = (i + 0.35) / FPS, l = new Licht(e, DICHTE);
    splitter(e, s, seed);
    kern(l, s, seed);
    funken(l, alle, s);
    return e;
  };
}

export const funkenschlag: Stueck = bild('funken', { 'schlag-1': { frames: BILDER, fps: FPS, male: treffer(5) }, 'schlag-2': { frames: BILDER, fps: FPS, male: treffer(18) } }, DICHTE);
