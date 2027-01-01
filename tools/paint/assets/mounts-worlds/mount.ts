// Ein Reittier unter dem König: Das Tier malt sich in drei Lagen, der Reiter samt Umhang, Gesten und Krone kommt unverändert aus der Gruppe `king`.
import { Bild, zufall, type Bewegung } from '../../core';
import type { Tracht } from '../king/attire';
import type { Abb } from '../king/chain';
import { umhang } from '../king/cloak';
import type { Beiwerk } from '../king/figure';
import { beritten as aufTier, rund, type Ritt } from '../king/frames';
import { GESTEN } from '../king/gestures';
import { kopf } from '../king/head';
import { beinAbb, haarAbb, haltung, type Haltung } from '../king/pose';
import { bein, kragen, rock, zuegel, zuegelarm } from '../king/rider';
import type { Ausschnitt, Teil } from '../king/sheet';
import { bemale, type Gemalt } from '../king/strokes';
import { leuchte, type Leuchten } from './glow';
import { Farbblatt } from './tintSheet';

/** Ein Tier in einer Haltung: was hinter dem Reiter liegt, seine Abbildungen für die Pinselstriche und die Haltung für die Zügel. */
export interface Reittier {
  /** Tier mit Zaum, Decke und Sattel. */
  male: (b: Farbblatt, bei: Beiwerk, ohneReiter: boolean) => void;
  abb: Partial<Record<Teil, Abb>>;
  /** Haltung, in der Gebiss und Hals dort liegen, wo dieses Tier sie hat. */
  zuegel: Haltung;
  /** Haltung für den Umhang, wenn er auf diesem Tier anders fällt. */
  mantel?: Haltung;
  /** Was das Tier vor dem Reiter trägt (Schwinge); `los` wie im Beiwerk. */
  bei?: (los: number) => Beiwerk;
  /** Was am Tier leuchtet; `los` wie im Beiwerk. */
  leuchten?: (l: Leuchten, los: number) => void;
}
export type Stall = (h: Haltung) => Reittier;

const reiterAbb = (h: Haltung, bei: Beiwerk): Partial<Record<Teil, Abb>> => ({
  umhang: h.U, bein: beinAbb(h), rock: h.Q, brust: h.T, arm: h.arm.stelle, kopf: haarAbb(h), krone: h.TK, geraet: bei.geraet,
});

/** König ohne Krone auf seinem Tier; Reihenfolge wie beim Standardpferd. */
export function reiter(stall: Stall, h: Haltung, aus: Ausschnitt, bei: Beiwerk, glut: () => Bild, tracht?: Tracht): Gemalt {
  const b = new Farbblatt(aus, tracht), r = zufall(11), t = stall(h), m = t.mantel ?? h, eigen = t.bei?.(bei.los ?? 0);
  t.male(b, bei, false);
  umhang(b, m);
  bein(b, h);
  rock(b, h);
  zuegel(b, t.zuegel, bei.los ?? 0);
  eigen?.hinterArm?.(b);
  bei.hinterArm?.(b);
  if (bei.arm ?? true) zuegelarm(b, h, bei.zuegelhand);
  kragen(b, h, r);
  bei.ueberKragen?.(b);
  kopf(b, h, r);
  bei.vorn?.(b);
  const g = bemale(b, { ...t.abb, ...reiterAbb(h, bei), umhang: m.U, geraet: bei.geraet ?? eigen?.geraet }, true);
  if (t.leuchten) leuchte(b, g, glut, aus, (l) => t.leuchten?.(l, bei.los ?? 0), true);
  return g;
}

/** Alle Bewegungen des Königs auf dem Tier `stall`, Namen und Zeiten wie `figuren/monarch`; `platz` = Raum um den Fußpunkt, wenn das Tier größer ist. */
export const ritt = (stall: Stall, platz: Omit<Ritt, 'malt'> = {}): Ritt => ({ ...platz, malt: (h, aus, bei, glut, tracht) => reiter(stall, h, aus, bei, glut, tracht) });
export const beritten = (r: Ritt): Record<string, Bewegung> => aufTier(r, GESTEN);

/** Sekunden, in denen das reiterlose Tier einmal atmet. */
const RUHE = 3.84;
/** Das Tier ohne Reiter: Es steht und atmet (Gatter). Bis 20 Bilder passen in eine Zeile des Blatts, das spart die Hälfte des Speichers. */
export function reiterlos(stall: Stall, vorn = 104, n = 19, [hinten, oben] = [92, 160]): Record<string, Bewegung> {
  const aus: Ausschnitt = [hinten, oben, vorn, 8];
  return {
    schritt: {
      frames: n, fps: rund(n / RUHE, 100), male: (i) => {
        const h = haltung('stand', i / n), t = stall(h), b = new Farbblatt(aus);
        t.male(b, { los: 1 }, true);
        zuegel(b, t.zuegel, 1);
        const g = bemale(b, t.abb, false);
        let glut: Bild | undefined;
        if (t.leuchten) leuchte(b, g, () => (glut ??= new Bild(g.farbe.w, g.farbe.h)), aus, (l) => t.leuchten?.(l, 1), false);
        return { farbe: g.farbe, normal: g.normal, ...(glut ? { glut } : {}), fx: aus[0], fy: aus[1] };
      },
    },
  };
}
