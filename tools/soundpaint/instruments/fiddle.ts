// Fiedel und Drehleier-Bordun: mehrere gestrichene Einzelstimmen je Ton mit eigener Wanderung, Bogenrauschen, Korpus.
import { Biquad, SR, Wandern, Zufall, clamp, hz, korpus, stereo, weich, type Resonanz, type Stereo } from '../dsp/chamber';

export interface StrichTon {
  t: number; dauer: number; midi: number; v: number;
  /** An- und Ausschwellen in Sekunden */ an: number; ab: number;
  /** Zahl der Einzelstimmen, mindestens zwei */ stimmen: number;
  /** Vibrato-Hub in Cent */ vibrato: number;
  /** Zeit bis zum Bogenwechsel in Sekunden */ bogen: number;
}

/** Bandbegrenzte Kante eines Sägezahns. */
const kante = (t: number, d: number) => t < d ? (t /= d, t + t - t * t - 1) : t > 1 - d ? (t = (t - 1) / d, t * t + t + t + 1) : 0;

function stimme(aus: Stereo, o: StrichTon, s: number, S: number, z: Zufall) {
  const a = Math.round(o.t * SR), n = Math.round((o.dauer + o.ab) * SR), an = o.an * z.bereich(.75, 1.3);
  const fuehrt = s < 2, spur = (s / (S - 1)) * 2 - 1, pan = spur * .75 * (s % 2 ? 1 : -1), g = (o.v * (fuehrt ? 1 : .6)) / Math.sqrt(S * .5);
  const basis = [-1.1, 1.3, 3.6, -3.8, 2.2, -2.5, 5, -4.7, 1, -1][s % 10] + z.bi() * .6, w1 = new Wandern(z, .35), w2 = new Wandern(z, 5.5), wl = new Wandern(z, .9), wn = new Wandern(z, 11);
  const vf = z.bereich(4.4, 5.3), vab = z.bereich(.5, 1), versatz = z.bereich(0, .03);
  let ph = z.next(), jit = 0, amp = 1, vib = z.next() * 6.28, wechsel = o.bogen * z.bereich(.5, 1.2), seit = 9, n1 = 0, n2 = 0, tl = 0, tl2 = 0;
  const f0 = hz(o.midi), tp = clamp(1100 + o.v * 2300, 1100, 3800) * z.bereich(.85, 1.15), kl = 1 - Math.exp((-6.2832 * tp) / SR);
  for (let i = 0; i < n; i++) {
    const p = a + i; if (p >= aus.l.length) break;
    const sek = i / SR - versatz, u = clamp(sek / o.dauer, 0, 1);
    vib += (6.2832 * vf) / SR;
    const c = basis + 1.7 * w1.next() + 1.1 * w2.next() + o.vibrato * weich((sek - vab) / .8) * Math.sin(vib) - (sek > .6 ? 0 : 9 * Math.exp(-Math.max(0, sek) / .06));
    const d = (f0 * 2 ** (c / 1200)) / SR * (1 + jit);
    ph += d;
    if (ph >= 1) { ph -= 1; jit = z.bi() * .0035; amp = 1 + z.bi() * .07; }
    const saege = (2 * ph - 1 - kante(ph, d)) * amp;
    // Bogenrauschen: beim Losreißen der Saite am stärksten
    const r = z.bi(); n1 += .2 * (r - n1); n2 += .015 * (n1 - n2);
    const rau = (n1 - n2) * (.24 + .7 * Math.exp(-ph * 7));
    wechsel -= 1 / SR;
    if (wechsel <= 0 && u < .93) { wechsel = o.bogen * z.bereich(.75, 1.3); seit = 0; }
    seit += 1 / SR;
    const strich = seit > .4 ? 1 : 1 - .5 * Math.exp(-(((seit - .07) / .06) ** 2));
    const h = weich(sek / an) * (sek > o.dauer ? weich(1 - (sek - o.dauer) / o.ab) : 1) * strich * (1 + .13 * wl.next() + .05 * wn.next());
    const x = (saege * .5 + rau * (.5 + .5 * strich)) * h * g;
    const k = kl * (.55 + .45 * clamp(h, 0, 1));
    tl += k * (x - tl); tl2 += k * (tl - tl2);
    aus.l[p] += tl2 * (1 - pan) * .5; aus.r[p] += tl2 * (1 + pan) * .5;
  }
}

function fiedelKorpus(): Resonanz[] {
  const z = new Zufall('fiedelkorpus'), m: Resonanz[] = [];
  for (const [f, q, g] of [[142, 6, .5], [214, 9, .8], [283, 12, .95], [402, 13, .7], [468, 14, .8], [590, 15, .5], [735, 15, .6], [920, 16, .45], [1130, 14, .5], [1480, 14, .32], [1890, 12, .28], [2350, 9, .3], [2900, 9, .16]]) {
    const s = z.bereich(-.4, .4); m.push({ f, q, l: g * (1 - s), r: g * (1 + s) });
  }
  return m;
}

export function fiedel(toene: StrichTon[], n: number, name = 'fiedel'): Stereo {
  const roh = stereo(n);
  toene.forEach((o, i) => { for (let s = 0; s < o.stimmen; s++) stimme(roh, o, s, o.stimmen, new Zufall(`${name}-${i}-${s}`)); });
  const aus = korpus(roh, fiedelKorpus(), .34);
  for (const k of [aus.l, aus.r]) { const h = Biquad.bau('hoch', 58, .7), t = Biquad.bau('tief', 4800, .6); for (let i = 0; i < n; i++) k[i] = t.run(h.run(k[i])); }
  return aus;
}
