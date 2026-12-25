// Bausteine der Häuser am Nil: Lehmblock mit Brüstung, Säulenhalle, Kornkuppel, Windfang, Gitterfenster, Krüge und die Zier je Stufe.
import { fbm, glied, kurve, mix3, zufall, type RGB } from '../../core';
import { DUNKEL, FENSTERLICHT, HOLZ_FRISCH, SEIL, stimme, type Stoff, type Ton } from '../shared/build/materials';
import { tuer } from '../shared/build/openings';
import type { Haus } from '../houses/sheet';
import { balken } from '../houses/timber';
import { kristalle, wimpel } from '../houses/trims';
import { farbband, saeule } from './columns';
import { balkenkoepfe, boeschung, hohlkehle, rundzinnen } from './parts';
import { LAPIS, OCKERROT, PALMBLATT, PALMHOLZ, SCHILFROHR, STUFEN_NIL, ton, type Nr } from './stuffs';

export const TON_ROT = ton('#a85f3c', '#5c3020', '#d08c60');
export const stoff = (nr: Nr): Stoff => STUFEN_NIL[nr];
/** Anteil der Ausbaustufe: 0 auf Stufe 1, 1 auf Stufe 5. */
export const anteil = (nr: Nr): number => (nr - 1) / 4;

/** Hausblock mit flachem Dach. `oben` ist die Traufe; darüber sitzen Gesims und Brüstung (`zinnen` = Zahl, 0 = glatte Kante). */
export interface Block { x0: number; x1: number; oben: number; unten?: number; st: Stoff; seed: number; anlauf?: number; zinnen?: number; dunkel?: number; band?: boolean; sims?: number }

export function block(h: Haus, o: Block): void {
  const { x0, x1, oben, st, seed } = o, sims = o.sims ?? 9, z = o.zinnen ?? 0;
  boeschung(h, { x0, x1, oben, unten: o.unten ?? 3, stoff: st, seed, anlauf: o.anlauf ?? 5, dunkel: o.dunkel });
  if (st.nr < 3) {
    balkenkoepfe(h, x0 + 7, x1 - 7, oben + 11, seed + 1, 2.6);
    h.form(kurve([[x0 - 2, oben + 3, 1], [x0 - 3, oben - 3], [(x0 + x1) / 2, oben - 4.6], [x1 + 3, oben - 3], [x1 + 2, oben + 3, 1]], true, 5), { f: (x, y) => stimme(st.mauer, 0.25 + (fbm(x / 8, y / 4, 2, seed) - 0.5)), rund: 3, ao: 0.5, aoR: 4, win: 0 });
    if (z) rundzinnen(h, { x0, x1, y: oben - 2, n: z, h: 10, stoff: st, seed: seed + 2, dunkel: o.dunkel });
    return;
  }
  if (o.band !== false) farbband(h, x0 + 2, x1 - 2, oben + 10, 5, st, seed, o.dunkel);
  hohlkehle(h, { x0, x1, y: oben, h: sims, stoff: st, dunkel: o.dunkel });
  if (z) rundzinnen(h, { x0: x0 - 3, x1: x1 + 3, y: oben - sims - 3, n: z, h: 10, stoff: st, seed: seed + 2, dunkel: o.dunkel, leuchtet: false });
}

/** Offene Halle: dunkler Raum mit Licht, Säulen vorn, darüber Rohrdach oder Gesims. */
export function halle(h: Haus, o: { x0: number; x1: number; dach: number; st: Stoff; seed: number; saeulen: number[]; licht?: number; kopf?: 'dolde' | 'knospe' | 'palme' }): void {
  const { x0, x1, dach, st, seed } = o, k = o.licht ?? 0.4, m = (x0 + x1) / 2, w = (x1 - x0) / 2;
  h.form([[x0 + 3, 2], [x0 + 3, dach], [x1 - 3, dach], [x1 - 3, 2]], { f: (x, y) => mix3(stimme(st.mauer, -0.95), DUNKEL, 0.35 + 0.4 * fbm(x / 30, y / 30, 2, seed)), rund: 3, lk: 0.55, ao: 0.4, aoR: 6 });
  h.leuchte((x, y) => { const v = Math.max(0, 1 - Math.hypot((x - m) / w, (y - dach * 0.45) / (dach * 0.75))) * k * 0.5; return [FENSTERLICHT[0] * v, FENSTERLICHT[1] * v * 0.8, FENSTERLICHT[2] * v * 0.6]; });
  h.dunkle([[x0, dach], [x1, dach], [x1, dach + 16], [x0, dach + 16]], 0.55, 8);
  for (const [i, x] of o.saeulen.entries()) saeule(h, { x, y0: 2, y1: dach + 1, d: st.nr === 1 ? 3.6 : 4.6, stoff: st, seed: seed + 5 + i, kopf: o.kopf ?? 'dolde' });
  rohrdach(h, x0 - 5, x1 + 5, dach, st, seed + 20);
}

/** Flaches Dach: Rohrlagen über Balken, ab Stufe 3 steinerner Sturz mit Hohlkehle. */
export function rohrdach(h: Haus, x0: number, x1: number, y: number, st: Stoff, seed: number): void {
  if (st.nr >= 3) {
    boeschung(h, { x0: x0 + 3, x1: x1 - 3, oben: y - 7, unten: y + 2, stoff: st, seed, stab: false });
    hohlkehle(h, { x0: x0 + 3, x1: x1 - 3, y: y - 7, h: 9, stoff: st });
    return;
  }
  const r = zufall(seed);
  balken(h, [x0, y, x1, y - 1], 3.4, seed, PALMHOLZ);
  h.form([[x0 - 3, y - 3], [x0 - 1, y - 13], [x1 + 1, y - 14], [x1 + 3, y - 3]], { f: (X, Y) => stimme(st.nr === 1 ? PALMBLATT : SCHILFROHR, Math.sin(Y * 1.9 + X * 0.03) * 0.5 + (fbm(X / 12, Y / 2, 2, seed) - 0.5)), rund: 3, ao: 0.6, aoR: 5, win: 0 });
  for (let x = x0; x < x1; x += 2.1) h.strich([[x, y - 5, 1], [x + (r() - 0.5) * 3, y + 1 + r() * 7, 0.35]], stimme(st.nr === 1 ? PALMBLATT : SCHILFROHR, (r() - 0.4) * 1.4), { win: 1.5 });
  for (let x = x0 + 14; x < x1; x += 26) h.strich([[x, y - 13.4, 1], [x + 1, y - 3, 1]], SEIL, { ao: 0.4, aoR: 1 });
}

/** Kleines, hoch sitzendes Fenster mit Steingitter. */
export function gitter(h: Haus, x: number, y: number, w: number, hoch: number, st: Stoff, k = 0.9): void {
  h.form([[x - w - 2.4, y + 2.4], [x - w - 2.4, y - hoch - 2.4], [x + w + 2.4, y - hoch - 2.4], [x + w + 2.4, y + 2.4]], { f: stimme(st.nr < 3 ? PALMHOLZ : st.mauer, 0.35), rund: 1.6, ao: 0.5, aoR: 2.6 });
  h.form([[x - w, y], [x - w, y - hoch], [x + w, y - hoch], [x + w, y]], { f: [0.2, 0.13, 0.08], rund: 1, ao: 0, lk: 0.7 }).leuchte([FENSTERLICHT[0] * k, FENSTERLICHT[1] * k, FENSTERLICHT[2] * k]);
  for (let i = 1; i < Math.round(w * 2 / 4); i++) { const X = x - w + i * 4 * ((w * 2) / (Math.round(w * 2 / 4) * 4)); h.strich([[X, y, 0.75], [X, y - hoch, 0.75]], stimme(st.nr < 3 ? PALMHOLZ : st.mauer, -0.2)); }
  h.strich([[x - w, y - hoch / 2, 0.7], [x + w, y - hoch / 2, 0.7]], stimme(st.nr < 3 ? PALMHOLZ : st.mauer, -0.2));
}

/** Rechteckige Tür mit Rahmen; ab Stufe 3 mit eigener Hohlkehle. */
export function pforte(h: Haus, x: number, w: number, hoch: number, st: Stoff, seed: number): void {
  tuer(h, { x, y: 2, w, h: hoch, art: 'eckig', stoff: st, seed, rahmen: st.nr < 3 ? PALMHOLZ : st.mauer, holz: HOLZ_FRISCH });
  if (st.nr >= 3) hohlkehle(h, { x0: x - w - 4, x1: x + w + 4, y: -hoch - 3, h: 6.5, stoff: st });
}

/** Windfang auf dem Dach: schräges Pultdach mit offener Seite, das den Nordwind ins Haus lenkt. */
export function windfang(h: Haus, x: number, y: number, b: number, hoch: number, st: Stoff, seed: number, q = 1): void {
  boeschung(h, { x0: x - b, x1: x + b, oben: y - hoch * 0.4, unten: y, stoff: st, seed, stab: false });
  h.form([[x - q * b, y - hoch * 0.38], [x + q * b, y - hoch], [x + q * b, y - hoch * 0.38]], { f: stimme(st.mauer, -0.8), rund: 2, lk: 0.5, ao: 0.5, aoR: 4 });
  for (const u of [0.35, 0.7, 1]) h.strich([[x + q * b * (u * 2 - 1), y - hoch * 0.38, 1.1], [x + q * b * (u * 2 - 1), y - hoch * (0.38 + 0.6 * u), 1.1]], stimme(PALMHOLZ, 0.1), { ao: 0.4, aoR: 1.4 });
  h.form(glied([[x - q * (b + 4), y - hoch * 0.36, 2.6], [x + q * (b + 3), y - hoch - 1, 2.8]]), { f: st.nr > 2 ? stimme(st.zier, 0.1) : stimme(SCHILFROHR, 0), glanz: st.zierGlanz, rund: 2.4, ao: 0.5, aoR: 3, win: Math.atan2(-hoch * 0.62, q * b * 2) });
}

/** Kornkuppel: hoher Lehmkegel mit runder Spitze, Rippen als Trittstufen, Luke oben und Klappe am Fuß. */
export function kornkuppel(h: Haus, x: number, halb: number, hoch: number, st: Stoff, seed: number, dunkel = 0): void {
  const k = 1 - dunkel, p = kurve([[x - halb, 3, 1], [x - halb * 0.98, -hoch * 0.38], [x - halb * 0.66, -hoch * 0.78], [x, -hoch], [x + halb * 0.66, -hoch * 0.78], [x + halb * 0.98, -hoch * 0.38], [x + halb, 3, 1]], true, 8), breite = (y: number) => halb * Math.sqrt(Math.max(0, 1 - Math.max(0, (-y / hoch - 0.12) / 0.88) ** 2.1));
  h.form(p, { f: (X, Y): RGB => { const c = stimme(st.mauer, (fbm(X / 16, Y / 14, 3, seed) - 0.5) * 1.5 + (fbm(X / 3, Y / 2.6, 2, seed + 4) - 0.5) * 0.5 + (st.nr > 1 && Math.abs(((Y / 9) % 1) + 0.5) < 0.09 ? -0.5 : 0)); return [c[0] * k, c[1] * k, c[2] * k]; }, rund: halb * 0.8, ao: 0.6, aoR: 7, win: 0 });
  if (st.nr > 2) for (const v of [0.3, 0.62]) { const y = -hoch * v, w = breite(y) * 0.97; h.form(glied([[x - w, y, 2.2], [x, y + 2.6, 2.4], [x + w, y, 2.2]]), { f: stimme(st.zier, 0.1), rund: 2, glanz: st.zierGlanz, ao: 0.5, aoR: 2.4, win: 0 }); }
  for (let i = 0; i < 5; i++) { const y = -hoch * (0.2 + i * 0.14); h.form(glied([[x + breite(y) * 0.3, y, 1.7], [x + breite(y) * 0.52, y + 0.6, 1.7]]), { f: stimme(PALMHOLZ, 0.2), rund: 1.6, ao: 0.7, aoR: 3 }); }
  h.form([[x - 6, -hoch * 0.62 + 7], [x - 5, -hoch * 0.62 - 6], [x + 5, -hoch * 0.62 - 6], [x + 6, -hoch * 0.62 + 7]], { f: DUNKEL, rund: 1.6, ao: 0.4, aoR: 2, lk: 0.5 });
  h.form(kurve([[x - 4, -hoch + 3], [x, -hoch - 5], [x + 4, -hoch + 3]], true, 4), { f: st.nr > 2 ? stimme(st.zier, 0.35) : stimme(st.mauer, 0.4), glanz: st.zierGlanz, rund: 2.6, ao: 0.4, aoR: 2 });
}

/** Tonkrug mit spitzem Fuß, oft bemalt; `b` = halbe Breite. */
export function krug(h: Haus, x: number, y: number, b: number, hoch: number, seed: number, t: Ton = TON_ROT, bemalt = true): void {
  h.form(kurve([[x - b * 0.34, y, 1], [x - b * 0.86, y - hoch * 0.34], [x - b, y - hoch * 0.62], [x - b * 0.42, y - hoch * 0.84], [x - b * 0.5, y - hoch, 1], [x + b * 0.5, y - hoch, 1], [x + b * 0.42, y - hoch * 0.84], [x + b, y - hoch * 0.62], [x + b * 0.86, y - hoch * 0.34], [x + b * 0.34, y, 1]], true, 6), { f: (X, Y) => stimme(t, (fbm(X / 4, Y / 5, 2, seed) - 0.5) * 1.2), rund: b * 0.8, ao: 0.6, aoR: 4, glanz: 0.2 });
  if (bemalt) for (const [v, f] of [[0.66, LAPIS.g], [0.58, OCKERROT.d]] as const) h.strich([[x - b * 0.94, y - hoch * v, 0.8], [x, y - hoch * v + 1.4, 0.9], [x + b * 0.94, y - hoch * v, 0.8]], f);
  h.form(glied([[x - b * 0.54, y - hoch, 1.2], [x + b * 0.54, y - hoch, 1.2]]), { f: stimme(t, 0.4), rund: 1, ao: 0.3, aoR: 1.4 });
}

/** Korb aus Rohr, gefüllt mit `inhalt`. */
export function korb(h: Haus, x: number, y: number, b: number, hoch: number, seed: number, inhalt: Ton): void {
  const r = zufall(seed);
  for (let i = 0; i < 14; i++) { const u = r() * 2 - 1; h.form(kurve([[x + u * b * 0.8 - 2.4, y - hoch], [x + u * b * 0.8, y - hoch - 3 - (1 - Math.abs(u)) * 4], [x + u * b * 0.8 + 2.4, y - hoch], [x + u * b * 0.8, y - hoch + 2]], true, 4), { f: stimme(inhalt, r() - 0.4), rund: 1.8, ao: 0.4, aoR: 1.6 }); }
  h.form(kurve([[x - b * 0.8, y, 1], [x - b, y - hoch, 1], [x + b, y - hoch, 1], [x + b * 0.8, y, 1]], true, 4), { f: (X, Y) => stimme(SCHILFROHR, Math.sin(X * 1.3 + Math.floor(Y / 3) * 1.7) * 0.6 - 0.1), rund: 3.4, ao: 0.6, aoR: 4 });
  h.form(glied([[x - b, y - hoch, 1.6], [x, y - hoch + 1.4, 1.7], [x + b, y - hoch, 1.6]]), { f: stimme(SCHILFROHR, 0.4), rund: 1.4, ao: 0.4, aoR: 1.6 });
}

/** Zier der Stufen 4 und 5 auf dem Dach: Wimpel, dann Kristalle. */
export function kroenung(h: Haus, nr: Nr, w: [number, number][], k: [number, number, number][], seed: number): void {
  const st = stoff(nr);
  if (nr >= 4) for (const [i, [x, y]] of w.entries()) wimpel(h, x, y, 34, 26, seed + i, st);
  if (nr === 5) for (const [i, [x, y, g]] of k.entries()) kristalle(h, x, y, g, seed + 5 + i, { n: 4 });
}

/** Leinenbündel und Tücher an einer Wand. */
