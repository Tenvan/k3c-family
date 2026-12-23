// Holzflöte (tief, in D): wenige Obertöne, die mit dem Atemdruck wachsen, Rohrresonanz im Atemrauschen, Anblasgeräusch.
import { Biquad, SR, Wandern, Zufall, clamp, filtere, hz, pol, stereo, weich, type Stereo } from '../dsp/chamber';

export interface FloetenTon {
  t: number; dauer: number; midi: number;
  /** Atemdruck 0 bis 1 */ v: number;
  /** ohne Zungenstoß an den vorigen Ton gebunden */ gebunden?: boolean;
  /** kurzer Vorschlag, Tonhöhe des Vorschlags */ vorschlag?: number;
}
export interface FloetenArt { /** -1 links bis 1 rechts */ pan?: number; name?: string }

const STAERKE = [1, .42, .22, .075, .038, .015, .007, .003];

/** Steuerkurven je Abtastwert: Tonhöhe (MIDI), Atemdruck, Anblasgeräusch, Alter des Tons. */
interface Kurven { midi: Float32Array; druck: Float32Array; stoss: Float32Array; alter: Float32Array }
/** Wie ein Ton beginnt und endet: Ansprechen, Absetzen, Gipfel des Atems, Unterton des Ansatzes, Dauer des Vorschlags. */
interface Ansatz { an: number; ab: number; gipfel: number; falsch: number; vs: number; bindet: boolean; zunge: boolean }

function ansatz(o: FloetenTon, folgt: FloetenTon | undefined, z: Zufall): Ansatz {
  const luecke = folgt ? folgt.t - (o.t + o.dauer) : 9, bindet = Boolean(folgt?.gebunden) && luecke < 0.06;
  // Zungenstoß mitten in der Phrase: nur ein kurzes Absetzen, kein Ausatmen
  const zunge = !bindet && luecke < 0.09;
  const an = o.gebunden ? 0.045 : z.bereich(0.07, 0.1) + (1 - o.v) * 0.06, atem = zunge ? 0.055 : clamp(o.dauer * 0.28, 0.09, 0.4), ab = bindet ? 0.03 : atem;
  return { an, ab, bindet, zunge, gipfel: z.bereich(0.35, 0.55), falsch: o.gebunden ? 0 : -z.bereich(0.14, 0.3), vs: o.vorschlag ? z.bereich(0.055, 0.075) : 0 };
}

function schluss(a: Ansatz, r: number): number {
  if (a.bindet) return 0.78 + 0.22 * weich(r / a.ab);
  return a.zunge ? 0.2 + 0.8 * weich(r / a.ab) : weich(r / a.ab);
}

function tonkurve(c: Kurven, o: FloetenTon, a: Ansatz, s: number, e: number): void {
  for (let k = s; k < e; k++) {
    const x = (k - s) / SR, r = (e - k) / SR, u = x / o.dauer;
    c.midi[k] = (x < a.vs ? (o.vorschlag ?? o.midi) : o.midi) + a.falsch * Math.exp(-x / 0.026) - (a.bindet || a.zunge ? 0 : 0.12 * (1 - weich(r / 0.16)));
    const bogen = 0.82 + 0.18 * Math.sin(Math.PI * clamp(u < a.gipfel ? u / a.gipfel / 2 : 0.5 + (u - a.gipfel) / (1 - a.gipfel) / 2, 0, 1));
    c.druck[k] = o.v * bogen * (o.gebunden ? 0.74 + 0.26 * weich(x / a.an) : weich(x / a.an)) * schluss(a, r);
    if (!o.gebunden) c.stoss[k] = x > 0.15 ? 0 : o.v * Math.exp(-(((x - 0.022) / 0.016) ** 2));
    c.alter[k] = x;
  }
}

function steuerung(toene: FloetenTon[], n: number, z: Zufall): Kurven {
  const c = { midi: new Float32Array(n), druck: new Float32Array(n), stoss: new Float32Array(n), alter: new Float32Array(n) };
  let letzter = toene[0]?.midi ?? 62, bis = 0;
  toene.forEach((o, i) => {
    const s = Math.round(o.t * SR), e = Math.min(n, Math.round((o.t + o.dauer) * SR));
    c.midi.fill(letzter, bis, Math.max(bis, Math.min(s, n)));
    tonkurve(c, o, ansatz(o, toene[i + 1], z), s, e);
    letzter = o.midi; bis = e;
  });
  c.midi.fill(letzter, bis);
  return c;
}

export function floete(toene: FloetenTon[], n: number, art: FloetenArt = {}): Stereo {
  const z = new Zufall(art.name ?? 'floete'), ord = [...toene].sort((a, b) => a.t - b.t);
  const c = steuerung(ord, n, z), aus = stereo(n), P = STAERKE.length, ph = new Float64Array(P);
  const zittern = STAERKE.map((_, i) => new Wandern(z, 3 + i * 1.3)), drift = new Wandern(z, .5), unruhe = new Wandern(z, 7), vf = new Wandern(z, .8), vt = new Wandern(z, .6);
  const rohr = new Float32Array(4096), gleit = pol(16), dgl = pol(24);
  let m = c.midi[0], p = 0, vib = 0, tiefe = 0, rl = 0, nl = 0, nh = 0, sl = 0, flat = 0;
  const luft = Biquad.bau('tief', 3300, .6), luftH = Biquad.bau('hoch', 420, .6), zisch = Biquad.bau('band', 2100, .8);
  const rn = new Zufall('atem' + (art.name ?? ''));
  for (let i = 0; i < n; i++) {
    if (c.druck[i] === 0 && p < 1e-6) { p = 0; m = c.midi[i]; rohr[i & 4095] = 0; continue; }
    m += gleit * (c.midi[i] - m); p += dgl * (c.druck[i] - p);
    const dr = drift.next(), un = unruhe.next(), vfr = vf.next(), vtr = vt.next();
    vib += (6.28318 * (4.75 + .3 * vfr)) / SR;
    tiefe += .00025 * (weich((c.alter[i] - .34) / .6) * clamp(.85 + .35 * vtr, .2, 1.4) - tiefe);
    const vs = Math.sin(vib) * tiefe;
    flat += .0008 * (rn.bi() - flat);
    const f = hz(m + (.105 * vs + .011 * dr + .014 * un + (p - .55) * .05)), w = (6.28318 * f) / SR, q = p * (1 + .13 * vs + .05 * un);
    // Grundton und Obertöne: höhere wachsen schneller mit dem Druck, in der Tiefe obertonreicher
    let s = 0; const reg = clamp(1.25 - (m - 62) * .03, .6, 1.3);
    if (p > 1e-4) for (let k = 0; k < P; k++) {
      ph[k] += w * (k + 1); if (ph[k] > 6.28318530718) ph[k] -= 6.28318530718;
      const a = STAERKE[k] * (k ? reg : 1) * Math.pow(q * 1.45, 1 + .5 * k) * (1 + (.09 + .05 * k) * zittern[k].next());
      s += a * Math.sin(ph[k] + k * k * .7);
    }
    // Atemrauschen läuft durch das Rohr und nimmt dessen Resonanzen an
    const r = rn.bi(), D = SR / f, i0 = Math.floor(D), fr = D - i0;
    const zur = rohr[(i - i0) & 4095] * (1 - fr) + rohr[(i - i0 - 1) & 4095] * fr;
    rl += .42 * (zur - rl);
    const wirbel = 1 + .45 * Math.sin(ph[0]);
    rohr[i & 4095] = r * wirbel * .1 + rl * .955;
    const luftig = luft.run(luftH.run(rohr[i & 4095]));
    nl += .25 * (r - nl); nh += .02 * (nl - nh);
    const druckN = p ** 1.3;
    const atem = luftig * druckN + (nl - nh) * druckN * .075 + zisch.run(r) * (c.stoss[i] * .055) + rohr[i & 4095] * c.stoss[i] * .16;
    const ton = s * .42 * (1 + flat * 2);
    sl += .5 * (ton + atem - sl);
    const pan = art.pan ?? .12, y = sl * .7;
    aus.l[i] = y * (1 - pan); aus.r[i] = y * (1 + pan);
  }
  for (const k of [aus.l, aus.r]) filtere(k, Biquad.bau('hoch', 190, .7), Biquad.bau('hoch', 190, .7));
  return aus;
}
