// Splitter-Titan (Miniboss der Kristallhöhle): 1,5 M, schwebt auf einem Zapfen aus Splittern und wirft sie.
import { klemme, M, MASSSTAB, type Stueck } from '../../core';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import type { Feld } from '../foes/stage';
import { einschlag, handbahn, handfunken, lichtstoss, schweif } from './bossEffects';
import { UEBER } from './bossSheet';
import { bewegung, tod, type Boss } from './bossStage';
import { AUGE, HOCH, male, NACHT, WEG } from './titanBody';
import { gleitet, LOS, ruft, RUFBILD, RUFBILDER, steht, stirbt, TODBILDER, TODTAKT, WURFBILD, WURFBILDER, wirft } from './titanMoves';
import { titan, wurfsplitter, type Haltung, type Teil, type Titan } from './titanPose';

const DICHTE = 22.8;
const FAKTOR = ((1.5 * M) / HOCH) * (DICHTE / MASSSTAB);
const FPS = 12;

/** Ausschnitte je Bewegung in Einheiten: links, oben, rechts, unten. Der Test prüft, dass kein Stein den weichen Rand berührt. */
export const FELD: Record<'idle' | 'lauf' | 'angriff' | 'ruf' | 'death', Feld> = {
  idle: [-710, -1668, 690, 36], lauf: [-684, -1738, 806, 36], angriff: [-1060, -1748, 1096, 36], ruf: [-930, -1714, 904, 40], death: [-930, -1606, 826, 36],
};

const boss: Boss<Titan> = {
  faktor: FAKTOR, masstab: DICHTE, fein: UEBER, feld: FELD.idle, male,
  anker: (g): P2 => [g.h.hx, g.h.hy + 812],
  schein: (g) => [{ ort: g.lagen.kern.ort, z: 120, r: 230, k: 0.8 * g.h.glut }, { ort: g.kopf(...AUGE), z: 60, r: 80, k: 0.5 * g.h.glut }, ...(g.h.wurf > 0 ? [{ ort: wurfsplitter(g).ort, z: 90, r: 170, k: 0.6 * g.h.wurf }] : [])],
  leuchte: (l, g, wach) => {
    l.auge({ ort: g.kopf(...AUGE), win: (g.h.kw * Math.PI) / 180, l: 66, b: 10, k: wach * klemme(g.h.glut) * 0.8 });
    if (g.h.wurf > 0) l.schein(wurfsplitter(g).ort, 230, [0.88, 0.31, 0.74], 0.13 * g.h.wurf * wach);
  },
  merk: (g) => ({ auge: g.kopf(...AUGE), kern: g.lagen.kern.ort, hand: g.lagen.handN.ort, wurf: g.h.wurf > 0 ? wurfsplitter(g).ort : g.lagen.handN.ort }),
};
const zu = (h: (i: number) => Haltung) => (i: number) => titan(h(i));

/** Schwungband von der Lage der Hand ein Bild zuvor bis zum Loslassen, kurze Lichtbahn hinter dem Splitter; danach nur noch Funken an der Hand. */
function wurf(l: Glut, i: number): void {
  if (i === WURFBILD) {
    schweif(l, { lang: 1.05, k: 2.6, magenta: 0.7, bahn: handbahn((q) => titan(wirft(i - q)).lagen.handN.ort, 150, 1.05) });
    const { ort, w } = wurfsplitter(titan(wirft(i))), a = ((w + 90) * Math.PI) / 180;
    schweif(l, { lang: 1, k: 1.2, magenta: 1, bahn: (q) => {
      const x = ort[0] - Math.cos(a) * (40 + q * 260), y = ort[1] - Math.sin(a) * (40 + q * 260), b = 62 * (1 - 0.5 * q);
      return [[x + Math.sin(a) * b, y - Math.cos(a) * b], [x - Math.sin(a) * b, y + Math.cos(a) * b]];
    } });
  }
  if (i > WURFBILD) handfunken(l, titan(wirft(i)).lagen.handN.ort, 0.35, i - WURFBILD, 58);
}

function rufwucht(l: Glut, g: Titan, i: number): void {
  lichtstoss(l, g.lagen.kern.ort, 900, (i - RUFBILD + 0.8) / 4, 52);
  lichtstoss(l, g.lagen.kern.ort, 760, (i - RUFBILD - 2.6) / 4, 55);
}

/** Aus diesen Steinen steigt beim Zerfall der Rauch. */
const KOERPER: Teil[] = ['brustN', 'brustF', 'ruecken', 'schulterN', 'schulterF', 'schaedel', 'handN', 'handF', 'zapfen1', 'zapfen2', 'unterarmN', 'unterarmF'];

export const splitterTitan: Stueck = {
  id: 'bosse/splitter-titan', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(boss, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(boss, { frames: 14, fps: FPS, weg: (WEG * FAKTOR) / DICHTE, gerippe: zu((i) => gleitet(i / 14)), feld: FELD.lauf }),
    angriff: bewegung(boss, { frames: WURFBILDER, fps: FPS, gerippe: zu(wirft), feld: FELD.angriff, danach: (_e, l, _g, i) => wurf(l, i) }),
    ruf: bewegung(boss, { frames: RUFBILDER, fps: FPS, gerippe: zu(ruft), feld: FELD.ruf, danach: (_e, l, g, i) => rufwucht(l, g, i) }),
    death: tod(boss, {
      frames: TODBILDER, fps: TODTAKT, gerippe: zu(stirbt), feld: FELD.death,
      danach: (e, l, _g, i) => {
        for (const [x, seed, d] of [[-160, 56, 3.4], [180, 57, 4.4]]) einschlag(e, l, x, (i - LOS - d) / TODTAKT, { gross: 330, hoch: 240, seed, reihe: NACHT });
      },
    }, { treffer: [160, -860], von: 8.6, bis: 12.7, gross: 1100, herz: (g) => g.lagen.kern.ort, koerper: (g) => KOERPER.map((t) => g.lagen[t].ort), seed: 27, glut: () => 1 }),
  },
};
