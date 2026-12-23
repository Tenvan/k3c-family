// Rahmentrommel: Moden einer gespannten Haut, fallende Tonhöhe, Finger- und Wischgeräusch, hölzerner Rahmen.
import { Biquad, SR, Wandern, Zufall, clamp, pol, stereo, type Stereo } from '../dsp/chamber';

export interface Schlag {
  t: number; v: number;
  /** dum = Daumen zur Mitte, tak = Finger am Rand, wisch = Hand reibt über das Fell */
  art: 'dum' | 'tak' | 'wisch';
  /** Grundton der Trommel in Hz */ f?: number;
  pan?: number;
}
// Verhältnisse der Kreismembran (Luftlast senkt die erste Mode), Stärke bei dum und tak, Ausklang in Sekunden
const MODEN: [number, number, number, number][] = [[1, .72, .26, .55], [1.68, .6, .5, .36], [2.24, .34, .55, .27], [2.41, .36, .3, .22], [2.79, .2, .5, .18], [3.06, .18, .42, .15], [3.38, .12, .38, .11], [3.72, .06, .3, .095], [4.35, .03, .3, .075], [5.1, .02, .24, .06], [6.2, .01, .18, .05]];

function hautschlag(aus: Stereo, o: Schlag, z: Zufall) {
  const a = Math.round(o.t * SR), v = clamp(o.v, .02, 1), f = (o.f ?? 78) * z.bereich(.99, 1.012), dum = o.art === 'dum', n = Math.round(SR * 1.5), pan = (o.pan ?? 0) + z.bi() * .03;
  const m = MODEN.map(([r, d, t, T]) => ({ r: r * z.bereich(.992, 1.008), g: (dum ? d * v ** (.25 * (r - 1)) : t) * z.bereich(.75, 1.2), k: Math.exp(-6.9 / (T * (dum ? 1 : .75) * z.bereich(.85, 1.15) * 1.5 * SR)), ph: 0, a: 1, s: z.bereich(-.3, .3) }));
  const breit = dum ? .0055 - .002 * v : .0022, bp = Biquad.bau('band', dum ? 520 : 1250, .8), bp2 = Biquad.bau('band', 390, 9), kl = pol(dum ? 1500 : 2800);
  let nl = 0;
  for (let i = 0; i < n; i++) {
    const p = a + i; if (p >= aus.l.length) break;
    const t = i / SR, fall = 1 + (.05 + .09 * v) * Math.exp(-t / .045), an = 1 - Math.exp(-((t / breit) ** 2));
    let l = 0, r = 0;
    for (const q of m) { q.ph += (6.2832 * f * q.r * fall) / SR; q.a *= q.k; const y = Math.sin(q.ph) * q.a * q.g; l += y * (1 - q.s); r += y * (1 + q.s); }
    nl += kl * (z.bi() - nl);
    const fi = nl * Math.exp(-t / (dum ? .009 : .005)) * Math.min(1, t / .0012), ger = bp.run(fi) * (dum ? 2.4 : 2) + bp2.run(fi) * (dum ? .9 : 1.6);
    const g = v ** 1.4 * (dum ? .55 : .26);
    aus.l[p] += (l * an + ger) * g * (1 - pan); aus.r[p] += (r * an + ger) * g * (1 + pan);
  }
}
function wisch(aus: Stereo, o: Schlag, z: Zufall) {
  const a = Math.round(o.t * SR), lang = z.bereich(.5, .8), n = Math.round(lang * SR), b1 = Biquad.bau('band', 620, .7), b2 = Biquad.bau('band', 1500, 1), w = new Wandern(z, 38), tp = Biquad.bau('tief', 1300, .6);
  for (let i = 0; i < n; i++) {
    const p = a + i; if (p >= aus.l.length) break;
    const u = i / n, x = z.bi(), h = Math.sin(Math.PI * u ** .7) ** 1.5 * (1 + .5 * w.next()) * o.v * .16, y = tp.run(b1.run(x) + b2.run(x) * .15) * h * 1.2, pan = (o.pan ?? 0) + (u - .5) * .4;
    aus.l[p] += y * (1 - pan); aus.r[p] += y * (1 + pan);
  }
}
export function trommel(s: Schlag[], n: number, name = 'trommel'): Stereo {
  const aus = stereo(n), z = new Zufall(name);
  for (const o of s) (o.art === 'wisch' ? wisch : hautschlag)(aus, o, z);
  for (const k of [aus.l, aus.r]) { const h = Biquad.bau('hoch', 42, .7); for (let i = 0; i < n; i++) k[i] = h.run(k[i]); }
  return aus;
}
