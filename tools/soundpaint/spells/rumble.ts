// Bausteine für Rollen und Rauschen: Verläufe in Sekunden, dunkles Grollen, strömendes Rauschen, breites Donnerrollen und das Glätten
// eines fertigen Klangs, damit nichts zufällig pocht.
import { SR, auf, eins, filter, klemme, kurve, mono, rosa, sek, weiss, type Mono, type Stereo, type Zufall } from '../dsp/field';
import type { Buehne } from '../dsp/stage';

/** Verlauf über die Zeit in Sekunden. */
export type Zeit = (t: number) => number;

/** So fällt eine Woge nach ihrem Gipfel, x = Zeit geteilt durch `ab`: gleichmäßig, ohne Ecke am Gipfel oder rasch. */
export const FALL = { stetig: (x: number) => Math.exp(-x), rund: (x: number) => 1 / Math.cosh(x), rasch: (x: number) => Math.exp(-(x ** 2)) };

/** Eine Woge: steigt in `an` Sekunden zum Gipfel (s) und fällt danach mit der Zeitkonstante `ab`. */
export const woge = (gipfel: number, an: number, ab: number, fall: (x: number) => number): Zeit => (t) => {
  const u = t - gipfel; if (u < -an) return 0;
  return u < 0 ? 0.5 + 0.5 * Math.cos((Math.PI * u) / an) : fall(u / ab);
};

/** Grollen: dunkles Rauschen, geschüttelt von vielen dumpfen Stößen; Stärke h und Tiefpass f über die Zeit. */
export function grollen(z: Zufall, dauer: number, h: Zeit, f: Zeit): Mono {
  const n = sek(dauer), lage = mono(n), a = kurve(n, z, 11), b = kurve(n, z, 27), stoesse = mono(n);
  for (let i = 0; i < n; i++) lage[i] = f(i / SR);
  for (let t = 0; t < n; t += z.warte(38) * SR) {
    const p = Math.floor(t), l = sek(z.von(0.012, 0.045)), g = z.von(0.3, 1) * z.wahl([-1, 1]);
    for (let i = 0; i < l && p + i < n; i++) stoesse[p + i] += g * Math.sin((2 * Math.PI * i) / l) * Math.sin((Math.PI * i) / l);
  }
  const r = eins(filter(filter(rosa(n, z), 'tp', lage, 0.7, false, 2), 'hp', 32)), s = eins(filter(stoesse, 'tp', lage, 0.7));
  return auf(r.map((x, i) => (0.75 * x + 0.65 * s[i]) * Math.exp(0.22 * a[i] + 0.16 * b[i]) * h(i / SR)));
}

/** Glättet einen Pegelverlauf vorwärts und rückwärts (ohne Versatz); zeit = Zeitkonstante (s). */
function glatt(e: Mono, zeit: number): Mono {
  const y = e.slice(), k = 1 - Math.exp(-1 / (zeit * SR));
  for (let st = 0; st < 2; st++) {
    let a = y[0]; for (let i = 0; i < y.length; i++) y[i] = a += k * (y[i] - a);
    a = y[y.length - 1]; for (let i = y.length - 1; i >= 0; i--) y[i] = a += k * (y[i] - a);
  }
  return y;
}

/** Teilt durch den eigenen Pegel: Rauschen, das gleichmäßig strömt statt zu pochen. */
function ebne(x: Mono): Mono {
  const e = glatt(x.map((v) => v * v), 0.012);
  return eins(x.map((v, i) => v / Math.sqrt(e[i] + 1e-7) ** 0.95));
}

export interface Rauschen { /** Hochpass (Hz) */ hp: number; /** Unruhe je Sekunde (400 = Struktur unter 5 ms) */ fein?: number; /** Stärke der Unruhe */ tief?: number; /** weißes statt rosa Rauschen */ hell?: boolean; /** glättet zufällige Schwankungen, damit nichts pocht */ eben?: boolean }

/** Rauschen ohne einzelne Schläge: Tiefpass f und Stärke h über die Zeit. */
export function rausch(z: Zufall, dauer: number, f: Zeit, h: Zeit, o: Rauschen): Mono {
  const n = sek(dauer), lage = mono(n), a = kurve(n, z, o.fein ?? 5), g = o.tief ?? 0.25;
  for (let i = 0; i < n; i++) lage[i] = f(i / SR);
  const roh = eins(filter(filter(o.hell ? weiss(n, z) : rosa(n, z), 'tp', lage, 0.6, false, 2), 'hp', o.hp, 0.6)), r = o.eben ? ebne(roh) : roh;
  return r.map((x, i) => 0.25 * x * Math.exp(g * a[i]) * h(i / SR) * Math.min(1, (n - 1 - i) / 480));
}

/** Breites Rollen: vier unabhängige Rauschspuren über das Stereobild, deren Stärken langsam gegeneinander wandern. */
export function breit(b: Buehne, z: Zufall, ab: number, dauer: number, f: Zeit, h: Zeit, o: { hp: number; g: number; hall: number }): void {
  const n = sek(dauer), w = kurve(n, z, 1.1);
  for (const [pan, seite] of [[-0.95, -1], [-0.35, -0.5], [0.35, 0.5], [0.95, 1]]) {
    const x = rausch(z, dauer, f, h, { hp: o.hp, fein: 4, tief: 0.12, eben: true });
    b.setze(x.map((v, i) => v * Math.exp(0.45 * seite * w[i])), ab, { pan, g: o.g / 2, hall: o.hall });
  }
}

/** Zieht den schnellen Pegel beider Kanäle auf seinen langsamen Verlauf (höchstens etwa 10 dB), mit Übergang `ein` (s). */
function ebneBand(l: Mono, r: Mono, langsam: number, ein: number): void {
  const n = l.length, e = mono(n);
  for (let i = 0; i < n; i++) e[i] = 0.35 * (l[i] ** 2 + r[i] ** 2) + 0.3 * (l[i] + r[i]) ** 2 + 1e-12;
  const schnell = glatt(e, 0.0045), ruhig = glatt(schnell.map((v) => Math.log(v)), langsam);
  for (let i = 0; i < n; i++) { const g = Math.exp(klemme(0.5 * (ruhig[i] - Math.log(schnell[i])), -1.2, 1.2) * Math.min(1, i / SR / ein)); l[i] *= g; r[i] *= g; }
}

/**
 * Nimmt dem fertigen Klang ab der Zeit `ab` (s) das zufällige Pochen, unter und über 120 Hz getrennt: Der Pegel folgt nur noch dem
 * langsamen Verlauf (`langsam` in Sekunden). `ein` = Übergang (s).
 */
export function glaette(s: Stereo, ab: number, langsam: number, ein: number): Stereo {
  const o = sek(ab), hoch = [s.l, s.r].map((x) => filter(x, 'hp', 120, 0.707).slice(o)), tief = [s.l, s.r].map((x, k) => x.slice(o).map((v, i) => v - hoch[k][i]));
  for (const [l, r] of [hoch, tief]) ebneBand(l, r, langsam, ein);
  [s.l, s.r].forEach((x, k) => { for (let i = 0; i < hoch[k].length; i++) x[o + i] = hoch[k][i] + tief[k][i]; });
  return s;
}
