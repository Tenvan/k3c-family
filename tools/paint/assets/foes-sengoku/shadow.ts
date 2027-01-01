// Schattenkrieger (0,45 M) und Schattenmeister (0,62 M): ersetzen Wolf und Alpha-Wolf, darum deren Tempo, Weg, Bildzahlen und Treffer. Vermummte Angreifer der Nacht mit violetter Glut und rotem Tuch.
import { hex, klemme, M, MASSSTAB, mix, mix3, type Ebenen, type Gl, type Stueck } from '../../core';
import { wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import { TAU, type P2 } from '../foes/rig';
import { gerippe, waffe } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, VIOLETT, WEISSGLUT } from '../foes/tones';
import { sichel } from '../foes-mine/swoosh';
import { schneidenpunkt } from './gear';
import { KRIEGER, maler, MEISTER, type Art, type Schattengerippe } from './shadowBody';
import { AUGEN } from './shadowHead';
import { beschwoert, HIEB, KLINGE, lauf, MASS, springt, steht, stirbt, type Schattenhaltung } from './shadowMoves';

/** Maßstab des Wolfs: Ohrspitzen bei 774 Einheiten, 1280 Einheiten je Umlauf. */
const HOCH = 774;
const WEG = 1280;
const spitze = (h: Schattenhaltung, t = 1): P2 => schneidenpunkt(waffe(h), h.kwi, KLINGE, t);
/** Der Bogen des Hiebs streift den Boden, taucht aber nicht ein. */
const boden = ([x, y]: P2): P2 => [x, -14 - 70 * Math.log(1 + Math.exp((-14 - y) / 70))];
const spitzeF = (h: Schattenhaltung, t = 1): P2 => schneidenpunkt([h.vx, h.vy], h.kwf, KLINGE, t);

/** Violetter Dunst, der von Schultern und Rücken weht; eine Welle je Umlauf. */
function dunst(l: Glut, g: Schattengerippe, a: Art, k: number): void {
  const n = a.meister ? 9 : 5;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), [x, y] = g.brust(-60 + 20 * Math.sin(i * 2.4), -90 + 250 * u), s = Math.sin(TAU * (g.ph + i * 0.37)), L = (a.meister ? 190 : 130) + 50 * s, z = Math.min(1, Math.max(0, g.h.schw / 40));
    l.zug([[x, y, 9], [x - L * (0.25 + 0.35 * z), y - 40 * (1 - z) - 12 * s, 18], [x - L * (0.45 + 0.5 * z), y - 90 * (1 - z) - 14 + 12 * s, 13], [x - L * (0.5 + 0.7 * z), y - 150 * (1 - z) - 30, 2]], (t, rand) => [mix3(MAGENTA, VIOLETT, t), (a.meister ? 0.34 : 0.24) * k * (1 - rand) * (1 - t) * (0.65 + 0.35 * s)]);
  }
}

/** Glühende Schneide des Meisters. */
function schneide(l: Glut, p: (t: number) => P2, k: number): void {
  const bahn = (a: number, b: number): Gl[] => [0.16, 0.45, 0.75, 1].map((t, i) => [...p(t), mix(a, b, i / 3)]);
  l.zug(bahn(16, 10), (_t, rand) => [VIOLETT, 0.35 * k * (1 - rand) ** 1.3]).zug(bahn(3.5, 2), (_t, rand) => [mix3(WEISSGLUT, MAGENTA, 0.4 + 0.5 * rand), 0.6 * k]);
}

const wesen = (a: Art, hoehe: number, dichte: number): Wesen<Schattengerippe> => ({
  faktor: ((hoehe * M) / HOCH) * (dichte / MASSSTAB), masstab: dichte, fein: 4, feld: a.meister ? [-760, -1180, 940, 50] : [-760, -1020, 660, 50], male: maler(a),
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 90, y + 490];
  },
  leuchte: (l, g, wach) => {
    for (const q of AUGEN) l.auge({ ort: g.kopf(q.u, q.v), win: (g.h.kw * Math.PI) / 180 + 0.2, l: q.l * (a.meister ? 1.1 : 1), b: 6.5, k: wach * 1.1 });
    dunst(l, g, a, wach);
    const z = g.h.zeichen;
    if (a.meister) for (const p of [spitze, spitzeF]) schneide(l, (t) => p(g.h, t), wach * (0.6 + 0.5 * z));
    else if (z > 0.1) schneide(l, (t) => spitze(g.h, t), z * wach);
    if (z > 0.1) l.schein([g.h.vx, g.h.vy], 210, MAGENTA, 0.4 * z * wach).schein([g.h.vx, g.h.vy], 70, WEISSGLUT, 0.5 * z * wach);
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(AUGEN[0].u, AUGEN[0].v) }),
});

/** Schattenrauch steigt beim Handzeichen rings um die Füße auf und zieht über den Kopf. */
function rauch(e: Ebenen, f: number, p: number, a: Art): void {
  const n = a.meister ? 40 : 30;
  for (let i = 0; i < n; i++) {
    const geburt = 0.14 + (i / n) * 0.5, t = (p - geburt) / 0.3;
    if (t <= 0 || t >= 1) continue;
    const w = i * 2.4, x = -60 + Math.cos(w) * (230 - 110 * t) + 40 * Math.sin(t * 5 + i), y = -40 - (a.meister ? 860 : 780) * t ** 0.85;
    wolke(e, f, { ort: [x, y], r: 58 + 84 * t, tief: hex('#1a0f2a'), hell: mix3(hex('#5d3f8e'), hex('#b25ad0'), (i % 4) / 4), deck: 0.72 * Math.sin(Math.PI * t) ** 0.6, seed: i + 1, dreh: i + t });
  }
}

const koerper = (g: Schattengerippe): P2[] => [g.hals, g.kopf(20, 0), g.brust(0, -50), g.brust(-40, 60), g.brust(40, 60), g.becken(0, 0), g.beinN.knie, g.beinF.knie, g.armN.ellbogen];

/** Die Spitze der zweiten Klinge fährt beim Umgreifen nicht in den Boden. */
function ueberBoden(h: Schattenhaltung): Schattenhaltung {
  const c = klemme((-24 - h.vy) / KLINGE, -1, 1), w = (h.kwf * Math.PI) / 180;
  return Math.cos(w) <= c ? h : { ...h, kwf: (Math.sign(Math.sin(w) || 1) * Math.acos(c) * 180) / Math.PI };
}
/** Der Meister steht aufrechter und stützt sich nie auf die Hand: Sie führt die zweite Klinge. */
const alsMeister = (h: Schattenhaltung): Schattenhaltung => {
  const g = { ...h, hy: h.hy * 1.1, bw: h.bw > 0 ? h.bw * 0.72 : h.bw, kw: h.kw };
  return ueberBoden(h.zeichen > 0.02 || h.keule < 0.5 ? g : { ...g, vx: Math.max(h.vx, h.vy > -200 ? 330 : -400), vy: Math.min(h.vy, -310) });
};

function schattenstueck(id: string, a: Art, hoehe: number, dichte: number): Stueck {
  const w = wesen(a, hoehe, dichte), weg = (WEG * w.faktor) / dichte, um = (h: Schattenhaltung) => (a.meister ? alsMeister(h) : h), zu = (h: (i: number) => Schattenhaltung, n: number) => (i: number): Schattengerippe => ({ ...gerippe(um(h(i)), MASS), ph: i / n });
  const hieb = (i: number, arm: (h: Schattenhaltung, t?: number) => P2) => (q: number): [P2, P2] => {
    const h = um(springt(i - q));
    return [boden(arm(h, 0.32)), boden(arm(h))];
  };
  return {
    id, masstab: dichte,
    bewegungen: {
      idle: bewegung(w, { frames: 12, fps: 5.5, gerippe: zu((i) => steht(i / 12), 12) }),
      lauf: bewegung(w, { frames: 14, fps: (14 * 5) / weg, weg, gerippe: zu((i) => lauf(i / 14, WEG), 14), feld: a.meister ? [-900, -1120, 660, 50] : [-900, -900, 660, 50] }),
      angriff: bewegung(w, {
        frames: 16, fps: 16, gerippe: zu(springt, 16), feld: [-820, -1380, 1100, 50],
        danach: (e, l, _g, i) => {
          const farbe = mix3(VIOLETT, hex('#ffd6f6'), 0.5);
          if (i === HIEB) sichel(e, l, { bahn: hieb(i, spitze), lang: 1.1, k: 1, glut: 0.6, farbe, hinter: true });
          if (i === HIEB + 1) sichel(e, l, { bahn: hieb(i, spitze), lang: 1.2, k: 0.45, glut: 0.35, farbe, hinter: true });
          if (a.meister && i === HIEB) sichel(e, l, { bahn: hieb(i, spitzeF), lang: 1, k: 0.7, glut: 0.5, farbe, hinter: true });
        },
      }),
      heulen: bewegung(w, { frames: 16, fps: 5.6, gerippe: zu((i) => beschwoert(i / 16), 8), feld: [-760, -1240, 940, 50], danach: (e, _l, _g, i) => rauch(e, w.faktor, i / 16, a) }),
      death: tod(w, { frames: 17, fps: 16, gerippe: zu(stirbt, 16), feld: [-900, -1180, 760, 50] }, { treffer: [190, -560], von: 6, bis: 14.5, gross: 860, herz: (g) => g.brust(20, 20), koerper, seed: 14 }),
    },
  };
}

export const schattenkrieger = schattenstueck('gegner/schattenkrieger', KRIEGER, 0.45, MASSSTAB);
export const schattenmeister = schattenstueck('gegner/schattenmeister', MEISTER, 0.62, 36);
