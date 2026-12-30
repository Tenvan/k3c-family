// Pferd: Hufe auf Erde und Gras, Leder und Zaumzeug, Gangarten als Schleifen.
import { SR, Zufall, type Mono, type Stereo, mono, sek, weiss, kurve, filter, moden, stoss, huelle, mal, plus, auf, spitze } from '../dsp/field';
import { Buehne, nah } from '../dsp/stage';
import { trittTief, type Tiefe } from './grounds';
export type Boden = 'erde' | 'gras';

/** Brösel: viele winzige Erdkörner oder Halme, dichter am Anfang */
function broesel(z: Zufall, dauer: number, zahl: number, f: [number, number], ms: [number, number]): Mono {
  const x = mono(sek(dauer) + 900);
  for (let k = 0; k < zahl; k++) {
    const ab = sek(dauer * z.roh() ** 1.8), n = Math.round((z.von(...ms) / 1000) * SR), r = filter(mal(weiss(n + 200, z), huelle(n + 200, 0.0004, n / SR)), 'bp', z.von(...f), 1.3), g = z.roh() ** 2;
    plus(x, r, ab, g);
  }
  return x;
}
/** Ein Huftritt. huf 0..3 gibt jedem Bein eine eigene Färbung, kraft etwa 0.6..1.2 */
export function tritt(z: Zufall, boden: Boden, huf = 0, kraft = 1): Mono {
  const eig = new Zufall(`huf${huf}`), h = eig.von(0.92, 1.09) * z.mal(1.025), x = mono(sek(0.42)), gras = boden === 'gras';
  const kontakt = (gras ? 2 : 1.5) * z.mal(1.12) / kraft ** 0.35;
  // Der hohle Huf klackt zwischen 500 und 1300 Hz, der weiche Boden schluckt Ton und Tiefe rasch: ohne das Klacken klingt es nach Sandsäcken (B-1560)
  const ms = [{ f: 121, t60: 0.04, a: 0.3 }, { f: 205, t60: 0.045, a: 0.6 }, { f: 330, t60: 0.04, a: 0.7 }, { f: 540, t60: 0.04, a: 1 }, { f: 820, t60: 0.036, a: gras ? 0.95 : 1.1 }, { f: 1250, t60: 0.022, a: gras ? 0.5 : 0.75 }, { f: 1900, t60: 0.012, a: gras ? 0.2 : 0.35 }];
  plus(x, auf(moden(stoss(kontakt, z, 0.25), ms.map((m) => ({ f: m.f * h * z.mal(1.04), t60: m.t60 * z.mal(1.12), a: m.a * z.mal(1.2) })), sek(0.25))), sek(0.03), kraft);
  // Erde wird gedrückt: kurzer, dunkler Rauschstoß; die Rauigkeit klingt schneller aus als das Tiefe
  const druck = auf(filter(mal(weiss(sek(0.16), z), huelle(sek(0.16), 0.004, gras ? 0.13 : 0.1)), 'bp', (gras ? 330 : 430) * h * z.mal(1.1), 0.6));
  plus(x, druck, sek(0.029), (gras ? 0.5 : 0.62) * kraft);
  if (gras) { // Halme streifen vor dem Aufsetzen und richten sich danach auf
    plus(x, auf(broesel(z, 0.09, 30, [1100, 3000], [2, 7])), 0, 0.13 * z.mal(1.25)); plus(x, auf(broesel(z, 0.17, 45, [900, 2700], [2, 8])), sek(0.05), 0.19 * z.mal(1.25));
  } else plus(x, auf(broesel(z, 0.15, 26, [700, 2300], [1, 5])), sek(0.034), 0.17 * z.mal(1.35) * kraft);
  // Abrollen über die Zehe, weicher und später
  const ab = z.von(0.085, 0.125);
  plus(x, auf(moden(stoss(9, z, 0.4), [{ f: 112 * h, t60: 0.07, a: 1 }, { f: 210 * h, t60: 0.045, a: 0.6 }], sek(0.2))), sek(ab), 0.1 * z.mal(1.3));
  plus(x, auf(filter(mal(weiss(sek(0.09), z), huelle(sek(0.09), 0.015, 0.07)), 'bp', 600 * h, 0.6)), sek(ab), (gras ? 0.12 : 0.1) * z.mal(1.3));
  return filter(filter(x, 'tp', gras ? 3000 : 3800, 0.6), 'hp', 85, 0.7);
}
/** Leder: viele kleine Haft-Gleit-Rucke in weichem, stark gedämpftem Material */
export function leder(z: Zufall, dauer = z.von(0.28, 0.6)): Mono {
  const n = sek(dauer), x = mono(n + sek(0.12)), w = kurve(n, z, 9), v = z.von(55, 85), b = z.von(110, 190), sp = z.von(0.3, 0.7); let t = 0;
  while (t < n) {
    const u = t / n, r = (v + (b - v) * Math.sin(Math.PI * u ** sp)) * Math.exp(0.25 * w[Math.floor(t)]!);
    plus(x, stoss(z.von(0.5, 1.4), z, 0.5), Math.floor(t), Math.sin(Math.PI * u) ** 0.8 * z.mal(1.8) * (z.roh() < 0.15 ? 0.1 : 1)); t += (SR / r) * z.mal(1.22);
  }
  const f = z.von(380, 520), ms = [1, 1.7, 2.45, 3.6, 5].map((k, i) => ({ f: f * k * z.mal(1.06), t60: 0.03 / (1 + 0.4 * i), a: 0.72 ** i * z.von(0.7, 1.3) }));
  return auf(filter(filter(moden(x, ms), 'tp', 2400, 0.6), 'hp', 180));
}
/** Zaumzeug: kleine Ringe und Schnallen stoßen leise aneinander */
export function zaum(z: Zufall, zahl = z.ganz(8, 15), dauer = z.von(0.3, 0.55)): Mono {
  const x = mono(sek(dauer + 0.5)), teile = [0, 1, 2].map(() => { const f = z.von(2100, 3300); return [1, 1.37, 1.51, 2.07, 2.63].map((k, i) => ({ f: f * k * z.mal(1.02), t60: z.von(0.05, 0.2) / (1 + 0.6 * i), a: 0.7 ** i * z.von(0.5, 1.3) })); });
  for (let k = 0; k < zahl; k++) { const ab = dauer * z.roh() ** 1.3; plus(x, moden(stoss(z.von(0.16, 0.4), z, 0.2), z.wahl(teile).map((m) => ({ ...m, a: m.a * z.mal(1.4) })), sek(0.42)), sek(ab), z.roh() ** 1.5 + 0.12); }
  const reib = auf(broesel(z, dauer, 30, [2200, 4200], [1, 3])); plus(x, reib, 0, 0.12 * spitze(x)); // leises Schaben der Schnallen
  return auf(filter(filter(x, 'tp', 5200, 0.6), 'hp', 900));
}
/** Gangart als Schleife. Raster ist fest (Schrittdauer mal Anzahl), nur die einzelnen Tritte streuen um wenige ms. */
const GANG = {
  schritt: { dauer: 1.12, zahl: 16, tritte: [[0, 0, 0.78], [0.235, 1, 0.95], [0.5, 2, 0.8], [0.738, 3, 1]], streu: 0.009 }, // Viertakt
  trab: { dauer: 0.76, zahl: 22, tritte: [[0, 0, 0.75], [0.016, 3, 0.95], [0.5, 2, 0.78], [0.517, 1, 1]], streu: 0.005 }, // Zweitakt, Diagonalpaare fast zugleich
  galopp: { dauer: 0.62, zahl: 26, tritte: [[0, 0, 0.75], [0.26, 2, 0.8], [0.282, 1, 0.95], [0.5, 3, 1.15]], streu: 0.006 }, // Dreitakt, danach Schwebe
} as const;
/** Unter Tage nur halb so viele Schritte (jede Ebene hat drei Gangarten, alle liegen entpackt im Speicher). Die Tritte halten Abstand zur Naht. */
export function gang(art: keyof typeof GANG, boden: Boden | Tiefe) {
  return (z: Zufall): Stereo => {
    const oben = boden === 'gras' || boden === 'erde', g = { ...GANG[art], zahl: oben ? GANG[art].zahl : GANG[art].zahl / 2 }, hall = oben ? 0.16 : 0.05;
    const huf = (nr: number, kraft: number) => (oben ? tritt(z, boden, nr, kraft) : trittTief(z, boden, nr, kraft));
    const n = sek(g.dauer * g.zahl), b = new Buehne(n, true), last = kurve(n, z, 0.5, true);
    for (let s = 0; s < g.zahl; s++) {
      const t0 = (s + 0.12) * g.dauer, m = 1 + 0.07 * last[sek(s * g.dauer)]!;
      for (const [p, nr, k] of g.tritte) b.setze(huf(nr, k * m * z.mal(1.09)), sek(t0 + p * g.dauer + z.gauss() * g.streu - 0.03), { pan: (nr % 2 ? 0.1 : -0.1) + (nr > 1 ? 0.05 : -0.05), g: k * m, hall });
      if (z.roh() < 0.5) b.setze(leder(z, z.von(0.14, 0.32)), sek(t0 + z.von(0.1, 0.3) * g.dauer), { pan: 0.05, g: 0.05 * z.mal(1.5), hall: 0.12 });
      if (z.roh() < 0.4) b.setze(zaum(z, z.ganz(2, 4), 0.12), sek(t0 + z.von(0.3, 0.7) * g.dauer), { pan: 0.3, g: 0.02 * z.mal(1.6), hall: 0.12 });
    }
    return b.fertig(nah(z));
  };
}
