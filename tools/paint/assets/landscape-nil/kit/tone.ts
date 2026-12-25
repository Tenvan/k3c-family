// Form eines Tonsatzes, wie ihn `data/painted/<welt>.json` je Tageszeit trägt. Die Welten schlagen hier nur Farben vor; das Spiel liest sie erst nach dem Einbau.

/** Farbreihe von dunkel nach hell, Farben durch Leerzeichen getrennt. */
export type Reihe = string;
export type Reihenname = 'cloud' | 'far1' | 'far2' | 'forest1' | 'forest2' | 'depths' | 'leaf' | 'bark' | 'moss' | 'earth' | 'grass' | 'stone' | 'wood' | 'cloth' | 'castle' | 'front';
export type Zeit = 'morning' | 'day' | 'evening' | 'ember' | 'night';

/** Was eine Welt gegenüber dem Wald ändert; fehlende Felder bleiben wie dort. */
export interface Tonsatz {
  sky: [number, string][];
  source?: { r: number; core: number; color: string; halo: string; haloR: number };
  haze: string; hazeLight: string; above: string; below: string; key: string; ray?: string; glint: string; water: string; waterK?: number;
  cloud?: number; fog?: number; keyK?: number; saturation?: number;
  ramps: Partial<Record<Reihenname, Reihe>>;
}

/** Himmel aus gleichmäßig oder von Hand gesetzten Stufen. */
export const himmel = (farben: string, lagen = [0, 0.2, 0.42, 0.58, 0.7, 0.85, 1]): [number, string][] => farben.split(' ').map((f, i) => [lagen[i], f]);
