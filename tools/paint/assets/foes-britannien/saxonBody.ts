// Sachsenkrieger: breiter Leib im blauen Wollrock über dem Kettenhemd, Pelzkragen, Wadenwickel. Einheiten: Helmspitze im Stand bei rund 1060.
import { glied, hex, kurve, mix, type Pt } from '../../core';
import type { Fellblatt } from '../foes/fur';
import { F, G, strecke, type P2 } from '../foes/rig';
import { reihe } from '../foes/shag';
import { waffe, type Gerippe, type Waffenhaltung } from '../foes/skeleton';
import { tuch } from '../foes-worlds/tones';
import { aermel, beinkleid, guertel, hand, type Aermel, type Beinkleid, type Handart } from './people';
import { axt, kopf, pelzfarbe, schild } from './saxonGear';
import { seite } from './saxonMoves';
import { BLASS, BLASS_D, EISEN, EISEN_D, LEDER, LEDER_D, MESSING } from './tones';

export type Sachsengerippe = Gerippe<Waffenhaltung>;
const WAID = hex('#3f6a9c'), WAID_D = hex('#16243c'), BORTE = hex('#e0b04a');
const BEIN: Beinkleid = { hose: [hex('#8a6c4c'), hex('#3c2a20')], wickel: [hex('#c9b48c'), hex('#6c5638')], riemen: LEDER_D, schuh: [LEDER, LEDER_D], dick: 1.18, knoechel: 56 };
const ARM: Aermel = { ober: [WAID, WAID_D], unter: [BLASS, BLASS_D], stulpe: [LEDER, LEDER_D], riemen: MESSING, dick: 1.2 };
const FAUST: Handart = { haut: [BLASS, BLASS_D], gross: 1.42 };

/** Rock mit Borte; der Saum schwingt nach. */
function rock(b: Fellblatt, g: Sachsengerippe): void {
  const { becken: P, h } = g, w = (-h.schw * 0.8 * Math.PI) / 180, H = (x: number, l: number): P2 => {
    const [a, c] = P(x, 10);
    return [a + Math.sin(w) * l + x * 0.1 * (l / 150), Math.min(-20, c + Math.cos(w) * l)];
  };
  b.form(kurve([P(-122, -40), H(-132, 70), H(-138, 142), H(-80, 168), H(-20, 158), H(40, 172), H(100, 156), H(138, 140), H(136, 50), P(130, -40)] as Pt[]), { f: tuch(WAID, WAID_D, 24, P(0, 0)), rund: 44, ao: 0.5, win: 1.5 });
  for (const x of [-84, -20, 48, 100]) b.wulst(glied([[...H(x, 30), 9], [...H(x + 6, 150), 16]]), x % 3 ? -0.9 : 0.8, 16, x % 3 ? -0.2 : 0.12);
  b.haar([-136, -80, -20, 40, 100, 138].map((x, i) => [...H(x, [130, 155, 145, 159, 143, 128][i]), 10]), BORTE, BORTE, { nk: 0.5 });
}

/** Kettenhemd unter offenem Wollrock. */
function rumpf(b: Fellblatt, g: Sachsengerippe): void {
  const { brust: B, becken: P } = g, o = B(0, 0);
  b.form(kurve([...F([[30, -126], [116, -108], [152, -30], [142, 90]], B), ...F([[132, -60], [126, 10], [40, 40], [-60, 38], [-120, 6], [-126, -60]], P), ...F([[-128, 70], [-132, -30], [-88, -110]], B)]), {
    f: (x, y) => {
      const u = x - o[0], v = y - o[1], z = Math.floor(v / 13), k = Math.sin((u + (z % 2) * 7) * 0.44) * Math.sin(v * 0.48);
      return [0, 1, 2].map((c) => mix(EISEN_D[c], EISEN[c], 0.42 + 0.45 * k)) as [number, number, number];
    }, rund: 90, ao: 0.5, win: 1.4, glanz: 0.45,
  });
  b.wulst(glied(G([[60, 70, 60], [66, 130, 60]], B)), 0.4, 44, 0.06);
  // Rockhälften über Schulter und Flanke
  b.form(kurve([...F([[-10, -128], [24, -60], [10, 40], [16, 150]], B), ...F([[10, 20], [-60, 30], [-126, 2], [-130, -60]], P), ...F([[-136, 70], [-140, -30], [-92, -116]], B)]), { f: tuch(WAID, WAID_D, 21, o), rund: 60, ao: 0.6, win: 1.4 });
  b.haar(G([[-6, -124, 9], [25, -60, 11], [11, 40, 11], [18, 176, 9]], B), BORTE, BORTE, { nk: 0.6 });
  b.wulst(glied(G([[-60, 40, 10], [-40, 160, 12]], B)), -0.7, 14, -0.18);
}

/** Zotteliger Pelz um die Schultern. */
function pelzkragen(b: Fellblatt, g: Sachsengerippe, vorn: boolean): void {
  const { brust: B, h } = g, n = vorn ? 2 : 1;
  for (let q = 0; q < n; q++) reihe(b, { n: 20, seed: 6 + q + (vorn ? 9 : 0), ort: (t) => B(mix(-150, 142, t), mix(-104, -84, t) - 50 * Math.sin(Math.PI * t) + q * 26 - 10), w: (t) => mix(-58, 46, t) - h.bw * 0.8 - h.weh * 0.5, streu: 30, l: [70, 50], b: 19, f: (k) => pelzfarbe(0.15 + 0.8 * k), lk: 0.95, bieg: 20 });
}

export function male(b: Fellblatt, g: Sachsengerippe): void {
  const { h, brust: B, becken: P } = g, haelt = h.keule > 0.5, zwei = h.zwei > 0.5, wN = strecke(g.armN.ellbogen, g.armN.hand), wF = strecke(g.armF.ellbogen, g.armF.hand), waffen = () => axt(b, waffe(h), h.kwi, seite(h));
  if (!haelt) waffen();
  aermel(b, g.armF, ARM, 0.62, 3);
  if (!zwei) hand(b, g.armF.hand, wF, FAUST, 0.66, false);
  beinkleid(b, g.beinF, BEIN, 0.6, 12);
  schild(b, B, h.weh - h.bw * 0.2);
  rumpf(b, g);
  beinkleid(b, g.beinN, BEIN, 1, 16);
  rock(b, g);
  guertel(b, P, [-128, 130], -32, 24, [LEDER, LEDER_D], MESSING);
  pelzkragen(b, g, false);
  kopf(b, g.kopf, h.maul, h.weh * 0.5 + h.kw * 0.6);
  if (haelt) waffen();
  aermel(b, g.armN, ARM, 1, 4);
  hand(b, g.armN.hand, wN, FAUST, 1, haelt);
  if (zwei) hand(b, g.armF.hand, wF, FAUST, 0.86, true);
  pelzkragen(b, { ...g, brust: (x, y) => B(x * 0.5 - 66, y * 0.6 - 46) }, true);
}
