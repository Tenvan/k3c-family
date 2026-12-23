// Horn in der Ferne, für die Warnung.
import { SR, Svf, Zufall, auf, klemme, kurve, mono, sek, type Mono } from '../dsp/field';

/** Blechbläserton: je lauter geblasen, desto mehr Obertöne; Höhe pendelt sich beim Ansatz ein. teile: [Beginn, Dauer, Hz] gebunden */
export function hornton(z: Zufall, noten: [number, number, number][], druck = 1): Mono {
  const ende = Math.max(...noten.map(([a, d]) => a + d)), n = sek(ende + 0.25), y = mono(n);
  noten.forEach(([ab, d, f], nr) => {
    const m = sek(d + 0.2), gebunden = nr > 0 && ab - (noten[nr - 1]![0] + noten[nr - 1]![1]) < 0.03, lang = kurve(m, z, 1.6), zit = kurve(m, z, 14), fein = kurve(m, z, 60), kmax = Math.min(24, Math.floor(5200 / f)), eigen = Array.from({ length: kmax + 1 }, () => kurve(m, z, 4));
    let ph = 0; const luft = new Svf();
    for (let i = 0; i < m; i++) {
      const t = i / SR, an = gebunden ? 0.06 : 0.17, L = klemme((t < an ? Math.sin((Math.PI / 2) * (t / an)) ** 1.4 * 0.8 : 0.8 + 0.24 * Math.sin(Math.PI * klemme((t - an) / (d - an), 0, 1) ** 0.8) ** 1.3) * (t > d - 0.35 ? Math.max(0, Math.cos((Math.PI / 2) * klemme((t - d + 0.35) / 0.42, 0, 1))) : 1), 0, 1) * (1 + 0.055 * lang[i]! + 0.018 * zit[i]!) * druck;
      const cent = (gebunden ? -22 : -48) * Math.exp(-t / 0.045) + 9 * Math.exp(-t / 0.13) * (1 - Math.exp(-t / 0.03)) + 0.9 * lang[i]! + 0.9 * zit[i]! + 0.8 * fein[i]! - 14 * klemme((t - d + 0.3) / 0.4, 0, 1) ** 2;
      ph += (2 * Math.PI * f * 2 ** (cent / 1200)) / SR; let s = 0;
      if (L > 0.001) for (let k = 1; k <= kmax; k++) { const fk = k * f, form = 1 / (1 + (fk / 620) ** 2.1); s += form * L ** (0.75 + 0.17 * k) * (1 + 0.07 * eigen[k]![i]!) * Math.sin(k * ph + 0.9 * k * k * 0.13); }
      if ((i & 31) === 0) luft.setze(f * 4, 1.2); luft.lauf(z.gauss()); y[sek(ab) + i]! += (s + luft.bp * 0.022 * L) * Math.min(1, (m - i) / 900);
    }
  });
  return auf(y);
}
