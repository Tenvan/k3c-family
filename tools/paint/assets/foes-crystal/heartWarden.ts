// Kristallherz-Wächter (Endboss der Kristallhöhle): 2,35 M, steht vor dem Herzen der Höhle und rührt sich nicht vom Fleck, darum gibt es keinen Lauf.
import { klemme, M, MASSSTAB, type Ebenen, type Stueck } from '../../core';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import type { Feld } from '../foes/stage';
import { einschlag, handbahn, lichtstern, lichtstoss, schweif } from './bossEffects';
import { UEBER } from './bossSheet';
import { bewegung, tod, type Boss } from './bossStage';
import { sterbend } from './wardenFall';
import { AUGE, HOCH, male, TIEFSEE } from './wardenBody';
import { KNIET, LIEGT, NIEDER, RUFBILD, RUFBILDER, ruft, SCHLAG, SCHLAGBILDER, schlaegt, steht, TODBILDER, TODTAKT, TURMLIEGT } from './wardenMoves';
import { waechter, type Haltung, type Teil, type Waechter } from './wardenPose';

/** Bildpunkte je Unit: Er ist so groß, dass er gröber gemalt sein muss als die Waldbosse. */
const DICHTE = 19.3;
const FAKTOR = ((2.35 * M) / HOCH) * (DICHTE / MASSSTAB);

/** Ausschnitte je Bewegung in Einheiten: links, oben, rechts, unten. Der Test prüft, dass kein Stein den weichen Rand berührt. */
export const FELD: Record<'idle' | 'angriff' | 'ruf' | 'death', Feld> = {
  idle: [-842, -1950, 994, 42], angriff: [-1072, -1954, 1640, 42], ruf: [-1102, -1892, 1175, 42], death: [-1006, -1886, 1253, 42],
};

const boss: Boss<Waechter> = {
  faktor: FAKTOR, masstab: DICHTE, fein: UEBER, feld: FELD.idle, male,
  anker: (g): P2 => [g.h.hx, g.h.hy + 846],
  schein: (g) => [{ ort: g.lagen.herz.ort, z: 150, r: 270, k: 0.8 * g.h.glut }, { ort: g.kopf(...AUGE), z: 70, r: 100, k: 0.5 * g.h.glut }],
  leuchte: (l, g, wach) => {
    l.auge({ ort: g.kopf(...AUGE), win: ((g.h.kw - 4) * Math.PI) / 180, l: 62, b: 12, k: wach * klemme(g.h.glut) * 0.8 });
    l.schein(g.lagen.herz.ort, 330, [0.88, 0.31, 0.74], 0.22 * g.h.glut * wach);
  },
  merk: (g) => ({ herz: g.lagen.herz.ort, auge: g.kopf(...AUGE), hand: g.lagen.faustF.ort }),
};
const zu = (h: (i: number) => Haltung) => (i: number) => waechter(h(i));

const FPS = 12, RUFTAKT = 11;

/** Schlag: Schwungband in Faustbreite auf der Bahn der Faust, Lichtstern, springende Splitter und Risse im Boden. */
function schlag(e: Ebenen, l: Glut, i: number): void {
  if (i === SCHLAG) schweif(l, { lang: 1, k: 3, magenta: 0.25, bahn: handbahn((q) => waechter(schlaegt(i - q)).lagen.faustF.ort, 185, 1) });
  einschlag(e, l, 1130, (i - SCHLAG + 0.6) / FPS, { gross: 330, hoch: 440, seed: 111, reihe: TIEFSEE, glut: 1 });
  if (i === SCHLAG) lichtstern(l, [1190, -70], 380, 0.75, 118);
}

function rufwucht(e: Ebenen, l: Glut, g: Waechter, i: number): void {
  for (const [ab, r, seed] of [[0.8, 1050, 112], [-1.6, 900, 113]]) lichtstoss(l, g.lagen.herz.ort, r, (i - RUFBILD + ab) / 4, seed);
  einschlag(e, l, 706, (i - NIEDER + 0.6) / RUFTAKT, { gross: 260, hoch: 190, seed: 114, reihe: TIEFSEE });
}

/** Aus diesen Steinen steigt beim Zerfall der Rauch. */
const RAUCHT: Teil[] = ['rumpf', 'becken', 'schulterN', 'schulterF', 'schaedel', 'turm1', 'turm2', 'faustN', 'faustF', 'unterarmN', 'unterarmF', 'wadeN', 'wadeF', 'plV', 'plH'];

export const herzWaechter: Stueck = {
  id: 'bosse/kristallherz-waechter', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(boss, { frames: 12, fps: 5, gerippe: zu((i) => steht(i / 12)) }),
    angriff: bewegung(boss, { frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: FELD.angriff, danach: (e, l, _g, i) => schlag(e, l, i) }),
    ruf: bewegung(boss, { frames: RUFBILDER, fps: RUFTAKT, gerippe: zu(ruft), feld: FELD.ruf, danach: (e, l, g, i) => rufwucht(e, l, g, i) }),
    death: tod(boss, {
      frames: TODBILDER, fps: TODTAKT, gerippe: sterbend, feld: FELD.death,
      danach: (e, l, _g, i) => {
        // Der Turm wirft beim Aufschlag nur Staub: Scherben lägen als Sterne auf seiner hellen Fläche
        for (const [x, ab, gross, seed, splitter] of [[180, KNIET, 260, 115, 16], [460, LIEGT, 460, 116, 16], [700, TURMLIEGT, 380, 117, 0]]) einschlag(e, l, x, (i - ab + 0.4) / TODTAKT, { gross, hoch: 280, seed, reihe: TIEFSEE, splitter });
      },
    }, { treffer: [230, -880], von: 11, bis: 14.7, gross: 1500, herz: (g) => g.lagen.herz.ort, koerper: (g) => RAUCHT.map((t) => g.lagen[t].ort), seed: 28, glut: () => 1 }),
  },
};
