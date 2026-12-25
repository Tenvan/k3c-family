// Weiche Zeichen am Boden: Spielerpunkt in vier Farben und Gruppenmarke. Liegende Ellipsen aus trockenen Pinselzügen, dazu ein leiser Schein im
// Glutbild, damit sie auch nachts zu finden sind. Ohne Normalen: Das Spiel zeichnet sie in eigener Farbe. Fußpunkt = Mitte der Ellipse.
import { Bild, glatt, glutbild, hash2, hex, klemme, MASSSTAB, mix3, strich, type Ebenen, type RGB, type Stueck } from '../../core';

/** Doppelte Dichte: Die Marken sind klein und werden in der geteilten Ansicht vergrößert. */
const F = 2, B = 96, H = 30, TAU = Math.PI * 2;

interface Farben { grund: RGB; hell: RGB; tief: RGB }
/** Blau und Weinrot sind die Farben der Könige; Bernstein und Veilchen gehören den Begleitern. Reihenfolge wie `PLAYER_COLORS`. */
const SPIELER: Farben[] = [
  { grund: hex('#3f74d8'), hell: hex('#b4d0ff'), tief: hex('#17336e') },
  { grund: hex('#b8304a'), hell: hex('#ffb3b8'), tief: hex('#560f22') },
  { grund: hex('#d98324'), hell: hex('#ffdf9c'), tief: hex('#6e3a0c') },
  { grund: hex('#7c4fc8'), hell: hex('#d9c2ff'), tief: hex('#33195f') },
];

const punkt = (w: number, r: number): [number, number] => [B / 2 + Math.cos(w) * r * (B / 2 - 7), H / 2 + Math.sin(w) * r * (H / 2 - 5)];
const laengs = (w: number) => Math.atan2(Math.cos(w) * (H / 2 - 5), -Math.sin(w) * (B / 2 - 7));

/** Weicher Fleck in der Ellipse, am Rand am stärksten. */
function fleck(m: Bild, f: RGB, a: number, k = 1): void {
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const u = (x / F - B / 2) / (B / 2 - 5), v = (y / F - H / 2) / (H / 2 - 3.4), d = Math.hypot(u, v), q = a * glatt(1.06, 0.72, d) * (0.35 + 0.65 * glatt(0.1, 0.9, d) * k);
    if (q > 0.003) m.punkt(x, y, f, q);
  }
}

/** Ring aus Pinselzügen, vorn (unten) breiter als hinten; `luecken` lässt Stücke aus. */
function ring(m: Bild, c: Farben, n: number, seed: number, plus = false, luecken = 0): void {
  for (let i = 0; i < n; i++) {
    const w = ((i + hash2(i, seed) * 0.8) / n) * TAU, vorn = 0.5 + 0.5 * Math.sin(w);
    if (luecken && ((w / TAU) * luecken) % 1 > 0.62) continue;
    const [x, y] = punkt(w, 0.93 + (hash2(i, seed + 1) - 0.5) * 0.12), f = plus ? c.grund : mix3(c.grund, hash2(i, seed + 2) > 0.62 ? c.hell : c.tief, hash2(i, seed + 3) * 0.55);
    strich(m, x * F, y * F, laengs(w), (4 + 5 * Math.abs(Math.sin(w)) + 2 * hash2(i, seed + 4)) * F * 0.9, (0.9 + 1.2 * vorn) * F * (0.7 + 0.5 * hash2(i, seed + 5)), f, plus ? 0.16 : 0.8, i, { trocken: 0.8, kr: Math.sin(w) * -0.25, plus });
  }
}

/** Rautenspitze vorn, damit die Marke eine Richtung zum Betrachter hat. */
function spitze(m: Bild, c: Farben, plus: boolean): void {
  const x = (B / 2) * F, y = (H / 2 + H / 2 - 5.4) * F;
  strich(m, x, y, 0, 7 * F, 2.9 * F, plus ? c.grund : c.tief, plus ? 0.2 : 0.8, 3, { form: 1, plus, var: 0 });
  strich(m, x, y - 0.3 * F, 0, 5.4 * F, 1.9 * F, c.hell, plus ? 0.4 : 0.95, 4, { form: 1, plus, var: 0 });
}

function marke(c: Farben): Ebenen {
  const m = new Bild(B * F, H * F), e: Ebenen = { farbe: m, fx: (B / 2) * F, fy: (H / 2) * F };
  fleck(m, c.tief, 0.34);
  ring(m, c, 58, 5);
  spitze(m, c, false);
  const g = glutbild(e);
  ring(g, c, 46, 5, true);
  spitze(g, c, true);
  return e;
}

const LAUB: Farben = { grund: hex('#c9a24a'), hell: hex('#fff0bd'), tief: hex('#59471f') };
/** Gruppenmarke: zwei goldene Zweige, die sich vorn treffen. */
function gruppe(): Ebenen {
  const m = new Bild(B * F, H * F), e: Ebenen = { farbe: m, fx: (B / 2) * F, fy: (H / 2) * F }, g = glutbild(e);
  fleck(m, LAUB.tief, 0.24);
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) {
    const t = i / 14, w = Math.PI / 2 - s * (0.16 + t * 2.5), [x, y] = punkt(w, 0.9), zug = laengs(w) + (s > 0 ? Math.PI : 0), k = 1 - 0.35 * t;
    for (const q of [-1, 1]) {
      const win = zug + q * 0.55, l = (5.2 + hash2(i, 7)) * k, X = (x + Math.cos(win) * l * 0.55) * F, Y = (y + Math.sin(win) * l * 0.32) * F, f = mix3(mix3(LAUB.grund, LAUB.tief, hash2(i, q + 9) * 0.5), LAUB.hell, klemme(hash2(i, q + 12) * 1.4 - 0.6));
      strich(m, X, Y, Math.atan2(Math.sin(win) * 0.6, Math.cos(win)), l * F * 0.62, 1.7 * F * k, f, 0.95, i, { form: 1, var: 0.2 });
      strich(g, X, Y, Math.atan2(Math.sin(win) * 0.6, Math.cos(win)), l * F * 0.62, 1.7 * F * k, LAUB.grund, 0.2, i, { form: 1, var: 0, plus: true });
    }
  }
  const [x, y] = punkt(Math.PI / 2, 0.94);
  for (const [r, f, a] of [[2.9, LAUB.tief, 0.9], [2.2, LAUB.hell, 0.95]] as const) strich(m, x * F, y * F, 0, r * 1.25 * F, r * F, f, a, 2, { form: 1, var: 0 });
  return e;
}

const still = (male: () => Ebenen) => ({ idle: { frames: 1, fps: 1, male } });
export const marken: Stueck[] = [
  ...SPIELER.map((c, i): Stueck => ({ id: `objekte/marke-spieler-${i + 1}`, masstab: MASSSTAB * F, bewegungen: still(() => marke(c)) })),
  { id: 'objekte/marke-gruppe', masstab: MASSSTAB * F, bewegungen: still(gruppe) },
];
