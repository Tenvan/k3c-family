// Gestelle der Lichter von Sengoku, Nil und Britannien; Maße und Flammenplatz wie die Lichter der Burg (stronghold/lights.ts).
// Fackel: Fuß am Boden, Feuer bei y = -68. Laterne: hängt, Fußpunkt unter ihrem Boden. Schale: Feuer bei y = -37.
import { fbm, glied, hex, klemme, kurve, mix3, zufall, type Gl, type RGB } from '../../core';
import { EISEN, GOLD, HOLZ, SEIL, SEIL_D, STEIN, stimme, type Ton } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';
import { balken } from '../shared/build/timber';
import { spirale } from './carving';

const ton = (g: string, d: string, h: string): Ton => ({ g: hex(g), d: hex(d), h: hex(h) });
const BAMBUS = ton('#9a9450', '#54552c', '#cfc787'), LACK = ton('#a8382a', '#5a1a18', '#dd7050'), LAPIS = ton('#2b4f93', '#16264e', '#6f97d6'), BRONZE = ton('#a8713a', '#573318', '#e2ac66');
const KALK = ton('#c4ad82', '#7b6846', '#e8d7af'), SCHWARZ = hex('#241d1c'), GLAS: RGB = [0.42, 0.72, 1], WAID = hex('#3f78b4');

const fleck = (t: Ton, s: number, g = 6) => (x: number, y: number): RGB => stimme(t, (fbm(x / g + s, y / g, 3, s) - 0.5) * 2.2);
const seil = (b: Bau, y0: number, n: number, w: number, a = SEIL, d = SEIL_D): void => { for (let i = 0; i < n; i++) b.strich([[-w, y0 - i * 2.4 + 0.8, 1.05], [0, y0 - i * 2.4 + 1.4, 1.25], [w, y0 - i * 2.4, 1.05]], i % 2 ? a : mix3(a, d, 0.5), { ao: 0.4, aoR: 1 }); };
const ring = (b: Bau, y: number, w: number, d: number, f: RGB, glanz: number): void => { b.form(glied([[-w, y, d], [0, y + d * 0.9, d * 1.08], [w, y, d]]), { f, rund: d, glanz, ao: 0.45, aoR: 1.6, win: 0 }); };

/** Sengoku: drei Bambusrohre, mit Seil gebunden, tragen einen Feuerkorb. */
function bambusfackel(): Bau {
  const b = new Bau(48, 104, 10);
  for (const [i, [x0, x1]] of [[-7.5, 3], [7.5, -3], [0.5, 0]].entries()) {
    const f = (x: number, y: number) => mix3(stimme(BAMBUS, (fbm(x / 2 + i * 9, y / 26, 3, i) - 0.5) * 2), hex('#6f5a2c'), klemme((y + 20) / 60));
    b.form(glied([[x0, 6, 2], [(x0 + x1) / 2, -30, 1.9], [x1, -62, 1.7]]), { f, rund: 1.8, ao: 0.5, aoR: 2, win: 1.5 });
    for (const v of [0.18, 0.46, 0.74]) { const x = x0 + (x1 - x0) * v, y = 6 - 68 * v; b.strich([[x - 2.3, y, 0.7], [x + 2.3, y - 0.3, 0.7]], stimme(BAMBUS, 0.9)).strich([[x - 2.2, y + 1.1, 0.4], [x + 2.2, y + 0.9, 0.4]], BAMBUS.d); }
  }
  seil(b, -40, 5, 4.4);
  b.form(kurve([[-5, -56, 1], [5, -56, 1], [7, -69, 1], [-7, -69, 1]]), { f: hex('#2a1a16'), rund: 2, ao: 0.4, aoR: 2 });
  for (const x of [-7, -3.4, 0, 3.4, 7]) b.strich([[x * 0.55, -54, 1.1], [x, -63, 1], [x * 1.18, -72, 0.6]], SCHWARZ, { glanz: 0.3 });
  for (const y of [-58, -65]) ring(b, y, y === -58 ? 5.4 : 7, 0.9, stimme(EISEN, -0.2), 0.4);
  b.strich([[-4, -44, 0.9], [-9, -38, 1.6], [-7.6, -28, 1.4], [-10, -22, 0.4]], LACK.g, { rund: 1, ao: 0.4, aoR: 1.4 });
  return b;
}

/** Sengoku: rote Papierlaterne mit Rippen, schwarzen Deckeln und Quaste. */
function papierlaterne(): Bau {
  const b = new Bau(48, 58, 8);
  b.strich([[0, -47, 0.8], [0, -39, 0.8]], SCHWARZ);
  b.form(kurve([[-7, -37], [-12.4, -30], [-13.4, -21], [-11.6, -12], [-7, -6], [7, -6], [11.6, -12], [13.4, -21], [12.4, -30], [7, -37]]), { f: (x, y) => mix3([0.72, 0.21, 0.13], [0.93, 0.5, 0.24], klemme(1.1 - Math.hypot(x / 9, (y + 19) / 12))), rund: 7, ao: 0.3, aoR: 2, win: 0 });
  b.leuchte((x, y) => { const k = 0.13 + 0.62 * Math.exp(-((x / 8) ** 2) - ((y + 17) / 10) ** 2); return [k, k * 0.42, k * 0.13]; });
  for (let i = 0; i < 7; i++) { const y = -33 + i * 4, w = 13.2 * Math.sqrt(1 - ((y + 21) / 20) ** 2); b.strich([[-w, y, 0.35], [0, y + 1.3, 0.45], [w, y, 0.35]], hex('#5c1712'), { a: 0.8 }); }
  // Ein offener Pinselkreis als Zeichen
  b.strich(Array.from({ length: 13 }, (_v, i): Gl => { const w = 0.5 + i * 0.44; return [Math.cos(w) * 5.4, -20.5 + Math.sin(w) * 5.4, 1.7 - i * 0.1]; }), SCHWARZ, { a: 0.85 });
  for (const [y, w] of [[-37.5, 7.4], [-5.4, 7.4]]) b.form(glied([[-w, y, 1.9], [0, y + 0.8, 2.1], [w, y, 1.9]]), { f: SCHWARZ, rund: 1.6, glanz: 0.5, ao: 0.4, aoR: 2, win: 0 });
  for (const x of [-1.6, 0, 1.6]) b.strich([[x * 0.4, -3.4, 0.8], [x, 1, 0.8], [x * 1.4, 4, 0.3]], GOLD.g);
  return b;
}

/** Sengoku: Feuerbecken auf dem Fuß einer Steinlaterne, bemoost. */
function steinschale(): Bau {
  const b = new Bau(60, 74, 10), f = fleck(STEIN, 3);
  b.form(kurve([[-15, 5, 1], [-14, -1, 1], [-9, -4], [-6.4, -11], [-7, -20, 1], [7, -20, 1], [6.4, -11], [9, -4], [14, -1, 1], [15, 5, 1]]), { f, rund: 6, ao: 0.5, aoR: 3 });
  b.form(kurve([[-12, -19, 1], [-17, -26], [-20, -36, 1], [20, -36, 1], [17, -26], [12, -19, 1]]), { f: fleck(STEIN, 8), rund: 6, ao: 0.5, aoR: 3 });
  for (const x of [-13, -6.5, 0, 6.5, 13]) b.wulst(glied([[x, -34, 1.6], [x * 0.93, -27, 2.2], [x * 0.76, -21, 1]]), 0.8, 1.6, 0.14);
  b.form(kurve([[-17, -36], [0, -40], [17, -36], [0, -33.4]]), { f: hex('#221714'), rund: 3, ao: 0 });
  ring(b, -36, 20, 1.6, stimme(STEIN, 0.5), 0);
  const r = zufall(4);
  for (let i = 0; i < 46; i++) { const u = r(), links = r() < 0.7, x = links ? -19 + u * 11 : 8 + u * 8, y = r() < 0.5 ? 2 - r() * 6 : -22 - r() * 10; b.strich([[x, y, 1.2], [x + (r() - 0.5) * 2, y + 2, 0.5]], mix3(hex('#46592c'), hex('#8a9448'), r()), { nur: true, a: 0.85 }); }
  return b;
}

/** Nil: Palmholzstab, oben eine vergoldete Lotosblüte als Feuerkelch. */
function lotosfackel(): Bau {
  const b = new Bau(44, 104, 10);
  balken(b, [0, 7], [0, -56], 2.5, 31, { ton: ton('#8f6a42', '#4c3521', '#c49a66') });
  for (let y = -6; y > -46; y -= 7) b.strich([[-2.8, y, 0.6], [0, y + 2, 0.7], [2.8, y, 0.6]], hex('#4c3521'), { a: 0.8 });
  for (const y of [-47, -51.5]) ring(b, y, 3, 1.4, y === -47 ? LAPIS.g : stimme(GOLD, 0.2), 0.6);
  b.form(kurve([[-3, -53, 1], [-5, -60], [-8.4, -69, 1], [8.4, -69, 1], [5, -60], [3, -53, 1]]), { f: hex('#33201a'), rund: 2, ao: 0.4, aoR: 2 });
  for (const [x, t] of [[-7.6, -0.2], [7.6, -0.2], [-4, 0.15], [4, 0.15], [0, 0.45]]) b.form(kurve([[x * 0.35 - 1.6, -53, 1], [x * 0.95 - 2.7, -63], [x * 1.25, -73, 1], [x * 0.95 + 2.7, -63], [x * 0.35 + 1.6, -53, 1]]), { f: (u, v) => stimme(GOLD, t + (fbm(u / 2, v / 7, 2, 5) - 0.5)), rund: 1.8, glanz: 0.7, ao: 0.45, aoR: 1.6, win: 1.5 });
  for (const x of [-4, 0, 4]) b.strich([[x * 0.5, -55, 0.4], [x * 1.05, -66, 0.5]], LAPIS.g, { a: 0.9 });
  return b;
}

/** Nil: durchbrochene Messinglaterne mit blauem Glas. */
function messinglaterne(): Bau {
  const b = new Bau(48, 58, 8), f = (x: number, y: number) => stimme(BRONZE, (fbm(x / 4, y / 6, 3, 2) - 0.45) * 2);
  for (const q of [-1, 1]) b.strich([[0, -47, 0.7], [q * 6, -33, 0.7]], stimme(BRONZE, -0.2), { glanz: 0.5 });
  b.form(kurve([[-8, -34, 1], [-13, -24], [-12, -14], [-6, -6, 1], [6, -6, 1], [12, -14], [13, -24], [8, -34, 1]]), { f, rund: 7, glanz: 0.7, ao: 0.4, aoR: 2 });
  const fenster = (x: number, w: number, warm: RGB) => { b.form(kurve([[x - w, -20], [x, -30, 1], [x + w, -20], [x, -10, 1]]), { f: mix3(hex('#2c2016'), warm, 0.45), rund: 1.4, ao: 0.4, aoR: 1.2 }); b.leuchte((_X, y) => { const k = 0.35 + 0.5 * Math.exp(-(((y + 17) / 8) ** 2)); return [warm[0] * k, warm[1] * k, warm[2] * k]; }); };
  fenster(0, 4.4, [1, 0.66, 0.26]);
  fenster(-8.6, 2.2, GLAS);
  fenster(8.6, 2.2, GLAS);
  for (const [y, w] of [[-34, 8], [-6.4, 6.4]]) ring(b, y, w, 1.5, stimme(BRONZE, 0.4), 0.7);
  for (const [x, y] of [[-4.6, -31], [4.6, -31], [-4.6, -10], [4.6, -10]]) b.strich([[x, y, 1], [x + 0.2, y, 1]], [1, 0.72, 0.3]).leuchte([0.8, 0.5, 0.18]);
  b.form(kurve([[-3, -4, 1], [0, 3, 1], [3, -4, 1]]), { f: stimme(GOLD, 0.1), rund: 1.6, glanz: 0.7 });
  b.strich([[0, -46, 1.6], [0.2, -46, 1.6]], stimme(GOLD, 0.3), { glanz: 0.7 });
  return b;
}

/** Nil: Bronzeschale auf einem Kalksteinfuß mit Lapisband. */
function bronzeschale(): Bau {
  const b = new Bau(60, 74, 10), f = fleck(KALK, 5);
  b.form(kurve([[-13, 5, 1], [-13, 0, 1], [-8, -3, 1], [-5.6, -20, 1], [5.6, -20, 1], [8, -3, 1], [13, 0, 1], [13, 5, 1]]), { f, rund: 4, ao: 0.5, aoR: 3 });
  b.form([[-7.2, -9], [-6.7, -13.5], [6.7, -13.5], [7.2, -9]], { f: LAPIS.g, rund: 1.6, ao: 0.3, aoR: 1.2, glanz: 0.4 });
  for (const x of [-4, 0, 4]) b.strich([[x - 1.2, -10, 0.5], [x, -12.4, 0.6], [x + 1.2, -10, 0.5]], stimme(GOLD, 0.4), { glanz: 0.6 });
  b.form(kurve([[-20, -36, 1], [-17, -27], [-8, -20.4], [8, -20.4], [17, -27], [20, -36, 1]]), { f: (x, y) => stimme(BRONZE, (fbm(x / 5, y / 4, 3, 9) - 0.5) * 1.8 - 0.3 * klemme((y + 34) / 14)), rund: 6, glanz: 0.8, ao: 0.4, aoR: 3 });
  for (let i = -3; i <= 3; i++) b.strich([[i * 5.2 - 1.6, -29, 0.5], [i * 5.2, -32.6, 0.7], [i * 5.2 + 1.6, -29, 0.5]], stimme(GOLD, 0.5), { glanz: 0.6 });
  b.form(kurve([[-17, -36], [0, -40.5], [17, -36], [0, -33.5]]), { f: hex('#221714'), rund: 3, ao: 0 });
  ring(b, -36, 20.4, 1.6, stimme(GOLD, 0.2), 0.8);
  for (const q of [-1, 1]) b.form(glied([[q * 19, -33, 1.1], [q * 23.4, -31, 1], [q * 22.4, -25.6, 1], [q * 17.6, -26.6, 1.1]]), { f: stimme(BRONZE, 0.1), rund: 1, glanz: 0.7, ao: 0.4, aoR: 1.4 });
  return b;
}

/** Britannien: krummer Ast, oben Pechlappen in einer Astgabel, daran ein blaues Band. */
function astfackel(): Bau {
  const b = new Bau(44, 104, 10), rinde = (x: number, y: number) => stimme(ton('#5f4a36', '#2e221a', '#927554'), (fbm(x / 1.8, y / 13, 3, 6) - 0.5) * 2.6);
  b.form(glied([[2, 7, 3.2], [-1.6, -14, 2.8], [1.8, -36, 2.6], [-0.4, -58, 2.9]]), { f: rinde, rund: 2.4, ao: 0.5, aoR: 2, win: 1.5 });
  b.form(glied([[1.2, -31, 1.9], [6, -37, 1.4], [7.4, -43, 0.5]]), { f: rinde, rund: 1.4, ao: 0.4, aoR: 1.6 });
  for (const q of [-1, 1]) b.form(glied([[q * 1.4, -52, 1.9], [q * 5.4, -62, 1.6], [q * 6.2, -72, 0.5]]), { f: rinde, rund: 1.6, ao: 0.4, aoR: 1.6 });
  b.form(kurve([[-4.4, -56], [-5.2, -64], [-4, -71], [4, -71], [5.2, -64], [4.4, -56]]), { f: fleck(ton('#4a3226', '#21140f', '#7a543a'), 7, 3), rund: 3, ao: 0.4, aoR: 2 });
  for (const y of [-59, -63, -67]) b.strich([[-5, y, 0.8], [0, y + 1.6, 0.9], [5, y - 0.6, 0.8]], mix3(SEIL_D, SEIL, 0.3), { ao: 0.4, aoR: 1 });
  seil(b, -46, 3, 3.6, WAID, hex('#1e3c66'));
  b.strich([[-3, -47, 0.9], [-8, -42, 1.6], [-7, -33, 1.5], [-9.4, -27, 0.4]], WAID, { rund: 1, ao: 0.4, aoR: 1.4 });
  return b;
}

/** Britannien: Holzrahmen mit Scheiben aus Horn, Eisenbänder, Dach aus Schindeln. */
function hornlaterne(): Bau {
  const b = new Bau(48, 58, 8);
  b.strich([[0, -47, 0.9], [4, -43, 0.9], [0, -39, 0.9], [-4, -43, 0.9], [0, -47, 0.9]], stimme(EISEN, 0.2), { glanz: 0.5 });
  b.form(kurve([[-9, -7, 1], [-10, -30, 1], [10, -30, 1], [9, -7, 1]]), { f: (x, y) => mix3(hex('#7a4c1e'), hex('#c98a3c'), klemme(1.1 - Math.hypot(x / 9, (y + 17) / 12))), rund: 5, ao: 0 });
  b.leuchte((x, y) => { const k = (0.2 + 0.52 * Math.exp(-((x / 7) ** 2) - ((y + 16) / 9) ** 2)) * (0.8 + 0.4 * fbm(x / 3, y / 6, 2, 3)); return [k, k * 0.6, k * 0.22]; });
  for (const x of [-10, 0, 10]) balken(b, [x, -31], [x * 0.92, -6], x ? 1.7 : 1.1, 40 + x, { ton: ton('#5b422e', '#2c1f17', '#8b6948') });
  b.strich([[-9.6, -18, 1], [9.6, -18, 1]], stimme(EISEN, -0.1), { glanz: 0.4, ao: 0.4, aoR: 1.2 });
  b.form(kurve([[-14, -29, 1], [-7, -35], [0, -41, 1], [7, -35], [14, -29, 1]]), { f: (x, y) => stimme(HOLZ, (fbm(x / 3, y / 9, 3, 8) - 0.5) * 2 - 0.3), rund: 3, ao: 0.4, aoR: 2 });
  for (const v of [-32, -36]) b.strich([[-(v + 41) * 1.2, v, 0.5], [0, v + 1, 0.6], [(v + 41) * 1.2, v, 0.5]], hex('#2c1f17'), { a: 0.8 });
  balken(b, [-11, -5.4], [11, -5.4], 2.2, 47, { ton: ton('#5b422e', '#2c1f17', '#8b6948') });
  b.form(glied([[-5, -1.8, 1.4], [5, -1.8, 1.4]]), { f: stimme(EISEN, -0.1), rund: 1.2, glanz: 0.5, win: 0 });
  return b;
}

/** Britannien: ausgehöhlter Findling mit blauer Spirale auf drei Feldsteinen. */
function findlingsschale(): Bau {
  const b = new Bau(60, 74, 10), f = fleck(ton('#80837c', '#474b4c', '#b2b4a6'), 12);
  for (const [x, w] of [[-12, 9], [12, 8.4], [0, 10]]) b.form(kurve([[x - w, 5, 1], [x - w * 0.9, -6], [x - w * 0.3, -13], [x + w * 0.5, -12], [x + w, -4], [x + w * 0.9, 5, 1]]), { f: fleck(STEIN, x + 20), rund: 4, ao: 0.6, aoR: 3 });
  b.form(kurve([[-19, -35, 1], [-20.4, -26], [-15, -15], [-6, -10.4], [7, -10.8], [16, -16], [20, -27], [19, -35, 1]]), { f, rund: 9, ao: 0.6, aoR: 4 });
  spirale(b, { x: 0, y: -22.4, r: 7.4, f: WAID, d: 1 });
  for (const q of [-1, 1]) spirale(b, { x: q * 13, y: -25, r: 3.8, f: WAID, d: 0.7, dreh: q });
  b.form(kurve([[-17, -35.4], [0, -40], [17, -35.4], [0, -32.8]]), { f: hex('#221714'), rund: 3, ao: 0 });
  b.form(glied([[-19.4, -35.6, 1.8], [-8, -33, 1.5], [6, -33.4, 1.9], [19.4, -35.6, 1.5]] as Gl[]), { f: fleck(ton('#969a90', '#5a5e5c', '#c9cabb'), 9, 4), rund: 1.6, ao: 0.4, aoR: 1.6 });
  return b;
}

/** Gestelle je Welt; die Reihenfolge der Schlüssel ist die der Stücke. */
export const GESTELLE: Record<'fackel' | 'laterne' | 'schale', Record<'sengoku' | 'nil' | 'britannien', () => Bau>> = {
  fackel: { sengoku: bambusfackel, nil: lotosfackel, britannien: astfackel },
  laterne: { sengoku: papierlaterne, nil: messinglaterne, britannien: hornlaterne },
  schale: { sengoku: steinschale, nil: bronzeschale, britannien: findlingsschale },
};
