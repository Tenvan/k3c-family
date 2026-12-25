// Skizzen für Bauten, die es nur am Nil gäbe; reine Vorschläge ohne Regeln und Werte: Sphinx, Nilpegel, Sonnentempel.
import { fbm, glied, klemme, kurve, type Gl, type Pt } from '../../core';
import { banner } from '../shared/build/cloth';
import { FENSTERLICHT, GOLD, stimme } from '../shared/build/materials';
import { laterne } from '../houses/openings';
import { Haus } from '../houses/sheet';
import { balken } from '../houses/timber';
import { koenigsbild, saeule, schrift } from './columns';
import { block, krug, pforte, stoff } from './home';
import { boeschung, durchgang, fluegelsonne, hohlkehle, sandfuss } from './parts';
import { LAPIS, OCKER, OCKERROT, PALMHOLZ, TUERKIS } from './stuffs';

/** Liegende Sphinx im Profil nach rechts, Augen glühen: Wächter vor der Mauer. */
export function sphinx(): Haus {
  const h = new Haus(420, 290), st = stoff(3), s = st.mauer, fell = (k: number) => (x: number, y: number) => stimme(s, (fbm(x / 22, y / 14, 3, 7) - 0.5) * 1.5 + (Math.abs(((y / 17) % 1) + 0.5) < 0.05 ? -0.6 : 0) + k);
  boeschung(h, { x0: -186, x1: 186, oben: -34, stoff: st, seed: 5, anlauf: 6 });
  hohlkehle(h, { x0: -186, x1: 186, y: -34, h: 11, stoff: st });
  schrift(h, -150, -18, 1, 7, 3);
  for (let i = 0; i < 9; i++) schrift(h, -126 + i * 31, -17, 1, 7, i + 2);
  const f = (p: Pt[], k = 0, rund = 12) => h.form(kurve(p, true, 8), { f: fell(k), rund, ao: 0.6, aoR: 8, win: 0 });
  // Schwanz, Hinterlauf, Rumpf, Vorderläufe
  h.form(glied([[-166, -62, 6], [-184, -84, 5], [-176, -112, 5], [-160, -118, 6]] as Gl[], 8), { f: fell(-0.1), rund: 5, ao: 0.5, aoR: 5 });
  f([[-172, -48, 1], [-174, -88], [-140, -128], [-60, -132], [30, -142], [80, -150], [96, -90], [94, -48, 1]], 0, 22);
  f([[-172, -48, 1], [-168, -84], [-136, -112], [-100, -96], [-88, -66], [-84, -48, 1]], 0.12, 14);
  f([[-112, -48, 1], [-108, -62], [-60, -64], [-44, -56], [-42, -48, 1]], 0.2, 7);
  f([[44, -48, 1], [40, -92], [72, -112], [98, -84], [170, -74], [184, -62], [184, -48, 1]], 0.15, 10);
  for (const x of [168, 175, 181]) h.strich([[x, -62, 1], [x + 2, -50, 1]], stimme(s, -0.9));
  // Kopftuch mit Streifen, Gesicht, Bart
  const tuch: Pt[] = [[36, -132, 1], [30, -176], [44, -224], [82, -238], [114, -226], [122, -198, 1], [104, -190], [100, -160], [94, -122, 1], [64, -126]];
  h.form(kurve(tuch, true, 8), { f: (x, y) => stimme(Math.floor((y + (x - 80) * 0.25) / 8) % 2 ? LAPIS : OCKER, (fbm(x / 9, y / 9, 2, 3) - 0.5) * 1.1 - 0.1), rund: 14, ao: 0.6, aoR: 7 });
  f([[84, -218, 1], [120, -222], [130, -206], [130, -196], [139, -182], [131, -176], [132, -166], [122, -156], [98, -158], [88, -182]], 0.35, 9);
  h.form(glied([[118, -156, 5], [120, -138, 4], [124, -124, 2.6]]), { f: (_x, y) => stimme(OCKER, Math.sin(y * 1.1) * 0.6), rund: 3.6, ao: 0.5, aoR: 3 });
  h.form(glied([[86, -222, 3.4], [110, -228, 3.6], [130, -214, 3]]), { f: GOLD.g, rund: 2.6, glanz: 0.7, ao: 0.4, aoR: 2 });
  h.form(glied([[124, -222, 3], [134, -236, 3], [128, -248, 3.4], [136, -254, 1.6]] as Gl[], 6), { f: GOLD.h, rund: 2.6, glanz: 0.8, ao: 0.5, aoR: 3 });
  h.form(kurve([[108, -194], [118, -200], [128, -194], [118, -191]], true, 5), { f: [0.1, 0.14, 0.18], rund: 1.6, ao: 0.4, aoR: 2 }).leuchte([0.4, 0.95, 1], 1);
  h.strich([[104, -202, 1.3], [116, -207, 1.6], [130, -201, 1.1]], LAPIS.d).strich([[124, -169, 1], [133, -169, 0.8]], stimme(s, -1));
  h.licht(120, -195, 84, 0.9, 'auge', [0.4, 0.95, 1]);
  // Halskragen und Banner
  for (let i = 0; i < 4; i++) h.form(glied([[54 + i * 2, -124 + i * 7, 3], [78, -112 + i * 7, 3.2], [98 - i, -120 + i * 7, 3]]), { f: stimme([LAPIS, OCKERROT, TUERKIS, OCKER][i], 0.1), rund: 2.2, ao: 0.4, aoR: 2 });
  banner(h, { x: -20, y: -98, w: 15, h: 42, seed: 5, stange: false });
  sandfuss(h, -196, 200, 9);
  return h;
}

/** Nilpegel: Treppenschacht im Schnitt mit Messsäule, daneben das Haus des Pegelwächters. */
export function nilpegel(): Haus {
  const h = new Haus(330, 250), st = stoff(3);
  block(h, { x0: -146, x1: -72, oben: -104, st, seed: 10, zinnen: 4 });
  pforte(h, -110, 14, 54, st, 11);
  laterne(h, -86, -78, st, 'licht', { r: 80 });
  // offener Schacht mit Stufen und leuchtendem Wasser
  h.form([[-66, 4], [-66, -116], [126, -116], [126, 4]], { f: stimme(st.mauer, -0.95), rund: 4, lk: 0.5, ao: 0.6, aoR: 8 });
  for (let i = 0; i < 7; i++) boeschung(h, { x0: -66, x1: 14 - i * 11, oben: -16 - i * 12, unten: -3 - i * 12, stoff: st, seed: 20 + i, stab: false, dunkel: 0.25 - i * 0.02 });
  h.form([[-62, 5], [-62, -13], [124, -13], [124, 5]], { f: (x, y) => stimme({ g: [0.14, 0.42, 0.47], d: [0.05, 0.16, 0.21], h: [0.5, 0.82, 0.82] }, (fbm(x / 9, y / 2, 2, 4) - 0.4) * 2), rund: 2, glanz: 0.8, ao: 0 }).leuchte((x, y) => { const k = 0.5 + 0.3 * fbm(x / 9, y / 2, 2, 4); return [0.14 * k, 0.6 * k, 0.62 * k]; });
  h.licht(60, -12, 120, 0.7, 'wasser', [0.3, 0.85, 0.85]);
  // Messsäule mit Marken
  saeule(h, { x: 64, y0: 0, y1: -112, d: 11, stoff: st, seed: 30, kopf: 'dolde' });
  for (let i = 0; i < 10; i++) h.strich([[56, -10 - i * 7.6, 0.9], [i % 5 ? 64 : 73, -10 - i * 7.6 + 0.8, 0.9]], i % 5 ? LAPIS.d : OCKERROT.g);
  h.form(kurve([[78, -40, 1], [84, -46], [92, -40, 1], [84, -34]], true, 4), { f: GOLD.h, rund: 2, glanz: 0.8 }).strich([[78, -40, 1], [73, -40, 0.8]], GOLD.g);
  // Baldachin über dem Schacht
  for (const x of [-60, 120]) saeule(h, { x, y0: 2, y1: -114, d: 6, stoff: st, seed: 40 + x });
  boeschung(h, { x0: -72, x1: 132, oben: -126, unten: -113, stoff: st, seed: 44, stab: false });
  hohlkehle(h, { x0: -72, x1: 132, y: -126, h: 13, stoff: st });
  h.form([[-40, -141], [30, -204], [100, -141]], { f: (x, y) => stimme(st.mauer, (fbm(x / 12, y / 8, 2, 5) - 0.4) - (Math.abs(((y / 9) % 1) + 0.5) < 0.09 ? 0.6 : 0)), rund: 4, ao: 0.5, aoR: 5 });
  h.form([[12, -188], [30, -206], [48, -188]], { f: GOLD.g, rund: 2, glanz: 0.7 });
  fluegelsonne(h, 30, -120, 42, st);
  krug(h, 146, 4, 11, 34, 50);
  krug(h, -150, 4, 9, 26, 51, OCKER);
  sandfuss(h, -150, 150, 52);
  return h;
}

/** Sonnentempel: offener Hof mit Obelisk, dessen Spitze das Tageslicht speichert. */
export function sonnentempel(): Haus {
  const h = new Haus(370, 420), st = stoff(5);
  for (const q of [-1, 1]) block(h, { x0: q > 0 ? 92 : -160, x1: q > 0 ? 160 : -92, oben: -116, st, seed: 10 + q, dunkel: 0.05 });
  for (const q of [-1, 1] as const) koenigsbild(h, q * 126, -14, 88, q > 0 ? -1 : 1, true, st.mauer.g);
  h.form([[-90, 3], [-90, -96], [90, -96], [90, 3]], { f: stimme(st.mauer, -0.85), rund: 4, lk: 0.55, ao: 0.4, aoR: 7 }).leuchte((x, y) => { const k = klemme(1 - Math.hypot(x / 90, (y + 40) / 80)) * 0.7; return [FENSTERLICHT[0] * k, FENSTERLICHT[1] * k * 0.8, FENSTERLICHT[2] * k * 0.6]; });
  for (const x of [-80, -50, 50, 80]) saeule(h, { x, y0: 2, y1: -96, d: 7, stoff: st, seed: 20 + x });
  boeschung(h, { x0: -92, x1: 92, oben: -106, unten: -95, stoff: st, seed: 24, stab: false });
  hohlkehle(h, { x0: -92, x1: 92, y: -106, h: 13, stoff: st });
  durchgang(h, 0, 20, 84, 1);
  // Stufensockel und Obelisk
  for (const [w, y] of [[52, -122], [40, -138], [30, -154]] as const) boeschung(h, { x0: -w, x1: w, oben: y - 14, unten: y, stoff: st, seed: 30 + w, anlauf: 3 });
  h.form([[-17, -168], [-11, -352], [11, -352], [17, -168]], { f: (x, y) => stimme(stoff(4).mauer, (fbm(x / 8, y / 20, 3, 4) - 0.5) * 1.3 + 0.15), rund: 4, ao: 0.6, aoR: 5 });
  schrift(h, 0, -338, 11, 5.6, 5, OCKER.h);
  h.form([[-12, -352], [0, -388], [12, -352]], { f: GOLD.h, rund: 2.4, glanz: 0.9, ao: 0.4, aoR: 3 }).leuchte([1, 0.78, 0.34], 1);
  for (let i = 0; i < 12; i++) { const w = i * 0.5236, a = 26, e = i % 2 ? 44 : 34; h.form(glied([[Math.cos(w) * a, -372 + Math.sin(w) * a, 1.6], [Math.cos(w) * e, -372 + Math.sin(w) * e, 0.3]]), { f: GOLD.g, rund: 1.4, glanz: 0.8 }).leuchte([0.9, 0.6, 0.2], 0.8); }
  h.licht(0, -370, 190, 1.4, 'sonne', [1, 0.78, 0.36]);
  for (const q of [-1, 1]) { balken(h, [q * 30, 3, q * 30, -40], 2.4, 60 + q, PALMHOLZ); h.form(kurve([[q * 30 - 10, -40, 1], [q * 30 + 10, -40, 1], [q * 30 + 5, -32], [q * 30 - 5, -32]], true, 4), { f: GOLD.g, rund: 3, glanz: 0.7 }); h.form(kurve([[q * 30 - 7, -40, 1], [q * 30 - 4, -50], [q * 30, -61, 1], [q * 30 + 5, -49], [q * 30 + 7, -40, 1]], true, 5), { f: [0.8, 0.36, 0.1], rund: 2 }).leuchte([1, 0.6, 0.2], 1); h.licht(q * 30, -50, 70, 0.7); }
  for (const q of [-1, 1]) banner(h, { x: q * 156, y: -92, w: 9, h: 44, seed: 7 + q, stange: false });
  sandfuss(h, -164, 164, 62);
  return h;
}
