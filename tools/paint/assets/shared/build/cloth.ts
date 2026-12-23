// Tuch des Königshauses: hängendes Banner mit goldener Krone, Wimpel am Mast und die Krone als Zeichen für sich.
// Falten sind Wölbungen, kein gemaltes Licht; der Wind weht nach rechts wie bei Funken und Rauch.
import { fbm, glatt, glied, hash2, kurve, mix3, type Gl, type Pt, type RGB } from '../../../core';
import { BLAU, GOLD, HOLZ, stimme, type Ton } from './materials';
import type { Bau, Zug } from './sheet';

/** Krone mit drei Zacken; (x, y) = Mitte, `s` = halbe Breite. */
export function krone(b: Bau, x: number, y: number, s: number, f: RGB = GOLD.g, glanz = 0.6): void {
  const p: Zug = [[-1, 0.62], [-1.05, -0.42], [-0.52, 0.06], [0, -0.82], [0.52, 0.06], [1.05, -0.42], [1, 0.62]].map(([u, v]) => [x + u * s, y + v * s]);
  b.form(p, { f, rund: Math.max(1, s * 0.22), ao: 0.35, aoR: 1.2, glanz });
  for (const [u, v] of [[-1.05, -0.5], [0, -0.95], [1.05, -0.5]]) b.strich([[x + u * s, y + v * s, s * 0.17], [x + u * s + 0.2, y + v * s, s * 0.17]], stimme(GOLD, 0.6), { glanz });
}

/** Tuchfarbe mit Webspuren, nach unten etwas ausgeblichen. */
const webe = (t: Ton, seed: number, y0: number, h: number) => (x: number, y: number): RGB => stimme(t, (fbm(x / 9 + seed, y / 26, 3, seed) - 0.5) * 1.1 + 0.15 * glatt(0, 1, (y - y0) / h));

export interface Banner { x: number; y: number; w: number; h: number; seed: number; ton?: Ton; wappen?: boolean; stange?: boolean; zipfel?: 'spitz' | 'schwalbe' }

/** Hängendes Banner an der Stange: Mitte x, Oberkante y, halbe Breite w. */
export function banner(b: Bau, o: Banner): void {
  const { x, y, w, h, seed } = o, t = o.ton ?? BLAU, z = (hash2(seed, 1) - 0.5) * 3, tief = o.zipfel === 'schwalbe' ? -h * 0.13 : h * 0.13;
  const p: Pt[] = [[x - w, y, 1], [x + w, y, 1], [x + w * 0.95 + z, y + h * 0.5], [x + w * 1.02 + z, y + h, 1], [x + z * 1.2, y + h + tief, 1], [x - w * 0.98 + z, y + h, 1], [x - w * 0.96 + z * 0.6, y + h * 0.5]];
  b.form(kurve(p, true, 6), { f: webe(t, seed, y, h), rund: 4, ao: 0.5, aoR: 4, win: 1.55 });
  for (const [u, k, d] of [[-0.62, 0.6, 2], [-0.18, -0.6, 2.4], [0.24, 0.6, 2.2], [0.68, -0.5, 2]] as const) b.wulst(glied([[x + u * w, y + 1, d * 0.4], [x + u * w + z * 0.5, y + h * 0.5, d], [x + u * w * 1.05 + z, y + h, d * 1.2]], 5), k, 2.2, k * 0.16);
  const saum = (s: number): Gl[] => [[x + s * (w - 1.6), y + 1, 0.95], [x + s * (w * 0.95 - 1.6) + z * 0.8, y + h * 0.5, 0.95], [x + s * (w - 1.6) + z, y + h - 1.4, 0.95], [x + z * 1.2, y + h + tief - 2.2, 0.95]];
  b.strich(saum(-1), GOLD.g, { glanz: 0.5 }).strich(saum(1), GOLD.g, { glanz: 0.5 });
  if (o.wappen !== false) krone(b, x + z * 0.4, y + h * 0.42, w * 0.5);
  if (o.stange !== false) {
    b.form(glied([[x - w - 4, y - 0.6, 1.5], [x + w + 4, y - 0.6, 1.5]]), { f: HOLZ.d, rund: 1.4, ao: 0.5, aoR: 2, win: 0 });
    for (const s of [-1, 1]) b.strich([[x + s * (w + 4), y - 0.6, 2], [x + s * (w + 4.6), y - 0.6, 2]], GOLD.g, { glanz: 0.6 });
  }
}

/** Wimpel am Mast: Fuß (x, y), Masthöhe h, Tuchlänge l. */
export function wimpel(b: Bau, o: { x: number; y: number; h: number; l: number; seed: number; ton?: Ton; tuch?: number; knauf?: RGB }): void {
  const { x, y, h, l, seed } = o, t = o.ton ?? BLAU, hoch = o.tuch ?? l * 0.42, oben = y - h + 2, s = hash2(seed, 2) * 0.8;
  const welle = (u: number) => Math.sin(u * 4.6 + s) * l * 0.055 * (0.3 + u) + u * l * 0.06, rand = (u: number, v: number): Pt => [x + 0.8 + u * l, oben + welle(u) + v * hoch * (1 - 0.72 * u)];
  const p: Pt[] = [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => rand(u, 0)), q: Pt[] = [1, 0.8, 0.6, 0.4, 0.2, 0].map((u) => rand(u, 1));
  b.form(kurve([...p, ...q], true, 4), { f: webe(t, seed, oben, hoch * 3), rund: 2.6, ao: 0.3, aoR: 2, win: 0.05 });
  for (const u of [0.2, 0.5, 0.78]) b.wulst(glied([[...(rand(u, 0).slice(0, 2) as [number, number]), 1.4], [...(rand(u + 0.05, 1).slice(0, 2) as [number, number]), 1.6]], 4), u === 0.5 ? -0.8 : 0.7, 1.8, u === 0.5 ? -0.25 : 0.1);
  b.strich([0, 0.25, 0.5, 0.75, 1].map((u): Gl => { const [a, c] = rand(u, 0.93); return [a, c, 0.6]; }), mix3(GOLD.g, t.g, 0.15), { glanz: 0.4 });
  b.form(glied([[x, y, 1.15], [x, y - h, 0.85]]), { f: HOLZ.d, rund: 1, ao: 0.3, aoR: 1.4 });
  b.strich([[x, y - h - 1, 1.7], [x + 0.3, y - h - 1.4, 1.7]], o.knauf ?? GOLD.g, { glanz: 0.7 });
}
