// Der ganze König zu Pferd von hinten nach vorn auf einem Blatt; Gesten hängen ihr Beiwerk an festen Stellen ein.
import { zufall } from '../../core';
import type { Tracht } from './attire';
import type { Abb } from './chain';
import { schabracke, umhang } from './cloak';
import { kopf, krone } from './head';
import { maehne, pferdekopf, rumpf, schweif, zaumzeug } from './horse';
import { ferneBeine, hinterbein, vorderbein } from './horseLegs';
import { FAKTOR, FUSS } from './measures';
import { beinAbb, haarAbb, standbeinAbb, type Haltung } from './pose';
import { bein, kragen, rock, zuegel, zuegelarm } from './rider';
import { Figurenblatt, type Ausschnitt, type Teil } from './sheet';
import { bemale, type Gemalt } from './strokes';

type Malen = (b: Figurenblatt) => void;
/** Was eine Geste dazutut. los 0..1 = Zügel liegen auf dem Hals; arm = Arm am Zügel malen; zuegelhand ersetzt die Faust am Zügel. */
export interface Beiwerk {
  los?: number; arm?: boolean; flug?: number; wellen?: number; zuegelhand?: Malen;
  /** Hinter dem Arm, zwischen Kragen und Kopf, ganz vorn. */
  hinterArm?: Malen; ueberKragen?: Malen; vorn?: Malen;
  /** Abbildung für das Gerät in der Hand (Schwert, Schild). */
  geraet?: Abb;
}

function abbildungen(h: Haltung, bei: Beiwerk): Partial<Record<Teil, Abb>> {
  const steht = standbeinAbb(h);
  return {
    schweif: h.W, rumpf: h.N, pferdekopf: h.K, hinterbeinFern: h.hf?.kette.stelle ?? steht, vorderbeinFern: h.vf?.kette.stelle ?? steht, hinterbein: h.hn.kette.stelle,
    vorderbein: h.vn.kette.stelle, maehne: h.N, schabracke: h.D, sattel: h.R, umhang: h.U, bein: beinAbb(h), rock: h.Q, brust: h.T, arm: h.arm.stelle, kopf: haarAbb(h), krone: h.TK, geraet: bei.geraet,
  };
}

/** König ohne Krone. */
export function maleFigur(h: Haltung, aus: Ausschnitt, bei: Beiwerk = {}, tracht: Tracht = {}): Gemalt {
  const b = new Figurenblatt(aus, tracht), r = zufall(11);
  ferneBeine(b, h);
  schweif(b, h, r);
  rumpf(b, h);
  pferdekopf(b, h);
  hinterbein(b, h.hn, false);
  vorderbein(b, h.vn, false);
  maehne(b, h, r, bei.flug ?? 0, bei.wellen ?? 1);
  zaumzeug(b, h);
  schabracke(b, h);
  umhang(b, h);
  bein(b, h);
  rock(b, h);
  zuegel(b, h, bei.los ?? 0);
  bei.hinterArm?.(b);
  if (bei.arm ?? true) zuegelarm(b, h, bei.zuegelhand);
  kragen(b, h, r);
  bei.ueberKragen?.(b);
  kopf(b, h, r);
  bei.vorn?.(b);
  return bemale(b, abbildungen(h, bei), true);
}

/** Halbe Kantenlänge des Kronenbilds in Bildpunkten. */
const KRONENRAUM = 22;
/** Nur die Krone, mit eigenem Ausschnitt; was vor ihr liegt (Arm, Klinge), schneidet sie aus. */
export function maleKrone(h: Haltung, bei: Beiwerk = {}, tracht: Tracht = {}): { bild: Gemalt; aus: Ausschnitt } {
  const [x, y] = h.TK(598, 40), cx = Math.round((x - FUSS[0]) * FAKTOR), cy = Math.round((y - FUSS[1]) * FAKTOR);
  const aus: Ausschnitt = [KRONENRAUM - cx, KRONENRAUM - cy, KRONENRAUM + cx, KRONENRAUM + cy], b = new Figurenblatt(aus, tracht);
  krone(b, h);
  if (bei.vorn) {
    const davor = new Figurenblatt(aus, tracht);
    bei.vorn(davor);
    for (let i = 0; i < b.a.length; i++) {
      const frei = 1 - davor.a[i];
      b.a[i] *= frei;
      for (let c = 0; c < 3; c++) b.alb[i * 3 + c] *= frei;
    }
  }
  return { bild: bemale(b, { krone: h.TK }, false), aus };
}
