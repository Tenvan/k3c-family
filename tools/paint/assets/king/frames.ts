// Bewegungen des Königs: Jede Haltung wird nur einmal gemalt, daraus entstehen beide Spielerfarben und die Krone.
import { glutbild, type Bewegung, type Bild, type Ebenen } from '../../core';
import type { Abb } from './chain';
import type { Geste } from './gesture';
import { haltung, type Haltung } from './pose';
import type { Gang } from './body';
import { maleFigur, maleKrone, type Beiwerk } from './figure';
import { wegPunkte } from './legs';
import { FAKTOR, FUSS, JE_UNIT } from './measures';
import type { Ausschnitt } from './sheet';

/** Ein Bild einer Bewegung, bevor es gemalt ist. */
export interface Szene {
  h: Haltung; bei?: Beiwerk;
  /** Malt Selbstleuchtendes ins Glutbild; `imBild` rechnet Einheiten in Bildpunkte um. */
  glut?: (g: Bild, imBild: Abb) => void;
}
interface Vorrat { koenig: Ebenen; spieler2: Ebenen; krone: Ebenen }

/** Fertige Bilder der Bewegung, die gerade gemalt wird; bei der nächsten wird geräumt. */
const lager: { name: string; bilder: Map<number, Vorrat> } = { name: '', bilder: new Map() };

function hole(name: string, i: number, szene: () => Szene, aus: Ausschnitt): Vorrat {
  if (lager.name !== name) {
    lager.name = name;
    lager.bilder.clear();
  }
  let v = lager.bilder.get(i);
  if (!v) {
    const { h, bei, glut } = szene(), g = maleFigur(h, aus, bei), k = maleKrone(h, bei), koenig: Ebenen = { farbe: g.farben[0], normal: g.normal, fx: aus[0], fy: aus[1] };
    glut?.(glutbild(koenig), (x, y) => [(x - FUSS[0]) * FAKTOR + aus[0], (y - FUSS[1]) * FAKTOR + aus[1]]);
    v = {
      koenig, spieler2: { ...koenig, farbe: g.farben[1] },
      krone: { farbe: k.bild.farben[0], normal: k.bild.normal, fx: k.aus[0], fy: k.aus[1] },
    };
    lager.bilder.set(i, v);
  }
  return v;
}

/** Eine Bewegung mit ihren drei Fassungen: König, Krone (`+krone`), Spieler 2 (`@spieler2`). */
export function fassungen(name: string, b: Omit<Bewegung, 'male'>, aus: Ausschnitt, szene: (p: number) => Szene): Record<string, Bewegung> {
  const male = (art: keyof Vorrat) => (i: number, n: number) => hole(name, i, () => szene(i / n), aus)[art], { punkte: _punkte, ...schlicht } = b;
  return { [name]: { ...b, male: male('koenig') }, [`${name}+krone`]: { ...schlicht, male: male('krone') }, [`${name}@spieler2`]: { ...b, male: male('spieler2') } };
}

/** Mähne im Galopp: Strähnen lösen sich, eine Welle je Sprung. */
const galoppflug = (p: number): Beiwerk => ({ flug: 0.5 + 0.1 * Math.sin(2 * Math.PI * (p + 0.2)), wellen: 1 });
/** Gang in `frames` Bildern je Umlauf, der in Echtzeit `sekunden` dauert. */
export function gang(name: Gang, frames: number, sekunden: number): Record<string, Bewegung> {
  const weg = name === 'stand' ? {} : { weg: Math.round((wegPunkte(name) / FAKTOR) * JE_UNIT * 10000) / 10000 };
  return fassungen(name, { frames, fps: Math.round((frames / sekunden) * 100) / 100, ...weg }, [168, 190, 118, 8], (p) => ({ h: haltung(name, p), ...(name === 'galopp' ? { bei: galoppflug(p) } : {}) }));
}

/** Geste aus dem Stand, einmaliger Ablauf mit Merkpunkten je Bild. */
export function geste(name: string, g: Geste): Record<string, Bewegung> {
  const punkte = (i: number, n: number) => Object.fromEntries(Object.entries(g.punkte(i / n)).map(([was, [x, y]]): [string, [number, number]] => [was, [(x - FUSS[0]) * JE_UNIT, (y - FUSS[1]) * JE_UNIT]]));
  return fassungen(name, { frames: g.frames, fps: Math.round((g.frames / g.sekunden) * 100) / 100, punkte }, [168, 240, 118, 8], g.szene);
}
