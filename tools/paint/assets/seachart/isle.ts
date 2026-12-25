// Aus einem Bauplan wird ein Inselbild: Szene stellen, von schräg oben rechnen, Pinselstriche legen, Brandung darunter.
import { mix, skaliere, uebermale, type Bild, type Ebenen } from '../../core';
import { Szene, type Stoff } from './mesh';
import { farbbild, sicht, type Fenster, type Sichtbild } from './render';
import { boden, type Hoehe } from './terrain';
import { umspuele } from './water';

/** Bauplan einer Insel; (0, 0) ist ihre Mitte auf dem Wasser. */
export interface Plan { rx: number; rz: number; hoehe: Hoehe; erde: Stoff; stelle: (s: Szene, h: Hoehe) => void; oben: number; keim: number }

/** Übermalung in zwei Lagen: erst Flächen, dann kurze Tupfer; die Form bleibt lesbar. */
export function bestreiche(z: Bild, q: Pick<Sichtbild, 'winkel' | 'w'>, st: number, rest = 0.3): Bild {
  const winkel = (x: number, y: number) => q.winkel[(y | 0) * q.w + (x | 0)], g = { winkel, sperre: true, kr: 0.5 };
  let m = uebermale(z, { ...g, abstand: st * 1.7, l: st * 2.8, b: st * 0.85, dreh: 0.7, seed: 11, deck: 0.62, ton: 0.12, var: 0.14 });
  m = uebermale(m, { ...g, abstand: st * 1.35, l: st * 1.7, b: st * 0.5, dreh: 0.9, seed: 12, deck: 0.6, ton: 0.2, var: 0.16 });
  for (let i = 0; i < m.d.length; i++) m.d[i] = mix(m.d[i], z.d[i], rest);
  return m;
}

const S = 2;

/** Was unter das Land kommt: Brandung im Meer oder, auf Papier, gezeichnete Küste. */
type Umgebung = (land: Bild, q: Sichtbild, f: Fenster, h: Hoehe, keim: number) => void;
const imMeer: Umgebung = (l, q, f, h, keim) => umspuele(l, q, f, h, keim);

/** Malt die Insel in halber Rechengröße: ein Bildpunkt je Einheit. */
export function malePlan(p: Plan, um = imMeer, dichte = 1): Ebenen {
  const s = new Szene(), rand = 46, unten = p.rz * 0.63 + rand, f: Fenster = { x0: -p.rx - rand, y0: -p.oben, b: (p.rx + rand) * 2, h: p.oben + unten, S };
  boden(s, p.hoehe, p.rx + 8, p.rz + 8, p.erde);
  p.stelle(s, p.hoehe);
  const q = sicht(s, f, Math.max(p.rx, p.rz) * 1.5), bild = bestreiche(farbbild(q), q, S * 1.25);
  um(bild, q, f, p.hoehe, p.keim);
  return { farbe: skaliere(bild, (bild.w * dichte) / S, (bild.h * dichte) / S), fx: -f.x0 * dichte, fy: -f.y0 * dichte };
}
