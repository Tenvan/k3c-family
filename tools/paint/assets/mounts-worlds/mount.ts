// Ein Reittier unter dem König: Das Tier malt sich in drei Lagen, der Reiter samt Umhang, Gesten und Krone kommt unverändert aus der Gruppe `king`.
import { glutbild, zufall, type Bewegung, type Ebenen } from '../../core';
import { schildheben } from '../king/block';
import { zauber } from '../king/cast';
import type { Abb } from '../king/chain';
import { umhang } from '../king/cloak';
import { maleKrone, type Beiwerk } from '../king/figure';
import type { Szene } from '../king/frames';
import type { Geste } from '../king/gesture';
import { kopf } from '../king/head';
import { wegPunkte } from '../king/legs';
import { FAKTOR, FUSS, JE_UNIT } from '../king/measures';
import { beinAbb, haarAbb, haltung, type Haltung } from '../king/pose';
import { bein, kragen, rock, zuegel, zuegelarm } from '../king/rider';
import type { Ausschnitt, Teil } from '../king/sheet';
import { bemale, type Gemalt } from '../king/strokes';
import { hieb } from '../king/swing';
import type { Gang } from '../king/body';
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
}
export type Stall = (h: Haltung) => Reittier;

const reiterAbb = (h: Haltung, bei: Beiwerk): Partial<Record<Teil, Abb>> => ({
  umhang: h.U, bein: beinAbb(h), rock: h.Q, brust: h.T, arm: h.arm.stelle, kopf: haarAbb(h), krone: h.TK, geraet: bei.geraet,
});

/** König ohne Krone auf seinem Tier; Reihenfolge wie beim Standardpferd. */
export function reiter(stall: Stall, h: Haltung, aus: Ausschnitt, bei: Beiwerk): Gemalt {
  const b = new Farbblatt(aus), r = zufall(11), t = stall(h), m = t.mantel ?? h;
  t.male(b, bei, false);
  umhang(b, m);
  bein(b, h);
  rock(b, h);
  zuegel(b, t.zuegel, bei.los ?? 0);
  bei.hinterArm?.(b);
  if (bei.arm ?? true) zuegelarm(b, h, bei.zuegelhand);
  kragen(b, h, r);
  bei.ueberKragen?.(b);
  kopf(b, h, r);
  bei.vorn?.(b);
  return bemale(b, { ...t.abb, ...reiterAbb(h, bei), umhang: m.U }, true);
}

interface Vorrat { koenig: Ebenen; spieler2: Ebenen; krone: Ebenen }
/** Bilder der Bewegung, die gerade gemalt wird; bei der nächsten wird geräumt. */
const lager: { name: string; bilder: Map<number, Vorrat> } = { name: '', bilder: new Map() };

function male(stall: Stall, { h, bei = {}, glut }: Szene, aus: Ausschnitt): Vorrat {
  const g = reiter(stall, h, aus, bei), k = maleKrone(h, bei), koenig: Ebenen = { farbe: g.farben[0], normal: g.normal, fx: aus[0], fy: aus[1] };
  glut?.(glutbild(koenig), (x, y) => [(x - FUSS[0]) * FAKTOR + aus[0], (y - FUSS[1]) * FAKTOR + aus[1]]);
  return { koenig, spieler2: { ...koenig, farbe: g.farben[1] }, krone: { farbe: k.bild.farben[0], normal: k.bild.normal, fx: k.aus[0], fy: k.aus[1] } };
}
function hole(name: string, i: number, neu: () => Vorrat): Vorrat {
  if (lager.name !== name) {
    lager.name = name;
    lager.bilder.clear();
  }
  const v = lager.bilder.get(i) ?? neu();
  lager.bilder.set(i, v);
  return v;
}

/** Bewegung mit Krone (`+krone`) und Spieler 2 (`@spieler2`). */
function fassungen(stall: Stall, wer: string, name: string, b: Omit<Bewegung, 'male'>, aus: Ausschnitt, szene: (p: number) => Szene): Record<string, Bewegung> {
  const bild = (art: keyof Vorrat) => (i: number, n: number) => hole(`${wer}/${name}`, i, () => male(stall, szene(i / n), aus))[art], { punkte: _punkte, ...schlicht } = b;
  return { [name]: { ...b, male: bild('koenig') }, [`${name}+krone`]: { ...schlicht, male: bild('krone') }, [`${name}@spieler2`]: { ...b, male: bild('spieler2') } };
}

/** Bilder und Dauer je Gang, wie beim Standardpferd: Das Spiel wechselt das Tier, nicht den Takt. */
const GAENGE: Record<Gang, [frames: number, sekunden: number]> = { stand: [24, 3.84], schritt: [18, 1.2], trab: [16, 0.64], galopp: [16, 0.56] };
const GESTEN: Record<string, Geste> = { zauber, hieb, schild: schildheben };
/** Mähne im Galopp: Strähnen lösen sich, eine Welle je Sprung. */
const galoppflug = (p: number): Beiwerk => ({ flug: 0.5 + 0.1 * Math.sin(2 * Math.PI * (p + 0.2)), wellen: 1 });
const rund = (x: number, n: number) => Math.round(x * n) / n;

/** Platz vor dem Fußpunkt in Bildpunkten, wie beim Standardpferd. */
const VORN = 118;

function gang(stall: Stall, wer: string, vorn: number, name: Gang): Record<string, Bewegung> {
  const [frames, sekunden] = GAENGE[name], weg = name === 'stand' ? {} : { weg: rund((wegPunkte(name) / FAKTOR) * JE_UNIT, 10000) };
  return fassungen(stall, wer, name, { frames, fps: rund(frames / sekunden, 100), ...weg }, [168, 190, vorn, 8], (p) => ({ h: haltung(name, p), ...(name === 'galopp' ? { bei: galoppflug(p) } : {}) }));
}
function geste(stall: Stall, wer: string, vorn: number, name: string, g: Geste): Record<string, Bewegung> {
  const punkte = (i: number, n: number) => Object.fromEntries(Object.entries(g.punkte(i / n)).map(([was, [x, y]]): [string, [number, number]] => [was, [(x - FUSS[0]) * JE_UNIT, (y - FUSS[1]) * JE_UNIT]]));
  return fassungen(stall, wer, name, { frames: g.frames, fps: rund(g.frames / g.sekunden, 100), punkte }, [168, 240, vorn, 8], g.szene);
}

/** Alle Bewegungen des Königs auf dem Tier `stall`, Namen und Zeiten wie `figuren/monarch`; `vorn` = Platz für Hals und Kopf. */
export const beritten = (stall: Stall, wer: string, vorn = VORN): Record<string, Bewegung> => Object.assign(
  {}, ...(Object.keys(GAENGE) as Gang[]).map((g) => gang(stall, wer, vorn, g)), ...Object.entries(GESTEN).map(([n, g]) => geste(stall, wer, vorn, n, g)),
);

/** Das Tier ohne Reiter: Es steht und atmet (Gatter). 20 Bilder passen in eine Zeile des Blatts, das spart die Hälfte des Speichers. */
export function reiterlos(stall: Stall, vorn = 104): Record<string, Bewegung> {
  const aus: Ausschnitt = [92, 160, vorn, 8], n = 20;
  return {
    schritt: {
      frames: n, fps: rund(n / GAENGE.stand[1], 100), male: (i) => {
        const h = haltung('stand', i / n), t = stall(h), b = new Farbblatt(aus);
        t.male(b, { los: 1 }, true);
        zuegel(b, t.zuegel, 1);
        const g = bemale(b, t.abb, false);
        return { farbe: g.farben[0], normal: g.normal, fx: aus[0], fy: aus[1] };
      },
    },
  };
}
