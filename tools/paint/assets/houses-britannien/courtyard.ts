// Stufe 1 der Burg: Wallburg der alten Stämme. Hinter Erdwall und Eichenpalisade stehen Rundhütten, vorn ein Tor aus Eichenstämmen mit Schilden, rechts eine Wache auf Stelzen.
import { zufall, type Ebenen } from '../../core';
import { banner } from '../shared/build/cloth';
import { fussgras } from '../shared/build/greenery';
import { DUNKEL } from '../shared/build/materials';
import { decke, kegel, dachspitze } from '../shared/build/roofs';
import { Bau } from '../shared/build/sheet';
import { balken, bohlenwand, pfahl, seilbund } from '../shared/build/timber';
import { erdwall, rundhuette, rundschild } from './parts';
import { ART, EICHE, EICHE_ALT, ton } from './stuffs';

/** Wache auf vier Stämmen mit Kreuzstreben und Strohkegel. */
function wache(b: Bau, x: number): void {
  for (const u of [-28, 28]) balken(b, [x + u * 1.2, -70], [x + u * 0.86, -314], 4.2, 11 + u, { ton: EICHE });
  for (const [a, e] of [[-120, -184], [-184, -246]]) for (const q of [-1, 1]) balken(b, [x - q * 32, a], [x + q * 27, e], 2.3, 15 + q + a, { ton: EICHE });
  bohlenwand(b, { x0: x - 36, x1: x + 36, oben: -280, unten: -248, seed: 9, breite: 8, ungleich: 6, schief: 2 });
  for (const y of [-248, -268]) balken(b, [x - 41, y], [x + 41, y], 2.9, 20 + y, { ton: EICHE });
  rundschild(b, x - 16, -262, 11, ton('#33508a', '#1b2c56', '#5f83c0'));
  decke(b, kegel({ x, y: -306, r: 50, h: 70, schwung: 0.05 }), ART[1].stoff, 24);
  dachspitze(b, x, -375, ART[1].stoff, 1);
}

/** Palisade aus gespitzten Eichenstämmen auf dem Wall. */
function palisade(b: Bau, x0: number, x1: number, seed: number): void {
  const r = zufall(seed);
  for (let x = x0 + 4, i = 0; x < x1; i++) { const w = 4.4 + r() * 1.8; pfahl(b, { x, w, h: 118 + r() * 22, neig: (r() - 0.5) * 5, seed: seed + i, ton: i % 3 ? EICHE_ALT : EICHE }); x += w * 1.86; }
  for (const y of [-52, -98]) { balken(b, [x0 - 2, y], [x1 + 2, y - 1], 3, seed + y, { ton: EICHE }); for (let x = x0 + 18; x < x1; x += 42) seilbund(b, x, y, 4.8, seed + x); }
}

/** Tor: je drei mächtige Stämme, ein krummer Sturz mit Schilden. */
function tor(b: Bau): void {
  b.form([[-46, 4], [-46, -146], [46, -146], [46, 4]], { f: DUNKEL, rund: 5, lk: 0.3 }).leuchte((x, y) => { const v = 0.36 * Math.exp(-((x / 32) ** 2) - ((y + 50) / 52) ** 2); return [v, v * 0.6, v * 0.27]; });
  for (const q of [-1, 1]) {
    bohlenwand(b, { x0: q > 0 ? 20 : -46, x1: q > 0 ? 46 : -20, oben: -128, unten: 2, seed: 30 + q, breite: 8, ungleich: 7, schief: 1 });
    for (const y of [-32, -104]) balken(b, [q * 19, y], [q * 47, y], 2.6, 33 + y + q, { ton: EICHE });
    for (const [x, h, d] of [[78, 172, 6.6], [66, 190, 7.6], [54, 184, 8]]) balken(b, [q * x, 6], [q * (x - 1), -h], d, 40 + x + q, { ton: x === 66 ? EICHE_ALT : EICHE });
    for (const y of [-40, -150]) for (const x of [54, 66, 78]) seilbund(b, q * x, y, 7.4, 44 + x);
  }
  balken(b, [-100, -160], [100, -164], 8.4, 50, { ton: EICHE, ao: 0.7 });
  balken(b, [-84, -182], [84, -184], 5.4, 51, { ton: EICHE_ALT, ao: 0.7 });
  for (const [x, r, f] of [[-34, 15, ton('#7c2c28', '#3f1616', '#b0523c')], [0, 18, ton('#33508a', '#1b2c56', '#5f83c0')], [34, 15, ton('#7c2c28', '#3f1616', '#b0523c')]] as const) rundschild(b, x, -168, r, f);
}

export function huettenhof(): Ebenen {
  const b = new Bau(620, 404, 10);
  wache(b, 212);
  rundhuette(b, { x: -196, halb: 58, traufe: -146, first: -262, seed: 5, spiralen: [18], licht: -22 });
  rundhuette(b, { x: 104, halb: 52, traufe: -140, first: -250, seed: 7, spiralen: [22], licht: -14 });
  rundhuette(b, { x: -44, halb: 86, traufe: -176, first: -352, seed: 6, spiralen: [-52, 52], licht: 0 });
  for (const q of [-1, 1]) { palisade(b, q > 0 ? 84 : -300, q > 0 ? 300 : -84, 70 + q * 20); erdwall(b, q > 0 ? 76 : -308, q > 0 ? 308 : -76, 34, 80 + q); }
  tor(b);
  for (const x of [-242, -150, 150, 242]) banner(b, { x, y: -104, w: 12, h: 56, seed: Math.abs(x) + (x > 0 ? 1 : 0), zipfel: 'schwalbe' });
  fussgras(b, -304, -58, 100, 11);
  fussgras(b, 58, 304, 100, 12);
  return b.fertig();
}
