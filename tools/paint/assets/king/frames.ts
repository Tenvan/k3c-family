// Bewegungen des Königs auf jedem Reittier: Jede Haltung wird einmal gemalt; die Krone ist ein eigenes Bild, Spielerfarben legt das Spiel auf (mask.ts).
import { Bild, type Bewegung, type Ebenen } from '../../core';
import type { Gang } from './body';
import type { Tracht } from './attire';
import type { Abb, P2 } from './chain';
import { maleFigur, maleKrone, type Beiwerk } from './figure';
import type { Geste } from './gesture';
import { GRASEN, grasen } from './graze';
import { wegPunkte } from './legs';
import { FAKTOR, FUSS, JE_UNIT } from './measures';
import { haltung, type Haltung } from './pose';
import type { Ausschnitt, Figurenblatt } from './sheet';
import type { Gemalt } from './strokes';

/** Ein Bild einer Bewegung, bevor es gemalt ist. */
export interface Szene {
  h: Haltung; bei?: Beiwerk;
  /** Malt Selbstleuchtendes ins Glutbild; `imBild` rechnet Einheiten in Bildpunkte um. */
  glut?: (g: Bild, imBild: Abb) => void;
}
/** Malt den König ohne Krone auf seinem Tier; `glut` nimmt auf, was am Tier selbst leuchtet. */
export type Malt = (h: Haltung, aus: Ausschnitt, bei: Beiwerk, glut: () => Bild, tracht?: Tracht) => Gemalt & { reiter?: Haltung };
/** Wer da reitet: wie gemalt wird und wie viel Platz (Bildpunkte) das Tier um den Fußpunkt braucht; was frei bleibt, schneidet der Packer weg. */
export interface Ritt {
  malt: Malt; /** Was der Reiter trägt; ohne Angabe der König des Königswalds. */ tracht?: Tracht; vorn?: number; hinten?: number; oben?: number;
  /** Haltung je Gang, wenn das Tier eigene Beine und einen eigenen Weg hat; `weg` in Bildpunkten je Umlauf. */
  gaenge?: Partial<Record<Gang, { szene: (p: number) => Szene; frames: number; sekunden: number; weg: number }>>;
  /** Haltung des Reiters, wenn er anders sitzt als auf dem Pferd (Merkpunkte). */
  sitz?: (h: Haltung) => Haltung;
}
export const PFERD: Ritt = { malt: (h, aus, bei, _glut, tracht) => maleFigur(h, aus, bei, tracht) };

interface Vorrat { koenig: Ebenen; krone: Ebenen }
/** Fertige Bilder der Bewegung, die gerade gemalt wird; bei der nächsten wird geräumt. */
const lager: { von: unknown; bilder: Map<number, Vorrat> } = { von: null, bilder: new Map() };
/** Rechnet Einheiten in Punkte des Ausschnitts um. */
export const imAusschnitt = (aus: Ausschnitt): Abb => (x, y) => [(x - FUSS[0]) * FAKTOR + aus[0], (y - FUSS[1]) * FAKTOR + aus[1]];

/** So weit sitzt der Reiter auf diesem Tier neben seinem Platz auf dem Pferd. */
const versatz = (r: Ritt, h: Haltung): P2 => {
  const q = r.sitz?.(h) ?? h;
  return [q.hand[0] - h.hand[0], q.hand[1] - h.hand[1]];
};
/** Beiwerk der Gesten, um `d` verschoben: Sie malen für den Sitz auf dem Pferd. */
function versetzt(bei: Beiwerk, [dx, dy]: P2): Beiwerk {
  const auf = (malen?: (b: Figurenblatt) => void) => malen && ((b: Figurenblatt) => {
    const lage = b as { ox: number; oy: number };
    lage.ox -= dx;
    lage.oy -= dy;
    malen(b);
    lage.ox += dx;
    lage.oy += dy;
  });
  const { geraet } = bei;
  return {
    ...bei, zuegelhand: auf(bei.zuegelhand), hinterArm: auf(bei.hinterArm), ueberKragen: auf(bei.ueberKragen), vorn: auf(bei.vorn),
    geraet: geraet && ((x, y) => geraet(x, y).map((v, i) => v + (i ? dy : dx)) as P2),
  };
}

function male(r: Ritt, { h, bei: eigen = {}, glut }: Szene, aus: Ausschnitt): Vorrat {
  const d = versatz(r, h), bei = r.sitz ? versetzt(eigen, d) : eigen, im = imAusschnitt(aus);
  let licht: Bild | undefined;
  const leuchte = () => (licht ??= new Bild(aus[0] + aus[2], aus[1] + aus[3])), g = r.malt(h, aus, bei, leuchte, r.tracht), k = maleKrone(g.reiter ?? h, bei, r.tracht);
  glut?.(leuchte(), (x, y) => im(x + d[0], y + d[1]));
  const koenig: Ebenen = { farbe: g.farbe, normal: g.normal, ...(licht ? { glut: licht } : {}), fx: aus[0], fy: aus[1] };
  return { koenig, krone: { farbe: k.bild.farbe, normal: k.bild.normal, fx: k.aus[0], fy: k.aus[1] } };
}

/** Eine Bewegung und dazu die Krone (`+krone`). */
function mitKrone(r: Ritt, name: string, b: Omit<Bewegung, 'male'>, aus: Ausschnitt, szene: (p: number) => Szene): Record<string, Bewegung> {
  const { punkte: _punkte, ...schlicht } = b, bild = (art: keyof Vorrat) => (i: number, n: number) => {
    if (lager.von !== b) {
      lager.von = b;
      lager.bilder.clear();
    }
    const v = lager.bilder.get(i) ?? male(r, szene(i / n), aus);
    lager.bilder.set(i, v);
    return v[art];
  };
  return { [name]: { ...b, male: bild('koenig') }, [`${name}+krone`]: { ...schlicht, male: bild('krone') } };
}

export const inUnits = ([x, y]: P2): [number, number] => [(x - FUSS[0]) * JE_UNIT, (y - FUSS[1]) * JE_UNIT];
/** Schulter und Gürtel des Reiters: Dort setzt das Spiel den Arm der Gesten an (arms.ts). */
export const oberkoerper = (h: Haltung): Record<string, P2> => ({ schulter: h.T(584, 220), guertel: h.T(584, 330) });
/** Merkpunkte der Gangarten je Bild in Units: die Zügelhand, die das Banner hält (B-1543), dazu der Oberkörper. */
const reiterpunkte = (r: Ritt, szene: (p: number) => Szene): NonNullable<Bewegung['punkte']> => (i, n) => {
  const { h } = szene(i / n), q = r.sitz?.(h) ?? h;
  return Object.fromEntries(Object.entries({ hand: q.hand, ...oberkoerper(q) }).map(([was, p]) => [was, inUnits(p)]));
};
export const rund = (x: number, n: number) => Math.round(x * n) / n;

/** Bilder und Dauer je Gang: Das Spiel wechselt das Tier, nicht den Takt. */
const GAENGE: Record<Gang, [frames: number, sekunden: number]> = { stand: [18, 2.88], schritt: [18, 1.2], trab: [16, 0.64], galopp: [16, 0.56] };
/** Mähne im Galopp: Strähnen lösen sich, eine Welle je Sprung. */
export const galoppflug = (p: number): Beiwerk => ({ flug: 0.5 + 0.1 * Math.sin(2 * Math.PI * (p + 0.2)), wellen: 1 });
/** So viel weiter nach vorn reicht der Hals, wenn er sich zum Grasen senkt. */
const WEIT = 34;
const ausschnitt = (r: Ritt, oben: number, weit = 0): Ausschnitt => [r.hinten ?? 168, Math.max(oben, r.oben ?? 0), (r.vorn ?? 118) + weit, 8];

function gang(r: Ritt, name: Gang): Record<string, Bewegung> {
  const eigen = r.gaenge?.[name], [frames, sekunden] = eigen ? [eigen.frames, eigen.sekunden] : GAENGE[name], punkte = eigen?.weg ?? (name === 'stand' ? 0 : wegPunkte(name));
  const szene = eigen?.szene ?? ((p: number): Szene => ({ h: haltung(name, p), ...(name === 'galopp' ? { bei: galoppflug(p) } : {}) }));
  return mitKrone(r, name, { frames, fps: rund(frames / sekunden, 100), ...(punkte ? { weg: rund((punkte / FAKTOR) * JE_UNIT, 10000) } : {}), punkte: reiterpunkte(r, szene) }, ausschnitt(r, 190), szene);
}
/** Geste aus dem Stand, einmaliger Ablauf mit Merkpunkten je Bild. */
function geste(r: Ritt, name: string, g: Geste): Record<string, Bewegung> {
  const punkte = (i: number, n: number) => {
    const d = r.sitz ? versatz(r, g.szene(i / n).h) : [0, 0];
    return Object.fromEntries(Object.entries(g.punkte(i / n)).map(([was, [x, y]]) => [was, inUnits([x + d[0], y + d[1]])]));
  };
  return mitKrone(r, name, { frames: g.frames, fps: rund(g.frames / g.sekunden, 100), punkte }, ausschnitt(r, 240), g.szene);
}

/** Alle Bewegungen des Königs auf seinem Tier; Namen und Zeiten sind auf jedem gleich. */
export const beritten = (r: Ritt, gesten: Record<string, Geste>): Record<string, Bewegung> => Object.assign(
  {}, ...(Object.keys(GAENGE) as Gang[]).map((g) => gang(r, g)), mitKrone(r, 'grasen', { ...GRASEN, punkte: reiterpunkte(r, grasen) }, ausschnitt(r, 190, WEIT), grasen),
  ...Object.entries(gesten).map(([n, g]) => geste(r, n, g)),
);
