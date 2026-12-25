// Gemeinsames Werkzeug der eigenen Welten: Kennungen wie im Wald, nur unter „landschaft-<welt>/“, damit der Einbau bloß den Ordner tauscht.
import type { Ebenen, Stueck } from '../../../core';

/** Macht ruhende Stücke einer Welt; Name, Maße und Fußpunkt entsprechen dem Gegenstück in `landscape/`. */
export type Macher = (name: string, male: () => Ebenen, ring?: boolean) => Stueck;

export const macherFuer = (welt: string): Macher => (name, male, ring = false) => ({ id: `landschaft-${welt}/${name}`, ...(ring ? { ring } : {}), bewegungen: { ruhe: { frames: 1, fps: 1, male } } });

/** Durchnummerierte Reihe: `name-1`, `name-2` … */
export const reihe = <T>(ruhend: Macher, name: string, liste: readonly T[], male: (q: T) => Ebenen): Stueck[] => liste.map((q, i) => ruhend(`${name}-${i + 1}`, () => male(q)));

/** Alle Stücke, die eine Landschaft der eigenen Welten mitbringt. Himmels- und Wasserstriche, Sterne, Mond, Nebel und Schatten bleiben gemeinsam. */
export const PFLICHT: string[] = [
  ...nummern('wolke', 6), 'wolke-schleier', 'berge-fern', 'berge-nah', 'burg', 'burg-hain', 'wald-fern', 'wald-nah', ...nummern('stamm-tief', 5), ...nummern('stamm-mitte', 4),
  ...nummern('stamm-vorn', 5), ...nummern('krone', 6), ...nummern('krone-tief', 3), ...nummern('busch', 5), ...nummern('farn', 3), ...nummern('bueschel', 5), ...nummern('fussgras', 3),
  ...nummern('schilf', 4), ...nummern('tanne', 5), ...nummern('laubbaum', 4), ...nummern('laubbaum', 4).map((n) => `${n}-stamm`), ...nummern('jungbaum', 2),
  ...nummern('jungbaum', 2).map((n) => `${n}-stamm`), ...nummern('baumstumpf', 2), ...nummern('fels', 2), 'beerenbusch', 'beerenbusch-beeren', 'blumen', 'blumen-blueten',
  ...nummern('vorn-schilf', 4), ...nummern('vorn-ast', 3), 'wiese', 'ufer', 'grasnarbe',
];

function nummern(name: string, n: number): string[] {
  return Array.from({ length: n }, (_v, i) => `${name}-${i + 1}`);
}
