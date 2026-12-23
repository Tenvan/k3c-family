// Wetternächte: Taifun (heulender Wind) und Flut (strömendes Wasser), nahtlos im Kreis gerechnet.
import { band, eins, filter, kurve, mono, plus, rms, rosa, sek, type Mono, type Stereo, type Zufall } from '../dsp/field';
import { fluss } from './weather';

/** Böen 0 bis etwa 2: langsam anschwellend, nie ganz still. */
function boeen(n: number, z: Zufall, tief: number): Mono {
  const a = kurve(n, z, 0.3, true), b = kurve(n, z, 1.1, true), y = mono(n);
  for (let i = 0; i < n; i++) y[i] = tief + Math.log1p(Math.exp(1.2 * (a[i] + 0.45 * b[i]))) / 1.6;
  return y;
}

export function sturm(z: Zufall): Stereo {
  const n = sek(31), boe = boeen(n, z, 0.35), kern = rosa(n, z, true), heul = mono(n), aus = { l: mono(n), r: mono(n) };
  // Heulen an Kanten: schmale Bänder, deren Tonhöhe mit der Böe steigt
  for (const [f0, staerke] of [[300, 1], [455, 0.6], [690, 0.32]] as const) {
    const w = kurve(n, z, 0.8, true), f = mono(n);
    for (let i = 0; i < n; i++) f[i] = f0 * (0.8 + 0.34 * boe[i]) * Math.exp(0.05 * w[i]);
    const x = eins(filter(rosa(n, z, true), 'bp', f, 9, true, 2));
    for (let i = 0; i < n; i++) heul[i] += x[i] * staerke * boe[i] ** 2.2 * 0.17;
  }
  for (const s of [aus.l, aus.r]) {
    const eig = rosa(n, z, true), mix = mono(n), f = mono(n), w = kurve(n, z, 2.2, true);
    for (let i = 0; i < n; i++) { mix[i] = kern[i] * 0.5 + eig[i]; f[i] = 260 + 620 * boe[i]; }
    const tosen = eins(filter(filter(mix, 'tp', f, 0.6, true, 2), 'hp', 70, 0.7, true)), laub = eins(band(eig, 1100, 3600, true));
    for (let i = 0; i < n; i++) s[i] = tosen[i] * (0.2 + 0.8 * boe[i]) * Math.exp(0.12 * w[i]) + 0.2 * laub[i] * boe[i] ** 2 + heul[i];
  }
  return aus;
}

export function flut(z: Zufall): Stereo {
  const s = fluss(z), n = s.l.length, schwall = boeen(n, z, 0.5), kern = rosa(n, z, true), p = rms(s.l);
  for (const x of [s.l, s.r]) {
    const eig = rosa(n, z, true), mix = mono(n);
    for (let i = 0; i < n; i++) mix[i] = kern[i] * 0.4 + eig[i];
    const tief = eins(band(mix, 90, 900, true)), hell = eins(band(mix, 900, 3200, true));
    plus(x, tief.map((v, i) => v * p * 1.5 * schwall[i]));
    plus(x, hell.map((v, i) => v * p * 0.42 * schwall[i] ** 1.6));
  }
  return s;
}
