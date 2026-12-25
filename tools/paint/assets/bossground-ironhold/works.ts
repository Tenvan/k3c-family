// Werkstatt des Titanen: sein Amboss mit glühender Klinge, ein Berg aus Zahnrädern und Barren, Kettenpfeiler, Kleinzeug ganz vorn.
import { fbm, klemme, kurve, type Ebenen, type RGB } from '../../core';
import { Bau } from '../shared/build/sheet';
import { barren, bronze, eisen, FEUERLICHT, glut, kasten, kette, niete, reiheNieten, rohr, rund, schlacke, zahnrad, stab } from './metal';

/** Kopf eines Riesenhammers samt Stiel; Mitte des Kopfs und Neigung des Stiels. */
function hammer(b: Bau, x: number, y: number, w: number, l: number, s: number, seed: number): void {
  const c = Math.cos(w), q = Math.sin(w), P = (u: number, v: number): [number, number] => [x + (u * c - v * q) * s, y + (u * q + v * c) * s];
  stab(b, [[...P(0, 0), 8 * s], [...P(0, l), 8 * s]], eisen(seed, 0.5), { ao: 0.6, aoR: 8, glanz: 0.6 });
  for (let v = 40; v < l; v += 26) stab(b, [[...P(-8, v), 3 * s], [...P(8, v - 5), 3 * s]], bronze(seed), { ao: 0.5, aoR: 3 });
  b.form([[-52, -26], [52, -26], [58, -18], [58, 18], [52, 26], [-52, 26], [-58, 18], [-58, -18]].map(([u, v]) => P(u, v)), { f: eisen(seed + 1, 0.4), rund: 8 * s, ao: 0.8, aoR: 12, glanz: 0.7 });
  for (const u of [-36, 36]) b.form([[u - 7, -28], [u + 7, -28], [u + 7, 28], [u - 7, 28]].map(([a, v]) => P(a, v)), { f: bronze(seed + u), rund: 4 * s, ao: 0.6, aoR: 5, glanz: 0.9 });
}

export function amboss(): Ebenen {
  const b = new Bau(390, 280, 16);
  b.form(kurve([[-84, 9, 1], [84, 9, 1], [76, -34], [80, -52, 1], [-80, -52, 1], [-76, -34]]), { f: eisen(3, 0.8), rund: 10, ao: 0.6, aoR: 12, glanz: 0.35 });
  for (const y of [-14, -42]) { b.form(kasten(-86, y - 6, 86, y + 6), { f: bronze(y), rund: 4, ao: 0.7, aoR: 6, glanz: 0.8 }); reiheNieten(b, [-80, y], [80, y], 8, 3.4); }
  b.form(kurve([[-46, -50, 1], [46, -50, 1], [34, -78], [58, -100, 1], [-58, -100, 1], [-34, -78]]), { f: eisen(5, 0.5), rund: 12, ao: 0.7, aoR: 12, glanz: 0.5 });
  b.form(kurve([[-150, -132, 1], [-96, -100], [-60, -94, 1], [98, -94, 1], [112, -112], [112, -140, 1], [-78, -140, 1], [-112, -138]]), { f: eisen(7, 0.25), rund: 10, ao: 0.8, aoR: 14, glanz: 0.8 });
  b.wulst([[-92, -137], [110, -137], [110, -132], [-92, -132]], 1, 2, 0.2);
  // Klinge in Arbeit: zur Mitte hin weiß, am Heft schon grau
  b.form(kurve([[-96, -143, 1], [-70, -152, 1], [120, -152, 1], [120, -143, 1]]), { f: glut(0.5), rund: 3, ao: 0.4, aoR: 4 }).leuchte((x, y) => { const k = klemme(1 - Math.abs(x + 10) / 120 + (fbm(x / 9, y / 4, 2, 3) - 0.5) * 0.3); return glut(k).map((c) => c * k) as RGB; });
  stab(b, [[118, -148, 6], [152, -148, 5]], eisen(9, 0.5), { glanz: 0.6 });
  b.licht(0, -152, 150, 0.8, 'klinge', FEUERLICHT);
  hammer(b, 128, -30, 2.98, 236, 0.92, 13);
  for (const [x, y, h] of [[-124, 9, 0], [-104, -4, 0.55], [-140, -4, 0]]) barren(b, x, y, 0.9, 20 + y, h);
  return b.fertig();
}

/** Schrottberg: Zahnräder, Platten, Rohre, unten eine Lage noch glühender Barren. */
export function schrott(): Ebenen {
  const b = new Bau(440, 330, 18);
  zahnrad(b, 62, -168, 122, 18, 0.16, 3, 0.75);
  zahnrad(b, -98, -96, 86, 14, 0.1, 7);
  rohr(b, [[-178, 2, 15], [-150, -110, 15], [-120, -196, 14]], 11, [0.3, 0.8]);
  b.form([[-18, 8], [96, -196], [124, -184], [44, 12]], { f: eisen(13, 0.8), rund: 5, ao: 0.8, aoR: 12, glanz: 0.5 });
  for (let i = 0; i < 6; i++) niete(b, 16 + i * 16.5, -26 - i * 29, 4);
  zahnrad(b, 150, -56, 62, 12, 0.3, 17);
  kette(b, [[-120, -178], [-60, -120], [10, -104], [70, -150], [92, -186]], 17, 4);
  schlacke(b, 0, 9, 200, 46, 90, 14, 21, 0.75);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) barren(b, -62 + (i + r * 0.5) * 42, 10 - r * 16.5, 1, 30 + r * 5 + i, r === 1 && i < 2 ? 0.62 : r === 0 && i === 2 ? 0.8 : 0);
  b.licht(-10, -14, 150, 0.6, undefined, FEUERLICHT);
  return b.fertig();
}

/** Pfeiler mit Feuerschale und schweren Ketten: rahmt den Platz an beiden Seiten. */
export function pfeiler(): Ebenen {
  const b = new Bau(210, 420, 16);
  b.grund([[-46, 6], [46, 6], [36, -318], [-36, -318]], { f: eisen(3, 0.7), rund: 8, ao: 0.6, aoR: 14, glanz: 0.4 }).zylinder(() => 0, () => 46, 0.7);
  for (const y of [-60, -160, -260]) { b.form(kasten(-48, y - 11, 48, y + 11), { f: bronze(y), rund: 5, ao: 0.7, aoR: 8, glanz: 0.8 }).zylinder(() => 0, () => 48, 0.8); reiheNieten(b, [-44, y], [44, y], 6, 4.4); }
  b.form([[-68, 9], [68, 9], [54, -34], [-54, -34]], { f: eisen(7, 0.8), rund: 8, ao: 0.7, aoR: 12, glanz: 0.4 });
  for (const s of [-1, 1]) kette(b, [[s * 40, -262], [s * 74, -196], [s * 62, -120], [s * 82, -40], [s * 78, 4]], 16, 5 + s);
  schlacke(b, 0, -346, 62, 24, 40, 11, 9, 1.4);
  b.form(kurve([[-80, -352, 1], [-60, -322], [-24, -306, 1], [24, -306, 1], [60, -322], [80, -352, 1], [0, -340]]), { f: eisen(9, 0.5), rund: 10, ao: 0.7, aoR: 10, glanz: 0.6 });
  for (let i = 0; i < 7; i++) { const x = -72 + i * 24; b.form([[x - 6, -344], [x + 6, -344], [x + 1, -372]], { f: eisen(20 + i, 0.4), rund: 3, ao: 0.4, aoR: 4, glanz: 0.7 }); }
  b.licht(0, -362, 190, 0.9, 'schale', FEUERLICHT);
  return b.fertig();
}

export function vorn(): Ebenen {
  const b = new Bau(290, 70, 14);
  schlacke(b, -20, 11, 116, 18, 50, 9, 33, 0.6);
  kette(b, [[-136, 6], [-92, -10], [-50, 4], [-10, -8], [30, 6]], 14, 3);
  zahnrad(b, 84, -6, 34, 11, 0.2, 5);
  barren(b, 28, 10, 0.9, 7, 0.45);
  b.form(rund(-112, 2, 12, 14, 0.7), { f: eisen(9, 0.6), rund: 6, ao: 0.6, glanz: 0.6 });
  return b.fertig();
}
