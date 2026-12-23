// Umhang: hängt an den Schultern, fällt lotrecht und weht im Lauf nach hinten; je tiefer, desto weiter schwingt er aus.
import { type Blatt, glied, klemme, kurve, mix, type Gl, type Pt, type RGB } from '../../core';
import { type Paar, stoff } from './cloth';
import { F, G, type Abb, type Gerippe } from './pose';

const AB = 300;
const ACHSE = 352;
const GRAD = Math.PI / 180;
/** Vorbildmaße → Welt; `h.weh` ist der Winkel am Rücken (negativ = nach hinten). Die Bahn dreht sich mit, damit sie im Wind breit bleibt. */
export function umhangkreuz(g: Gerippe, welle = 0): Abb {
  const R = g.rumpf, [ox, oy] = R(ACHSE, AB), winkel = (v: number) => (g.h.weh * (0.7 + 1.4 * klemme(v, 0, 1.1)) + welle * Math.sin(v * 5.2 + g.h.weh * 0.12)) * GRAD;
  return (x, y) => {
    if (y <= AB) return R(x, y);
    const l = y - AB, N = 6, quer = x - ACHSE;
    let px = ox, py = oy;
    for (let i = 0; i < N; i++) {
      const w = winkel(((i + 0.5) * l) / N / 500);
      px += (Math.sin(w) * l) / N;
      py += (Math.cos(w) * l) / N;
    }
    const w = winkel(l / 500) * 0.8, o = R(x, AB), t = klemme(l / 90);
    return [mix(o[0] + px - ox, px + quer * Math.cos(w), t), Math.min(mix(o[1] + py - oy, py - quer * Math.sin(w), t), -6)];
  };
}

export interface Umhang { stoff: Paar; saum?: RGB; futter?: Paar; /** Länge bis y und Breite am Saum. */ bis?: number; breit?: number; seed?: number }

export function umhang(b: Blatt, g: Gerippe, o: Umhang): void {
  const U = umhangkreuz(g, 5), y = o.bis ?? 800, w = o.breit ?? 110, m = g.rumpf(360, 320), l = 344 - w * 1.05, r = l + w, form: Pt[] = [[352, 234], [424, 238], [410, 330], [370, 480], [r + 14, y - 160], [r + 6, y, 1], [r - w * 0.36, y - 18], [l + w * 0.36, y + 6], [l - 6, y - 4, 1], [l + 6, y - 180], [268, 440], [304, 300]];
  b.form(kurve(F(form, U)), { f: stoff(o.stoff, 50, o.seed ?? 5, m), rund: 38, ao: 0.5, win: 1.75 });
  const zuege: Gl[][] = [[[346, 280, 6], [294, 520, 12], [l + w * 0.18, y - 20, 13]], [[362, 280, 6], [316, 520, 11], [l + w * 0.42, y - 20, 12]], [[380, 280, 6], [340, 520, 11], [l + w * 0.68, y - 20, 12]], [[396, 300, 5], [360, 520, 9], [l + w * 0.9, y - 24, 10]]];
  zuege.forEach((z, i) => b.wulst(glied(G(z, U)), i % 2 ? -0.62 : 0.62, 11, i % 2 ? -0.24 : 0.13));
  if (o.saum) b.strich(G([[l, y - 12, 8], [l + w * 0.36, y - 3, 9], [r - w * 0.36, y - 26, 9], [r + 2, y - 10, 8]], U), o.saum, { glanz: 0.7, ao: 0.3, aoR: 6 });
}
