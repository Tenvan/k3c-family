// Elefant: Der König thront im Tragsitz auf dem Rücken. Reiter, Umhang und Arm sind die des Standardpferds, nur höher; das Tier bringt eigene Reihenfolge mit.
import { mix, weichmaske, zufall, type Bewegung } from '../../core';
import type { Gang } from '../king/body';
import { beinkleid, tuch } from '../king/attire';
import { um, type Abb, type P2 } from '../king/chain';
import { umhang } from '../king/cloak';
import type { Beiwerk } from '../king/figure';
import { rund, type Ritt, type Szene } from '../king/frames';
import { kopf as koenigskopf } from '../king/head';
import { GOLD } from '../king/measures';
import { haarAbb, haltung, type Haltung } from '../king/pose';
import { kragen, rock, zuegel, zuegelarm } from '../king/rider';
import { Figurenblatt, TEILE, type Ausschnitt, type Teil } from '../king/sheet';
import { bemale } from '../king/strokes';
import { hinterbein, rumpf, schwanz, vorderbein } from './elephantBody';
import { auge, kopf, ohr, ruessel, zahn } from './elephantHead';
import { elefant, WEG, type Elefant } from './elephantPose';
import { feld, PFERD } from './fields';
import { glocke, gurte, prunkdecke, sitzHinten, sitzVorn, stirntuch } from './howdah';

/** Malt `davor` und legt das Teil, das schon da war, wieder darüber: So fällt der Umhang außen über die Wand des Sitzes. */
function ueber(b: Figurenblatt, teil: Teil, davor: () => void): void {
  const nr = TEILE.indexOf(teil) + 1, maske = Float32Array.from(b.teile, (t) => (t === nr ? 1 : 0)), weich = weichmaske({ x0: 0, y0: 0, w: b.w, h: b.h, d: maske }, 1.2), felder = [b.nx, b.ny, b.dir, b.gl, b.lk, b.stoff, b.a], alt = felder.map((f) => f.slice()), alb = b.alb.slice(), art = b.stoffart.slice();
  davor();
  for (let i = 0; i < maske.length; i++) {
    const k = weich[i] * maske[i];
    if (k <= 0) continue;
    felder.forEach((f, n) => (f[i] = mix(f[i], alt[n][i], k)));
    for (let c = 0; c < 3; c++) b.alb[i * 3 + c] = mix(b.alb[i * 3 + c], alb[i * 3 + c], k);
    if (k > 0.5) [b.teile[i], b.stoffart[i]] = [nr, art[i]];
  }
}

/** Der Umhang fällt steiler über Lehne und Kruppe. */
const SCHULTER: P2 = [552, 200];
const STEIL = -0.2;
function mantel(h: Haltung): Haltung {
  const s = h.U(...SCHULTER);
  return { ...h, U: (u, v) => um(...h.U(u, v), s, s, STEIL), rU: (u, v) => h.rU(...um(u, v, s, s, -STEIL)) };
}
/** Knie des Königs über dem Sitzrand: Er sitzt im Tragsitz, statt darin zu stecken. */
function knie(b: Figurenblatt, h: Haltung): void {
  const { Q } = h, k = beinkleid(b);
  b.teil('rock').glied([[640, 424, 40], [690, 396, 38], [724, 392, 32]], Q, { f: k.hose, rund: 24, ao: 0.4, win: 0.1 }).glied([[726, 396, 31], [734, 460, 28]], Q, { f: k.schaft, rund: 20, ao: 0.4, win: 1.5 });
  b.flaeche([[590, 372], [650, 362], [700, 366], [716, 390], [704, 424], [640, 452], [580, 440]], Q, { ...tuch(b), rund: 24, ao: 0.4, win: 0.2 });
  b.falte([[610, 392, 6], [660, 384, 9], [700, 384, 7]], Q, 0.6, 10, 0.08).zug([[700, 368, 5], [716, 392, 5], [704, 424, 5]], Q, GOLD, { glanz: 0.5 });
}

/** Das Tier samt Prunk, hinter dem König. */
function tier(b: Figurenblatt, e: Elefant): void {
  schwanz(b, e);
  hinterbein(b, e.hf, false);
  vorderbein(b, e.vf, false);
  zahn(b, e.K, true);
  rumpf(b, e);
  hinterbein(b, e.hn, true);
  vorderbein(b, e.vn, true);
  gurte(b, e);
  prunkdecke(b, e);
  glocke(b, e);
  kopf(b, e);
  ruessel(b, e);
  auge(b, e);
  zahn(b, e.K, false);
  stirntuch(b, e);
  ohr(b, e);
}
/** Strichfeld des Schweifs auf den Rüssel gelegt. */
const amRuessel = (e: Elefant): Abb => {
  const [x0, y0, x1, y1] = PFERD.schweif;
  return (x, y) => e.ruessel((y - y0) / (y1 - y0), ((x - x0) / (x1 - x0)) * 2 - 1);
};

type Abbildungen = Partial<Record<Teil, Abb>>;
/** Malt König ohne Krone und Elefant auf das Blatt; liefert die Abbildungen für die haftenden Striche. */
export function zeichneElefant(b: Figurenblatt, e: Elefant, bei: Beiwerk = {}): Abbildungen {
  const h = e.reiter, r = zufall(11), m = mantel(h);
  tier(b, e);
  sitzHinten(b, e);
  umhang(b, m);
  b.thront = true;
  rock(b, h);
  knie(b, h);
  ueber(b, 'umhang', () => sitzVorn(b, e));
  zuegel(b, h, bei.los ?? 0);
  bei.hinterArm?.(b);
  if (bei.arm ?? true) zuegelarm(b, h, bei.zuegelhand);
  kragen(b, h, r);
  bei.ueberKragen?.(b);
  koenigskopf(b, h, r);
  bei.vorn?.(b);
  return { ...tierAbb(e), umhang: m.U, rock: h.Q, brust: h.T, arm: h.arm.stelle, kopf: haarAbb(h), krone: h.TK, geraet: bei.geraet };
}
/** Abbildungen des Tiers samt Tragsitz. */
function tierAbb(e: Elefant): Abbildungen {
  return {
    schweif: amRuessel(e), rumpf: feld(e.R, 'rumpf', [150, 95, 1000, 730]), pferdekopf: feld(e.K, 'pferdekopf', [880, 50, 1160, 560]), maehne: feld(e.O, 'maehne', [710, 60, 975, 510]),
    hinterbein: feld(e.hn.kette.stelle, 'hinterbein', [170, 320, 420, 1005]), vorderbein: feld(e.vn.kette.stelle, 'vorderbein', [690, 320, 910, 1005]),
    hinterbeinFern: feld(e.hf.kette.stelle, 'hinterbeinFern', [170, 320, 420, 1005]), vorderbeinFern: feld(e.vf.kette.stelle, 'vorderbeinFern', [690, 320, 910, 1005]),
    schabracke: feld(e.R, 'schabracke', [330, 95, 770, 660]), sattel: feld(e.R, 'sattel', [385, -105, 770, 210]),
  };
}

const amTier = (h: Haltung) => elefant(h.gang, h.phase, h);
/** So weht der Umhang im Gang: Der Schritt des Tiers bleibt derselbe, der Wind nicht. */
const WIND: Record<Gang, number> = { stand: 0, schritt: 0, trab: 0.25, galopp: 0.6 };
/** Bilder und Dauer wie beim Pferd (king/frames.ts). */
const TAKT: [Gang, number, number][] = [['schritt', 18, 1.2], ['trab', 16, 0.64], ['galopp', 16, 0.56]];
const gang = (g: Gang) => (p: number): Szene => ({ h: { ...haltung('schritt', p, { koerper: () => ({}), wind: WIND[g], schweif: 0, maehne: 0, hand: (h) => h }), gang: g }, bei: { los: 0.8 } });

/** König ohne Krone im Tragsitz, mit allen Bewegungen; der Gang hat eigene Beine und einen eigenen Weg. */
export const ELEFANTENRITT: Ritt = {
  hinten: 190, vorn: 170, oben: 320, sitz: (h) => amTier(h).reiter,
  gaenge: Object.fromEntries(TAKT.map(([g, frames, sekunden]) => [g, { szene: gang(g), frames, sekunden, weg: WEG[g] }])),
  malt: (h, aus, bei, _glut, tracht) => {
    const b = new Figurenblatt(aus, tracht), e = amTier(h);
    return { ...bemale(b, zeichneElefant(b, e, bei), true), reiter: e.reiter };
  },
};

const ALLEIN: Ausschnitt = [140, 210, 150, 8];
/** Der Elefant mit leerem Tragsitz, stehend (Gatter). */
export const elefantAllein = (n: number, sekunden: number): Record<string, Bewegung> => ({
  schritt: {
    frames: n, fps: rund(n / sekunden, 100), male: (i) => {
      const b = new Figurenblatt(ALLEIN), e = elefant('stand', i / n);
      tier(b, e);
      sitzHinten(b, e);
      sitzVorn(b, e);
      const { farbe, normal } = bemale(b, tierAbb(e), false);
      return { farbe, normal, fx: ALLEIN[0], fy: ALLEIN[1] };
    },
  },
});
