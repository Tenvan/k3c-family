// Rahmen vorn: dunkle Streben, Haken und Ketten hängen herein, unten stehen geborstene Bohlen. Art „vorn“: nur Tonwerte, weich, denn es liegt vor der Schärfe.
import { klemme, weich, zufall, type Ebenen, type Gl, type Stueck } from '../../core';
import { Bau } from '../shared/build/sheet';
import { EISEN, familie, HALB, halbiert } from './common';
import { lore } from './railway';
import { balken, bund, kette, seil, splitter } from './timber';

/** Zu Tonwerten der Art „vorn“, mit leichter Unschärfe und halber Dichte. */
function alsVorn(e: Ebenen): Ebenen {
  const q = weich(e.farbe, 1), z = q.kopie();
  for (let i = 0; i < z.d.length; i += 4) {
    const a = q.d[i + 3], t = klemme((q.d[i] + q.d[i + 1]) * 0.55);
    [z.d[i], z.d[i + 1], z.d[i + 2]] = [Math.min(a, t), 0, 0];
  }
  return halbiert({ farbe: z, fx: e.fx, fy: e.fy });
}

/** Von oben: Fußpunkt an der Oberkante, das Stück reicht darüber hinaus. */
function strebe(): Ebenen {
  const b = new Bau(620, 60, 290);
  balken(b, [-300, -40], [300, 210], 36, { seed: 2001, rund: 0.35 });
  splitter(b, [300, 210], 36, 74, 0.4, { seed: 2003 });
  balken(b, [-60, -50], [310, 40], 25, { seed: 2002, rund: 0.35 });
  seil(b, [-188, 20], [-176, 128], 0, 3.4, [0.2, 0.16, 0.12]);
  b.strich([[-176, 126, 3], [-162, 148, 4], [-176, 164, 4], [-192, 152, 3], [-190, 144, 1.4]] as Gl[], EISEN[2]);
  seil(b, [-40, 70], [176, 178], 62, 3);
  bund(b, [150, 146], 34, 4, 2005);
  return alsVorn(b.fertig());
}
function ketten(): Ebenen {
  const b = new Bau(330, 60, 270);
  balken(b, [-160, -26], [160, -6], 30, { seed: 2011, rund: 0.35 });
  kette(b, -84, 10, 214, 17, 2012);
  b.strich([[-84, 212, 4], [-66, 236, 5], [-84, 256, 5], [-104, 240, 4], [-102, 230, 1.6]] as Gl[], EISEN[2]);
  kette(b, 66, 8, 128, 13, 2013);
  seil(b, [-60, 8], [150, 4], 74, 3);
  return alsVorn(b.fertig());
}

/** Von unten: geborstene Pfähle mit Querholz im Wasser. */
interface Rest { pfaehle: readonly (readonly [x: number, hoch: number, d: number, neig: number])[]; quer: readonly [number, number, number, number]; seed: number }
const ZAUN: Rest =
  { pfaehle: [[-92, 190, 17, -6], [-24, 118, 15, 4], [62, 226, 14, 12]], quer: [-118, -108, 104, -136], seed: 2030 };
function rest(q: Rest): Ebenen {
  const b = new Bau(320, 290, 40), r = zufall(q.seed);
  for (const [i, [x, h, d, n]] of q.pfaehle.entries()) {
    balken(b, [x, 40], [x + n, -h], d, { seed: q.seed + i, rund: 0.6 });
    splitter(b, [x + n, -h], d, 26 + r() * 26, -1.57 + (r() - 0.5) * 0.2, { seed: q.seed + 10 + i });
  }
  balken(b, [q.quer[0], q.quer[1]], [q.quer[2], q.quer[3]], 13, { seed: q.seed + 5, rund: 0.35 });
  return alsVorn(b.fertig());
}

const rund = (x: number, y: number, r: number, n = 26): [number, number][] => Array.from({ length: n }, (_v, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r]);
const DUNKEL = EISEN[1];

/** Seilrolle hängt am kurzen Balken, das Seil läuft schräg aus dem Bild. */
function rolle(): Ebenen {
  const b = new Bau(360, 60, 250);
  balken(b, [-170, -30], [120, 4], 26, { seed: 2021, rund: 0.35 });
  for (const e of [-1, 1]) b.strich([[-20 + e * 9, 4, 5], [-20 + e * 7, 100, 5]], EISEN[2]);
  b.form(rund(-20, 112, 50), { f: DUNKEL, rund: 7 }).form(rund(-20, 112, 36), { f: EISEN[0], rund: 3 }).form(rund(-20, 112, 9), { f: EISEN[3], rund: 4 });
  seil(b, [-69, 112], [-150, -60], 0, 4);
  seil(b, [30, 112], [34, 236], 0, 4);
  bund(b, [34, 232], 7, 3, 2024);
  return alsVorn(b.fertig());
}

/** Lore von hinten, halb im Wasser versunken und gekippt. */
function wrack(): Ebenen {
  const b = new Bau(330, 200, 60);
  balken(b, [-150, 30], [150, -6], 8, { seed: 2080, farben: EISEN });
  lore(b, 6, 6, 2.5, 2081, -0.16);
  return alsVorn(b.fertig());
}

/** Einzelner Anlegepfosten mit Tauwerk, das Seil hängt ins Wasser. */
function poller(): Ebenen {
  const b = new Bau(280, 210, 40);
  balken(b, [-20, 40], [-28, -168], 25, { seed: 2090, rund: 0.85 });
  for (const [y, n] of [[-112, 5], [-60, 3]] as const) bund(b, [-25, y], 26, n, 2092 + n);
  seil(b, [-4, -108], [134, 34], 34, 5);
  balken(b, [58, 40], [70, -52], 13, { seed: 2095, rund: 0.8 });
  splitter(b, [70, -52], 13, 28, -1.4, { seed: 2096 });
  return alsVorn(b.fertig());
}

/** Haspel: Trommel mit Kurbel auf zwei Böcken. */
function haspel(): Ebenen {
  const b = new Bau(340, 230, 40);
  for (const x of [-92, 84]) for (const e of [-1, 1]) balken(b, [x + e * 40, 40], [x, -140], 10, { seed: 2100 + x + e, rund: 0.4 });
  balken(b, [-84, -124], [78, -124], 31, { seed: 2104, rund: 0.9 });
  for (let i = 0; i < 9; i++) b.strich([[-58 + i * 13, -156, 5], [-54 + i * 13, -92, 5]], [0.24, 0.18, 0.12]);
  b.strich([[84, -124, 6], [126, -124, 6], [130, -176, 6], [158, -176, 7]], EISEN[2]);
  seil(b, [-20, -94], [-24, 34], 0, 4);
  return alsVorn(b.fertig());
}

const HAENGT = [strebe, ketten, rolle], STEHT: readonly (() => Ebenen)[] = [() => rest(ZAUN), wrack, poller, haspel];
export const rahmen: Stueck[] = [...familie('vorn-oben', HAENGT, (f) => f(), { masstab: HALB }), ...familie('vorn-unten', STEHT, (f) => f(), { masstab: HALB })];
