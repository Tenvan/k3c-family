// Laute: Wellenleiter-Saiten in Chören, zwei Schwingungsebenen, Fingeranregung, Korpus, Mitschwingen.
import { Allpass, Biquad, null_, SR, Zufall, clamp, hz, korpus, pol, stereo, type Resonanz, type Stereo } from '../dsp/chamber';

export interface LautenTon {
  /** Beginn in Sekunden */ t: number;
  /** Zeit bis zum Abdämpfen */ dauer: number;
  midi: number;
  /** Anschlag 0 bis 1 */ v: number;
  /** Anschlagstelle 0,08 (am Steg) bis 0,4 (über dem Griffbrett) */ stelle?: number;
}

/** Ausklingzeiten einer Darmsaite: Grundton und bei 2,5 kHz, in Sekunden. */
export const ausklang = (f: number) => ({ grund: clamp(6.8 * (73 / f) ** 0.5, 1.5, 6.8), hoch: clamp(0.95 * (146 / f) ** 0.25, 0.5, 1.1) });

/** Verlustfilter und Stimmung der Schleife so bestimmen, dass Tonhöhe und Ausklang genau stimmen. */
function schleife(f: number, t0: number, th: number, welle: number, R: number) {
  const w0 = (2 * Math.PI * f) / SR, wh = (2 * Math.PI * Math.max(2500, f * 3)) / SR;
  const G0 = 10 ** (-3 / (f * t0)), GH = 10 ** (-3 / (f * th));
  const mag = (a: number, w: number) => (1 - a) / Math.sqrt(1 + a * a - 2 * a * Math.cos(w));
  let lo = 0, hi = 0.98;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (mag(m, wh) / mag(m, w0) > GH / G0) lo = m; else hi = m; }
  const a = (lo + hi) / 2;
  const re = 1 + welle * Math.cos(w0 * R), im = -welle * Math.sin(w0 * R);
  const g = Math.min(G0 / (mag(a, w0) * Math.hypot(re, im)), 0.9992 / (1 + Math.abs(welle)));
  const phase = Math.atan2(a * Math.sin(w0), 1 - a * Math.cos(w0)) - Math.atan2(im, re);
  const rest = SR / f - phase / w0;
  const N = Math.floor(rest - 0.5), D = rest - N;
  return { a, g, N, c: Math.sin((w0 - w0 * D) / 2) / Math.sin((w0 + w0 * D) / 2) };
}

/** Eine Schwingungsebene einer Saite; addiert in den Puffer. */
function ebene(aus: Stereo, start: number, n: number, ende: number, f: number, t0: number, th: number, anr: Float32Array, gl: number, gr: number, z: Zufall) {
  const R = Math.max(3, Math.round((SR / f) * z.bereich(0.27, 0.43))), welle = -z.bereich(0.002, 0.0055);
  const { a, g, N, c } = schleife(f, t0, th, welle, R);
  const L = 2048, d = new Float64Array(L), m = new Float64Array(L), ganz = 1 - Math.exp(-1 / (0.055 * SR));
  let lp = 0, x1 = 0, y1 = 0, h = 1;
  for (let i = 0; i < n; i++) {
    const x = d[(i - N) & (L - 1)];
    const y = c * (x - y1) + x1; x1 = x; y1 = y;          // Allpass: gebrochene Verzögerung
    lp = null_((1 - a) * y + a * lp);                             // Höhenverlust
    if (i > ende) h -= ganz * h;                           // Finger dämpft
    m[i & (L - 1)] = lp;
    const s = g * (lp + welle * m[(i - R) & (L - 1)]);      // Welligkeit: jeder Oberton klingt anders aus
    d[i & (L - 1)] = s + (i < anr.length ? anr[i] : 0);
    const o = d[i & (L - 1)] * h, p = start + i;
    if (p < aus.l.length) { aus.l[p] += o * gl; aus.r[p] += o * gr; }
    if (h < 1e-4) break;
  }
}

/** Anregung: weiche Fingerkuppe (Druckimpuls plus Hautrauschen), Kammfilter der Anschlagstelle. */
function anregung(f: number, v: number, stelle: number, z: Zufall) {
  const P = SR / f, breit = Math.round(SR * (0.00042 - 0.00027 * v) * clamp((220 / f) ** 0.3, 0.6, 1.4)), nr = Math.round(SR * 0.007);
  const roh = new Float32Array(Math.ceil(nr + breit + P * 0.5) + 8);
  for (let i = 0; i < breit; i++) roh[i] += (1 - Math.cos((2 * Math.PI * i) / breit)) / breit;
  const kl = pol(1700 + 2200 * v); let r1 = 0, r2 = 0;
  for (let i = 0; i < nr; i++) {
    r1 += kl * (z.bi() - r1); r2 += kl * (r1 - r2);
    roh[i] += r2 * 0.03 * Math.sin((Math.PI * i) / nr) ** 2;
  }
  const kamm = stelle * P, k0 = Math.floor(kamm), kf = kamm - k0, aus = new Float32Array(roh.length + k0 + 2), li = pol(f * 0.75);
  let int = 0;
  for (let i = 0; i < aus.length; i++) {
    const e = (roh[i] ?? 0) - (roh[i - k0] ?? 0) * (1 - kf) - (roh[i - k0 - 1] ?? 0) * kf;
    int += li * (e - int); aus[i] = int * (0.9 / li) * 0.35;
  }
  return aus;
}

/** Der Korpus bevorzugt einzelne Töne; der Spieler gleicht das aus (dB ab MIDI 36, gemessen mit ausgleich.ts). */
const AUSGLEICH = [-0.2, 1.0, 0.7, 0.9, 0.9, 0.7, -0.3, -0.3, 0.9, -0.3, -0.4, 0.2, -0.3, 0.1, -0.8, -0.9, 0.4, 0.6, -1.6, -0.9, 0.3, -1.3, 0.5, 0.6, 0.7, -0.4, -2.3, -1.0, 0.8, 0.2, -1.6, -1.9, 1.5, 0.2, 1.0, 1.0, 1.1, -1.2, 1.0, 0.3, -0.7, 1.5, -0.6];

function zupfe(aus: Stereo, ton: LautenTon, z: Zufall) {
  const v = clamp(ton.v, 0.03, 1), f = hz(ton.midi), start = Math.round(ton.t * SR);
  const amp = v ** 1.35 * 10 ** ((AUSGLEICH[ton.midi - 36] ?? 0) / 20), stelle = (ton.stelle ?? 0.2) * z.bereich(0.9, 1.1), pan = clamp((ton.midi - 55) / 60, -0.3, 0.3) + z.bi() * 0.04;
  // Tiefe Chöre tragen wie bei der echten Laute eine Oktavsaite, hohe zwei gleiche.
  const oktave = ton.midi < 48;
  for (let s = 0; s < 2; s++) {
    const okt = oktave && s === 1, ff = f * (okt ? 2 : 1) * 2 ** (((s ? 1 : -1) * z.bereich(0.7, 1.7)) / 1200);
    const T = ausklang(ff), an = anregung(ff, v * (s ? 0.92 : 1), stelle, z);
    const st = start + (s ? Math.round(SR * z.bereich(0.0012, 0.0035)) : 0), lang = Math.round((ton.dauer + 0.6) * SR);
    const n = Math.min(lang, Math.round(T.grund * 1.3 * SR)), ende = Math.round(ton.dauer * SR), g = amp * (okt ? 0.34 : s ? 0.8 : 1);
    ebene(aus, st, n, ende, ff, T.grund * z.bereich(0.92, 1.08), T.hoch, an, g * 0.55 * (1 - pan), g * 0.55 * (1 + pan), z);
    ebene(aus, st, n, ende, ff * 1.0005, T.grund * 0.34, T.hoch * 0.7, an, g * 0.62 * (1 - pan * .4), g * 0.62 * (1 + pan * .4), z);
  }
}

/** 26 Resonanzen eines bauchigen Holzkorpus: Luftmode, Deckenmoden, dichter Rest. */
function lautenKorpus(): Resonanz[] {
  const z = new Zufall('lautenkorpus'), m: Resonanz[] = [];
  const fest: [number, number, number][] = [[118, 6, .6], [187, 9, .4], [236, 10, .45], [301, 12, .36], [378, 13, .42], [455, 15, .32], [548, 16, .36], [642, 18, .3], [771, 20, .36]];
  for (const [f, q, g] of fest) { const s = z.bereich(-.18, .18); m.push({ f, q, l: g * (1 - s), r: g * (1 + s) }); }
  let f = 905;
  while (m.length < 26) {
    const g = 0.62 * (900 / f) ** 0.45 * z.bereich(.6, 1.3), v = z.next() < .4 ? -1 : 1, s = z.bereich(-.5, .5);
    m.push({ f, q: z.bereich(18, 32), l: v * g * (1 - s), r: v * g * (1 + s) });
    f *= z.bereich(1.07, 1.14);
  }
  return m;
}

/** Offene Saiten schwingen leise mit. */
function mitschwingen(s: Stereo) {
  const n = s.l.length, z = new Zufall('mitschwingen');
  const offen = [38, 43, 45, 50, 55, 57, 62, 64].map((m) => {
    const f = hz(m) * 2 ** (z.bi() * 1.5 / 1200);
    return { ...schleife(f, 3.2, 0.5, 0, 9), d: new Float64Array(2048), lp: 0, x1: 0, y1: 0, p: z.bereich(.25, .75) };
  });
  const hp = Biquad.bau('hoch', 90, .7);
  for (let i = 0; i < n; i++) {
    const e = hp.run((s.l[i] + s.r[i]) * 0.5) * 0.0045;
    let l = 0, r = 0;
    for (const o of offen) {
      const x = o.d[(i - o.N) & 2047], y = o.c * (x - o.y1) + o.x1; o.x1 = x; o.y1 = y;
      o.lp = null_((1 - o.a) * y + o.a * o.lp);
      const q = o.d[i & 2047] = null_(o.g * o.lp + e);
      l += q * (1 - o.p); r += q * o.p;
    }
    s.l[i] += l; s.r[i] += r;
  }
}

/** Alle Töne spielen. Gleiche Tonhöhe wird vor dem neuen Anschlag vom Finger gedämpft. */
export function laute(toene: LautenTon[], n: number, name = 'laute'): Stereo {
  const roh = stereo(n), z = new Zufall(name), ord = [...toene].sort((a, b) => a.t - b.t);
  ord.forEach((t, i) => {
    const neu = ord.find((u, j) => j > i && u.midi === t.midi && u.t > t.t);
    zupfe(roh, neu ? { ...t, dauer: Math.min(t.dauer, neu.t - t.t - 0.012) } : t, z);
  });
  mitschwingen(roh);
  const aus = korpus(roh, lautenKorpus(), 0.62);
  for (const k of [aus.l, aus.r]) {
    // Der Korpus streut die Phasen: kurze Allpässe runden die Spitzen ab, ohne den Klang zu färben
    for (const [d, g] of [[19, .5], [43, .5], [71, .45], [113, .4]]) { const ap = new Allpass(d, g); for (let i = 0; i < n; i++) k[i] = ap.run(k[i]); }
    const h1 = Biquad.bau('hoch', 55, .7), t1 = Biquad.bau('tief', 7500, .6), g1 = Biquad.bau('glocke', 2500, .6, 3.5);
    for (let i = 0; i < n; i++) k[i] = t1.run(g1.run(h1.run(k[i])));
  }
  return aus;
}
