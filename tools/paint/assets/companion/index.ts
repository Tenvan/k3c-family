// Begleiter der Spieler 3 und 4 (B-1333): ein Blatt für beide, die Umhangfarbe kommt im Spiel dazu.
import { MASSSTAB, type Bewegung, type Stueck } from '../../core';
import { Glut } from '../foes/glow';
import { schiesst } from '../folk/archery';
import { jeUnit, type Feld } from '../folk/figure';
import { gang, lauf, type Schrittmass, sohle, welle } from '../folk/gait';
import { stuetzen, type Stuetze } from '../folk/keys';
import { G, gerippe, mitHand, plus, richtung, STAND, type Gerippe, type Haltung, type P2 } from '../folk/pose';
import { schlaegt } from '../folk/warrior';
import { haemmern } from '../folk/work';
import { gemalt, GROSS, type Geraet } from './squire';

type Glimmen = (l: Glut, g: Gerippe, t: number) => void;
const punkt = ([x, y]: P2): [number, number] => [(x * GROSS) / MASSSTAB, (y * GROSS) / MASSSTAB];

function bewegung(frames: number, fps: number, haltung: (t: number) => Haltung, o: Geraet, feld: Feld, mehr: { weg?: number; glut?: Glimmen } = {}): Bewegung {
  return {
    frames, fps, ...(mehr.weg ? { weg: mehr.weg } : {}),
    male: (i, n) => {
      const h = haltung(i / n), e = gemalt(h, o, feld);
      if (mehr.glut) mehr.glut(new Glut(e, GROSS), gerippe(h), i / n);
      return e;
    },
    ...(mehr.weg ? { punkte: (i: number, n: number) => fuesse(haltung(i / n)) } : {}),
  };
}
const fuesse = (h: Haltung) => ({ nah: punkt(sohle([h.nx, h.ny], h.nd)), fern: punkt(sohle([h.fx, h.fy], h.fd)) });

const E = jeUnit(GROSS), BILDER = 12;
/** Gangart beim Tempo `tempo`; der Begleiter läuft 5,5 und im Sprint 9,9 Units je Sekunde (`data/companion.json`). */
const gangart = (m: Schrittmass, tempo: number, haltung: (t: number, m: Schrittmass) => Haltung): Bewegung =>
  bewegung(BILDER, Math.round((BILDER * tempo * E * 10) / m.weg) / 10, (t) => haltung(t, m), 'keins', [-112, -152, 92, 16], { weg: Math.round((m.weg / E) * 1000) / 1000 });
const GANG: Schrittmass = { weg: 1.6 * E, stand: 0.58, vorn: 176, hub: 24, ab: 48, auf: 18 };
const EILIG: Schrittmass = { weg: 2.6 * E, stand: 0.36, vorn: 158, hub: 84, ab: 62, auf: 10, zug: 0.8 };
const LAUF: Schrittmass = { weg: 3.5 * E, stand: 0.25, vorn: 150, hub: 130, ab: 66, auf: 6, zug: 0.9 };

/** Steht locker, eine Hand am Gürtel, schaut sich um. */
function ruht(t: number): Haltung {
  const a = welle(t, 1, 0.3);
  const h = { ...STAND, nx: -62, fx: 60, hy: 5 - 2 * a, dehn: 1 + 0.008 * a, neig: 1 + 0.5 * a, kopf: 1 + 4 * welle(t, 1, 0.62), heb: 2 * a, hx: 4 * welle(t, 1, 0.8), fo: 10 + 2 * a, fu: 20, weh: 2 + 4 * welle(t, 1, 0.5), schw: welle(t, 1, 0.45) };
  return mitHand(h, (g) => g.rumpf(474, 536 - 2 * a));
}

/** Benommen: taumelt um die Füße, der Kopf hängt und kreist. */
function taumelt(t: number): Haltung {
  const s = welle(t), c = welle(t, 1, 0.25);
  return { ...STAND, nx: -92, fx: 88, hx: 16 * s, hy: 34 - 6 * welle(t, 2, 0.1), neig: 13 + 9 * s, rund: 14, kopf: 26 + 9 * c, becken: 4, no: 14 + 10 * c, nu: 14, fo: 22 - 9 * c, fu: 16, weh: 8 * c, schw: 4 * s };
}
/** Drei Sterne kreisen über dem Kopf. */
function sterne(l: Glut, g: Gerippe, t: number): void {
  const [x, y] = g.kopf(440, 20);
  for (let i = 0; i < 3; i++) {
    const w = (t + i / 3) * Math.PI * 2, p: P2 = [x + Math.cos(w) * 122, y - 104 + Math.sin(w) * 28], k = 0.7 + 0.3 * Math.sin(w), r = 32 * k;
    for (const [dx, dy] of [[1, 0], [0, 1]] as const) l.zug([[p[0] - dx * r, p[1] - dy * r, 1], [p[0], p[1], 9 * k], [p[0] + dx * r, p[1] + dy * r, 1]], () => [[1, 0.84, 0.42], 0.95 * k]);
    l.schein(p, 62, [1, 0.72, 0.3], 0.4 * k, 2.2);
  }
}

const offen = (o: Partial<Haltung>): Haltung => ({ ...STAND, nx: -78, fx: 74, hy: 8, fsx: 150, fsy: -540, ...o } as Haltung);
const BEREIT = mitHand(offen({}), [30, -500]);
const SEGEN: Stuetze[] = [
  [0, BEREIT],
  [0.22, mitHand(offen({ hy: 24, neig: 9, rund: 7, kopf: 12, fsx: 142, fsy: -600, weh: 5 }), [104, -580])],
  [0.42, mitHand(offen({ hy: -2, neig: -6, rund: -4, kopf: -9, dehn: 1.02, heb: 12, fsx: 236, fsy: -880, weh: -12 }), [96, -916]), 'wucht'],
  [0.72, mitHand(offen({ hy: 0, neig: -5, rund: -4, kopf: -8, dehn: 1.02, heb: 11, fsx: 230, fsy: -872, weh: -5 }), [92, -906]), 'aus'],
  [1, BEREIT],
];
const segnet = (t: number): Haltung => stuetzen(SEGEN, t);
/** Warmes grünes Licht zwischen den Händen, wie beim Heilplatz. */
function licht(l: Glut, g: Gerippe, t: number): void {
  const k = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.12) / 0.78)))) ** 0.8, n = g.nahArm.hand, m: P2 = [(n[0] + g.h.fsx) / 2, (n[1] + g.h.fsy) / 2 - 34];
  if (k < 0.02) return;
  l.schein(m, 190 * (0.6 + 0.4 * k), [0.42, 1, 0.5], 0.5 * k, 2).schein(m, 60, [0.86, 1, 0.7], 0.9 * k, 1.4);
  for (let i = 0; i < 7; i++) {
    const w = i * 0.9 + t * 5, p = plus(m, richtung((w * 180) / Math.PI, 46 + 100 * ((t * 1.7 + i / 7) % 1)));
    l.zug(G([[p[0], p[1] + 9, 1], [p[0], p[1], 5], [p[0], p[1] - 11, 1]], (x, y) => [x, y]), () => [[0.7, 1, 0.6], 0.8 * k]);
  }
}

const begleiter: Stueck = {
  id: 'figuren/begleiter',
  bewegungen: {
    idle: bewegung(20, 8, ruht, 'keins', [-92, -148, 76, 16]),
    gang: gangart(GANG, 2.75, (t, m) => gang(t, m, { tief: 8, wippe: 8, arme: 22 })),
    eilig: gangart(EILIG, 5.5, (t, m) => lauf(t, m, { tief: 14, neig: 9, arme: 36, beuge: 74, weh: -14 + 8 * welle(t, 2, 0.4) })),
    lauf: gangart(LAUF, 9.9, (t, m) => lauf(t, m, { tief: 16, neig: 19, arme: 56, weh: -30 + 9 * welle(t, 2, 0.5) })),
    schlag: bewegung(16, 24, schlaegt, 'schwert', [-116, -184, 126, 16]),
    schuss: bewegung(18, 24, schiesst, 'bogen', [-104, -160, 104, 16]),
    heilen: bewegung(20, 18, segnet, 'segen', [-100, -170, 96, 16], { glut: licht }),
    bauen: bewegung(14, 18, haemmern, 'hammer', [-104, -160, 106, 16]),
    benommen: bewegung(16, 14, taumelt, 'keins', [-96, -160, 96, 16], { glut: sterne }),
  },
};

export const stuecke: Stueck[] = [begleiter];
