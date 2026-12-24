// Farn: am Weg als kleine Büschel (Art „gras“), ganz vorn unscharf und dunkel zusammen mit Ranken und Tropfsteinen (Art „vorn“).
import { Bild, halm, klemme, rausch, strich, weich, zufall, zug, type Ebenen, type RGB } from '../../core';
import { Tonbild } from '../landscape/toneImage';
import { familie } from './common';
import { haengt } from './vines';

type Knoten = [number, number, number];
interface Wedel { mitte: Knoten[]; fiedern: { x: number; y: number; w: number; l: number; t: number; licht: number; kr: number }[] }

/** Verlauf eines Wedels: gebogene Mittelrippe, schmale Fiedern mit Lücken, zur Spitze kleiner. `neig` -1..1. */
function wedel(x: number, y: number, lang: number, neig: number, r: () => number): Wedel {
  const n = Math.round(9 + lang / 7), p: Knoten[] = [], q: Wedel = { mitte: p, fiedern: [] }, bogen = 0.75 + 0.5 * r(), seite = neig >= 0 ? 1 : -1;
  let X = x, Y = y, w = -1.57 + neig * 0.55;
  for (let i = 0; i <= n; i++) {
    p.push([X, Y, (lang / 80) * (1 - i / (n + 1)) + 0.4]);
    w += ((seite * (0.35 + Math.abs(neig)) * bogen * 1.5) / n) * (0.35 + (1.5 * i) / n);
    X += (Math.cos(w) * lang) / n;
    Y += (Math.sin(w) * lang) / n;
  }
  for (let i = 2; i < n; i++) for (const s of [-1, 1]) {
    const t = i / n, a = Math.atan2(p[i + 1][1] - p[i - 1][1], p[i + 1][0] - p[i - 1][0]), l = lang * 0.095 * Math.sin(Math.PI * (0.16 + 0.84 * t)) ** 0.8 * (0.8 + 0.35 * r()) + 1, v = a + s * (1.15 - 0.35 * t);
    if (r() > 0.05) q.fiedern.push({ x: p[i][0] + Math.cos(v) * l, y: p[i][1] + Math.sin(v) * l, w: v, l, t, licht: klemme(0.7 * t * r() + (s * neig < 0 ? 0.3 : 0.08)), kr: s * 0.25 });
  }
  return q;
}

type Busch = readonly [hoch: number, zahl: number, seed: number];

function farn([hoch, zahl, seed]: Busch): Ebenen {
  const w = Math.ceil(hoch * 3.2), h = Math.ceil(hoch * 1.3) + 6, b = new Tonbild(w, h, false, true), r = zufall(seed), fy = h - 5;
  for (let i = 0; i < zahl; i++) {
    const u = ((i + 0.5) / zahl) * 2 - 1, q = wedel(w / 2 + u * hoch * 0.25, fy + 2, hoch * (0.7 + 0.45 * r()), u * 0.95 + (r() - 0.5) * 0.4, r), hell = 0.45 + 0.4 * r();
    b.zug(q.mitte, () => [0.06, hell * 0.5, 0.2], 0.95);
    q.fiedern.forEach((f, k) => b.strich(f.x, f.y, f.w, f.l, Math.max(0.8, f.l * 0.2), [0.05 + 0.08 * f.licht, hell * (0.35 + f.licht), 0.35], 0.95, k, { form: 1, var: 0.1, kr: f.kr }));
  }
  return { farbe: b.ebene(), fx: w / 2, fy };
}

const FARN: Busch[] = [[36, 6, 401], [24, 5, 412], [46, 7, 423], [30, 8, 434]];

const UNSCHARF = 2, grau = (t: number): RGB => [t, t, t];

/** Dunkle Farngruppe am unteren Bildrand, dazwischen lange Halme. */
function vornFarn([hoch, breit, seed]: Busch): Ebenen {
  const w = breit * 2 + hoch * 2, h = Math.ceil(hoch * 1.2) + 30, b = new Bild(w, h), r = zufall(seed), fy = h - 14, n = Math.round(4 + breit / 26);
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.15 + 0.7 * r()) / n) * 2 - 1, q = wedel(w / 2 + u * breit, fy + 6 + r() * 8, hoch * (0.45 + 0.7 * r() ** 1.3) * (1 - 0.3 * Math.abs(u)), u * 0.75 + (r() - 0.5) * 0.7, r);
    zug(b, q.mitte, (t) => grau(0.4 * t));
    q.fiedern.forEach((f, k) => strich(b, f.x, f.y, f.w, f.l, Math.max(0.9, f.l * 0.17), grau(klemme(0.1 + f.licht)), 1, k, { form: 1, var: 0.1, kr: f.kr }));
  }
  for (let i = 0; i < breit / 7; i++) {
    const u = r() * 2 - 1, l = hoch * (0.2 + 0.5 * r());
    halm(b, w / 2 + u * breit * 1.2, fy + 10, l, (u + r() - 0.5) * l * 0.6, 1.3 + r() * 1.6, (t) => grau(t * 0.6));
  }
  return { farbe: weich(b, UNSCHARF), fx: w / 2, fy };
}

/** Dunkle Ranken und ein Bündel Tropfsteine von oben: Länge, halbe Breite, Zufall. */
function vornOben([lang, breit, seed]: Busch): Ebenen {
  const w = breit * 2 + 80, b = new Bild(w, lang + 40), r = zufall(seed), mitte = w / 2;
  for (let i = 0; i < 5; i++) {
    const u = (i / 4) * 2 - 1, haupt = i === 2, l = lang * 0.62 * (haupt ? 1 : 0.3 + 0.5 * r()), d = breit * (haupt ? 0.34 : 0.24), x = mitte + u * breit * 0.6;
    zug(b, Array.from({ length: 13 }, (_v, k): Knoten => {
      const t = k / 12;
      return [x + u * breit * 0.2 * (1 - t) + (rausch(t * 5, i, seed) - 0.5) * breit * 0.12, l * t, d * ((1 - t) ** 0.75 + 0.5 * Math.exp(-t * 5)) * (1 + 0.16 * Math.sin(t * 40 + i)) + 1];
    }), (t) => grau(t * 0.4));
  }
  for (let i = 0; i < 4; i++) {
    const l = lang * (0.45 + 0.5 * r()), p = haengt(mitte + ((i + 0.5) / 2 - 1) * breit * 1.1, 0, l, 2.2, r);
    zug(b, p, (t) => grau(t * 0.5));
    for (let k = 0; k < l / 6; k++) {
      const [x, y] = p[Math.floor(r() * p.length)], s = r() < 0.5 ? -1 : 1, blatt = 6 + r() * 7, v = 1.57 - s * (0.5 + r() * 0.7);
      strich(b, x + Math.cos(v) * blatt, y + Math.sin(v) * blatt + r() * 10, v, blatt, blatt * 0.4, grau(r()), 1, k, { form: 1 });
    }
  }
  return { farbe: weich(b, UNSCHARF), fx: mitte, fy: 0 };
}

const VORN_FARN: Busch[] = [[215, 120, 501], [140, 150, 512], [180, 90, 523]], VORN_OBEN: Busch[] = [[330, 90, 531], [240, 120, 542], [290, 60, 553]];
export const farne = [...familie('farn', FARN, farn), ...familie('vorn-farn', VORN_FARN, vornFarn), ...familie('vorn-oben', VORN_OBEN, vornOben)];
