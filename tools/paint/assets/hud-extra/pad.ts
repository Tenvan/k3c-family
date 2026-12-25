// Tasten am Controller, passend zu `anzeige/taste` (hud/bar.ts): derselbe Goldkranz mit zwölf Nieten, dasselbe Maß. Farben und Zeichen folgen dem
// Xbox-Pad: X blau, Y gelb, B rot; Menü, rechter Stick und Kreuz auf dunklem Email.
import { Blatt, glied, hex, klemme, mix3, type Ebenen, type Gl, type RGB, type Stueck } from '../../core';
import { fertig, GOLD_H, goldlauf, oval, still, stueck, type P2 } from '../hud/common';

/** Dichte der Plaketten, wie `anzeige/taste`. */
export const DICHTE = 3;
const WEISS: RGB = [1, 0.985, 0.93], DUNKEL = [hex('#5c6474'), hex('#2c323e'), hex('#10131a')] as const;

/** Runde Plakette: Goldkranz und Email von hell nach tief, wie `plakette` in hud/bar.ts. */
function plakette(hell: RGB, mitte: RGB, tief: RGB): Blatt {
  const b = new Blatt(64, 64, 9, -32, -32);
  b.form(oval(0, 1.2, 23, 23), { f: hex('#5a3010'), rund: 2 });
  b.form(oval(0, 0, 22.6, 22.6), { f: goldlauf(-23, 24), rund: 3.4, ao: 0, glanz: 1 });
  for (let i = 0; i < 12; i++) { const w = (i / 12) * Math.PI * 2 + 0.26; b.form(oval(Math.cos(w) * 20.2, Math.sin(w) * 20.2, 1.2, 1.2, 0, 14), { f: GOLD_H, rund: 1, ao: 0.6, aoR: 0.9, glanz: 1 }); }
  b.form(oval(0, 0, 17.4, 17.4), { f: hex('#4a2a10'), rund: 1.6, flach: -1, ao: 0.4, aoR: 1.4 });
  b.form(oval(0, 0, 16.2, 16.2), { f: (_x, y) => { const t = klemme((y + 16) / 32); return t < 0.4 ? mix3(hell, mitte, t / 0.4) : mix3(mitte, tief, (t - 0.4) / 0.7); }, rund: 9, ao: 0.4, aoR: 1.6, glanz: 0.8 });
  return b;
}

const ende = (b: Blatt): Ebenen => fertig(b, DICHTE, [0, 0], 3.4);

/** Erhabener Buchstabe aus Balken: Erst alle Schatten, dann die Balken selbst, damit sich keine Naht zeigt. */
function buchstabe(farben: readonly [string, string, string], balken: Gl[][]): Ebenen {
  const b = plakette(hex(farben[0]), hex(farben[1]), hex(farben[2]));
  for (const [i, z] of balken.entries()) b.form(glied(z), { f: WEISS, rund: 1.8, ao: i ? 0 : 0.7, aoR: 1.8 });
  return ende(b);
}

const tasteX = () => buchstabe(['#7fc0ff', '#2468c8', '#0e2f6e'], [[[-6.6, -8.8, 2], [6.6, 8.8, 2]], [[6.6, -8.8, 2], [-6.6, 8.8, 2]]]);
const tasteY = () => buchstabe(['#ffe27a', '#d99a14', '#7a4a08'], [[[-6.8, -9, 2], [0, 0.6, 2]], [[6.8, -9, 2], [0, 0.6, 2]], [[0, 0, 2], [0, 9.2, 2]]]);
const tasteB = () => buchstabe(['#ff9a86', '#c8302e', '#64101c'], [[[-4.8, -8.8, 1.9], [-4.8, 8.8, 1.9]], [[-4.8, -8.8, 1.7], [1, -8.8, 1.8], [4.6, -6.6, 1.9], [4.6, -2.8, 1.9], [1, -0.4, 1.8], [-4.8, -0.4, 1.6]], [[0, -0.4, 1.7], [2.4, -0.2, 1.8], [5.8, 2.4, 2], [5.6, 6.6, 2], [1.6, 8.8, 1.8], [-4.8, 8.8, 1.7]]]);

/** Menü-Taste: drei Balken. */
function menue(): Ebenen {
  const b = plakette(...DUNKEL);
  for (const y of [-6.4, 0, 6.4]) b.form(glied([[-7.6, y, 1.75], [7.6, y, 1.75]]), { f: WEISS, rund: 1.7, ao: 0.7, aoR: 1.6 });
  return ende(b);
}

/** Rechter Stick: gerändelte Kappe von oben, darauf das R; vier Pfeile zeigen, dass man ihn neigt. */
function stick(): Ebenen {
  const b = plakette(...DUNKEL);
  for (let i = 0; i < 4; i++) {
    const w = (i * Math.PI) / 2, c = Math.cos(w), s = Math.sin(w), p = (u: number, v: number): P2 => [c * u - s * v, s * u + c * v];
    b.form([p(12.4, -2.6), p(15.2, 0), p(12.4, 2.6)], { f: WEISS, rund: 0.8, ao: 0.4, aoR: 1 });
  }
  b.form(oval(0, 1, 11, 11), { f: hex('#0b0d12'), rund: 2, ao: 0.6, aoR: 2 });
  b.form(oval(0, 0, 10.8, 10.8), { f: hex('#9aa2b0'), rund: 2.6, ao: 0, glanz: 0.8 });
  for (let i = 0; i < 28; i++) { const w = (i / 28) * Math.PI * 2; b.strich([[Math.cos(w) * 9.3, Math.sin(w) * 9.3, 0.3], [Math.cos(w) * 10.5, Math.sin(w) * 10.5, 0.3]], hex('#3a4150'), { a: 0.8 }); }
  b.form(oval(0, 0, 8.6, 8.6), { f: hex('#39404e'), rund: 3, flach: -1, ao: 0.4, aoR: 1.4 });
  const r: Gl[][] = [[[-2.8, -5, 1.25], [-2.8, 5.2, 1.25]], [[-2.8, -5, 1.15], [0.8, -5, 1.2], [3, -3.6, 1.25], [3, -1.4, 1.25], [0.8, 0.1, 1.2], [-2.8, 0.1, 1.1]], [[0, 0.2, 1.2], [3.4, 5.2, 1.3]]];
  for (const [i, z] of r.entries()) b.form(glied(z), { f: WEISS, rund: 1.2, ao: i ? 0 : 0.6, aoR: 1.2 });
  return ende(b);
}

/** Steuerkreuz, ein Arm leuchtet: Drehung in Vierteln ab „oben“, wie die Bewegung `oben` von `anzeige/taste`. */
function kreuz(viertel: number): Ebenen {
  const b = plakette(...DUNKEL), d = 4.4, r = 13, c = Math.round(Math.cos((viertel * Math.PI) / 2)), s = Math.round(Math.sin((viertel * Math.PI) / 2));
  const dreh = (p: P2[]): P2[] => p.map(([x, y]) => [c * x - s * y, s * x + c * y]);
  b.form([[-d, -d], [-r, -d], [-r, d], [-d, d], [-d, r], [d, r], [d, d], [r, d], [r, -d], [d, -d], [d, -r], [-d, -r]], { f: hex('#8a92a0'), rund: 2, ao: 0.7, aoR: 1.8, glanz: 0.7 });
  b.form(dreh([[-d, -d + 0.6], [-d, -r], [d, -r], [d, -d + 0.6], [0, 0.6]]), { f: WEISS, rund: 2, ao: 0.5, aoR: 1.4, glanz: 1 });
  b.form(dreh([[-2.6, -6.4], [0, -10.4], [2.6, -6.4]]), { f: hex('#2c323e'), rund: 0.8, flach: -1, ao: 0 });
  return ende(b);
}

/** Alle Plaketten in einem Blatt, je Taste eine Bewegung mit einem Bild. */
export const tasten: Stueck = stueck('taste-pad', DICHTE, {
  x: still(tasteX), y: still(tasteY), b: still(tasteB), menue: still(menue), rs: still(stick), rechts: still(() => kreuz(1)), unten: still(() => kreuz(2)), links: still(() => kreuz(3)),
});
