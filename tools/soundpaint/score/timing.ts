// Notensatz: Zeitgefüge mit Atmen, Melodie-Kurzschrift, Akkordgriffe, Zupfmuster, menschliche Abweichungen.
import { Zufall, clamp, weich } from '../dsp/chamber';
import type { LautenTon } from '../instruments/lute'; import type { FloetenTon } from '../instruments/flute';

/** Zeitgefüge: 6 Achtel je Takt; jede Phrase drängt leicht und wird am Ende langsamer. */
export class Zeit {
  private t: Float64Array;
  constructor(readonly takte: number, achtel: number, enden: Record<number, number>, atem = .014) {
    const N = takte * 48; this.t = new Float64Array(N + 1);
    const e = Object.keys(enden).map(Number).sort((a, b) => a - b);
    for (let i = 0; i < N; i++) {
      const b = (i + .5) / 48, ende = e.find((x) => x > b) ?? takte, vor = e.filter((x) => x <= b).pop() ?? 0, x = (b - vor) / (ende - vor);
      const tempo = 1 + atem * Math.sin(Math.PI * x) - (enden[ende] ?? 0) * weich((b - ende + 1.1) / 1.1);
      this.t[i + 1] = this.t[i] + achtel / 8 / tempo;
    }
  }
  /** Sekunde zu Takt und Achtel */
  bei(takt: number, pos = 0) { const x = (takt * 6 + pos) * 8, i = clamp(Math.floor(x), 0, this.t.length - 2); return this.t[i] + (this.t[i + 1] - this.t[i]) * (x - i); }
  get laenge() { return this.t[this.t.length - 1]; }
}

const STUFE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const ton = (s: string) => { const m = s.match(/^([A-G])([#b]?)(\d)$/); if (!m) throw Error('Ton ' + s); return STUFE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };

export interface Note { takt: number; pos: number; lang: number; midi: number; gebunden: boolean; vorschlag?: number }
/** „D4:3 ~E4:1 A4:2 | …“: Ton:Achtel, ~ gebunden, r Pause, „C5/B4:2“ Vorschlag C5 auf B4. */
export function melodie(s: string, takt: number): Note[] {
  const aus: Note[] = []; let p = 0;
  for (const w of s.split(/[\s|]+/).filter(Boolean)) {
    const [k, l] = w.split(':'), lang = +l, geb = k.startsWith('~'), n = k.replace('~', '');
    if (n !== 'r') { const [a, b] = n.split('/'); aus.push({ takt: takt + Math.floor(p / 6), pos: p % 6, lang, midi: ton(b ?? a), gebunden: geb, vorschlag: b ? ton(a) : undefined }); }
    p += lang;
  }
  return aus;
}

export const GRIFFE: Record<string, number[]> = {
  Dm: [38, 50, 57, 62], D2: [38, 50, 57, 64], GD: [38, 50, 59, 62], G: [43, 50, 59, 62], GB: [47, 55, 59, 62], F: [41, 48, 57, 60], C: [48, 55, 60, 64], CE: [40, 48, 55, 60],
  Am7: [45, 52, 55, 60], As: [45, 52, 57, 62], Am: [45, 52, 57, 60], Em7: [40, 50, 55, 59], D: [38, 54, 57, 62], D9: [38, 54, 57, 64], DF: [42, 50, 57, 62], A7s: [45, 52, 55, 62], A: [45, 52, 57, 61], Bm: [47, 54, 57, 62],
  Cd: [38, 55, 60, 64], Cadd: [48, 55, 62, 64], AC: [49, 52, 57, 64], A7: [45, 52, 55, 61],
};
/** Muster: Achtel, Griffstimmen, Stärke */
export const MUSTER: Record<string, [number, number[], number][]> = {
  wiege: [[0, [0], 1], [1, [1], .62], [2, [2], .74], [3, [3], .82], [4, [2], .6], [5, [1], .55]],
  gang: [[0, [0], 1], [2, [2], .72], [3, [3], .85], [5, [1], .55]],
  halb: [[0, [0], 1], [2, [2], .66], [4, [1], .55]],
  ruhe: [[0, [0], 1], [2, [1, 2], .62], [4, [3], .66]],
  roll: [[0, [0, 1, 2, 3], .9]],
  bass: [[0, [0], 1], [4, [1], .5]],
  vorhalt: [[0, [0, 1, 2], .85], [2, [3], .8], [4, [1], .55]],
};

/** Begleitung: je Takt „Griff Muster“, beginnend bei takt; dyn = Lautstärke je Takt. */
export function begleite(z: Zeit, plan: string, takt: number, v: number | ((t: number) => number), zuf: Zufall): LautenTon[] {
  const aus: LautenTon[] = [];
  plan.split('|').map((s) => s.trim()).forEach((s, i) => {
    if (!s || s === '-') return;
    const [g, m] = s.split(/\s+/), T = takt + i, vt = typeof v === 'number' ? v : v(T), griff = GRIFFE[g];
    if (!griff || !MUSTER[m]) throw Error('Griff/Muster ' + s);
    for (const [pos, st, st1] of MUSTER[m]) {
      let roll = 0;
      const versatz = zuf.gauss() * .009;
      for (const k of st) {
        const t = z.bei(T, pos) + versatz + roll; roll += zuf.bereich(.022, .042);
        aus.push({ t: Math.max(0.004, t), dauer: z.bei(T + 1, k === 0 ? 1 : .25) - t + zuf.bereich(0, .12) + (m === 'roll' ? 4 : 0), midi: griff[k], v: vt * st1 * zuf.bereich(.86, 1.12) * (k === 0 ? 1.02 : .9), stelle: k === 0 ? .17 : .24 });
      }
    }
  });
  return aus;
}

const betonung = (p: number) => (p === 0 ? 1 : p === 3 ? .94 : .86);
/** Melodie auf der Laute; Bogen über die Phrase */
export function zupfmelodie(z: Zeit, n: Note[], v: number, zuf: Zufall, stelle = .28, nach = .25): LautenTon[] {
  return n.map((o, i) => {
    const t = z.bei(o.takt, o.pos) + zuf.gauss() * .008 + .012, u = i / Math.max(1, n.length - 1);
    return { t: Math.max(.01, t), dauer: z.bei(o.takt, o.pos + o.lang) - t + nach, midi: o.midi, v: v * betonung(o.pos) * (.88 + .16 * Math.sin(Math.PI * u)) * zuf.bereich(.94, 1.06), stelle: stelle * zuf.bereich(.9, 1.1) };
  });
}
/** Melodie auf der Flöte: spielt etwas hinter dem Schlag, atmet vor nicht gebundenen Tönen. */
export function floetenmelodie(z: Zeit, n: Note[], v: number, zuf: Zufall): FloetenTon[] {
  const t0 = n.map((o) => z.bei(o.takt, o.pos) + .01 + zuf.gauss() * .008);
  return n.map((o, i) => {
    const f = n[i + 1], ende = z.bei(o.takt, o.pos + o.lang), bindet = f?.gebunden, u = i / Math.max(1, n.length - 1);
    const dauer = bindet ? t0[i + 1] - t0[i] : ende - t0[i] - (o.lang >= 4 ? .22 : .028);
    const hoehe = clamp((o.midi - 62) / 14, 0, 1);
    return { t: t0[i], dauer, midi: o.midi, v: v * (.86 + .14 * Math.sin(Math.PI * u) + .1 * hoehe) * (o.lang <= 1 ? .93 : 1) * zuf.bereich(.97, 1.03), gebunden: o.gebunden, vorschlag: o.vorschlag };
  });
}
