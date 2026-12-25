// Schmuck der Karte: Titelband, Namensband, Kompassrose, Ecken und Leisten des Rahmens. Schrift setzt das Spiel darauf.
import { Bild, Blatt, fbm, glied, klemme, kurve, lege, mix3, type Ebenen, type Gl, type Pt, type RGB } from '../../core';
import { ELFENBEIN, gold, GOLD_D, KOENIGSBLAU, krone, NACHTBLAU, oval, praege, tuchton, type P2 } from './metal';

/** Geschwungenes Band: Mitte bw × bh, gefaltete Enden. Fußpunkt ist die Mitte des Schriftfelds. */
export function maleTitelband(bw: number, bh: number, mitKrone: boolean): Ebenen {
  const ende = bh * 1.15, W = bw + ende * 2 + 12, b = new Blatt(W, bh * 2.1, 2, -W / 2, -bh * 1.25), bogen = (x: number) => (x / (bw / 2)) ** 2 * bh * 0.09;
  const streifen = (x0: number, x1: number, o: number, u: number, d: number): Pt[] => {
    const p: Pt[] = [], n = 14;
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; p.push([x, o + bogen(x) + d, i % n ? 0 : 1]); }
    for (let i = n; i >= 0; i--) { const x = x0 + ((x1 - x0) * i) / n; p.push([x, u + bogen(x) - d, i % n ? 0 : 1]); }
    return p;
  };
  for (const q of [-1, 1]) {
    const x = (q * bw) / 2, s = (u: number, v: number): Pt => [x + q * u, v, 1], f = (d: number): Pt[] => [s(-bh * 0.3, -bh * 0.2 + d), s(ende - d * 2.2, -bh * 0.16 + d), s(ende * 0.72 - d * 1.4, bh * 0.3), s(ende - d * 2.2, bh * 0.74 - d), s(-bh * 0.3, bh * 0.7 - d)];
    b.form(kurve(f(0), true, 4), gold(-bh * 0.2, bh * 0.75, { rund: 3 }));
    b.form(kurve(f(3), true, 4), { f: tuchton(NACHTBLAU, 0.4), rund: 12, ao: 0.3, aoR: 2, lk: 0.8 });
    b.form(kurve([s(-bh * 0.02, bh * 0.5), s(-bh * 0.3, bh * 0.52), s(-bh * 0.3, bh * 0.72)], true, 3), { f: [0.03, 0.05, 0.1], rund: 3, ao: 0 });
  }
  b.form(kurve(streifen(-bw / 2, bw / 2, -bh / 2, bh / 2, 0), true, 3), gold(-bh / 2, bh / 2, { rund: 4, ao: 0.6, aoR: 8 }));
  b.form(kurve(streifen(-bw / 2 + 4, bw / 2 - 4, -bh / 2, bh / 2, 4), true, 3), { f: (x, y) => mix3(tuchton(KOENIGSBLAU, 0.45)(x, y), NACHTBLAU, klemme(Math.abs(x) / bw + 0.12)), rund: 20, ao: 0.4, aoR: 3, win: 0 });
  for (const v of [-1, 1]) b.strich(Array.from({ length: 13 }, (_v, i): Gl => { const x = (i / 12 - 0.5) * (bw - 30); return [x, v * (bh / 2 - 9) + bogen(x), 0.8]; }), [0.86, 0.66, 0.32], { glanz: 0.8 });
  if (mitKrone) krone(b, 0, -bh * 0.74, bh * 0.36);
  return praege(b, [0, 0], 5, 0.55);
}

/** Schmales dunkles Band für Inselnamen, läuft an den Seiten aus; `mitte` bleibt beim Dehnen glatt. */
export function maleNamensband(bw: number, bh: number): Ebenen {
  const b = new Blatt(bw + 60, bh + 20, 2, -bw / 2 - 30, -bh / 2 - 10), form = (d: number): Pt[] => [[-bw / 2 - bh * 0.42 + d * 1.5, 0, 1], [-bw / 2 + d * 0.4, -bh / 2 + d, 1], [bw / 2 - d * 0.4, -bh / 2 + d, 1], [bw / 2 + bh * 0.42 - d * 1.5, 0, 1], [bw / 2 - d * 0.4, bh / 2 - d, 1], [-bw / 2 + d * 0.4, bh / 2 - d, 1]];
  b.form(kurve(form(0), true, 3), gold(-bh / 2, bh / 2, { rund: 2 }));
  b.form(kurve(form(1.8), true, 3), { f: tuchton(NACHTBLAU, 0.3), rund: 6, ao: 0.3, aoR: 2, win: 0 });
  for (const q of [-1, 1]) b.form(kurve([[q * (bw / 2 + bh * 0.42) - 5, 0, 1], [q * (bw / 2 + bh * 0.42), -5, 1], [q * (bw / 2 + bh * 0.42) + 5, 0, 1], [q * (bw / 2 + bh * 0.42), 5, 1]], true, 2), gold(-5, 5, { rund: 2 }));
  return praege(b, [0, 0], 4, 0.5);
}

/** Zacke der Kompassrose: linke Hälfte hell, rechte dunkel. */
function zacke(b: Blatt, w: number, l: number, breit: number, hell: RGB | null): void {
  const c = Math.cos(w), s = Math.sin(w), p = (u: number, v: number): P2 => [u * c - v * s, u * s + v * c];
  for (const q of [-1, 1]) {
    const f = [p(0, 0), p(breit * 1.1, q * breit), p(l, 0)];
    b.form(f, hell ? { f: q < 0 ? hell : mix3(hell, [0.1, 0.12, 0.2], 0.55), rund: 2, ao: 0.3, aoR: 2 } : { ...gold(-l, l), f: q < 0 ? [0.98, 0.8, 0.42] : GOLD_D, rund: 2, ao: 0.3, aoR: 2 });
  }
}

/** Kompassrose mit Ring, Teilstrichen und Krone im Norden. */
export function maleKompass(r: number): Ebenen {
  const b = new Blatt(r * 2.5, r * 2.75, 2, -r * 1.25, -r * 1.48);
  b.form([...oval(0, 0, r * 0.8, r * 0.8, 72)], { f: (x, y) => mix3(NACHTBLAU, KOENIGSBLAU, 0.35 + fbm(x / 20, y / 20, 3, 4) * 0.5), rund: 20, ao: 0, a: 0.82 });
  const ring = (q: number, d: number) => { const p = oval(0, 0, q, q, 60).map(([x, y]): Gl => [x, y, d]); b.form(glied([...p, p[0]], 3), gold(-q, q, { rund: d, ao: 0.5, aoR: 3 })); };
  ring(r * 0.82, 3.4);
  ring(r * 0.68, 1.1);
  for (let i = 0; i < 72; i++) { const w = i * 0.0872665, a = i % 6 ? 0.75 : 0.71; b.strich([[Math.cos(w) * r * a, Math.sin(w) * r * a, 0.7], [Math.cos(w) * r * 0.79, Math.sin(w) * r * 0.79, 0.7]], [0.92, 0.74, 0.4]); }
  for (let i = 0; i < 8; i++) zacke(b, i * 0.785398 + 0.392699, r * 0.5, r * 0.055, ELFENBEIN);
  for (let i = 0; i < 4; i++) zacke(b, i * 1.570796 + 0.785398, r * 0.66, r * 0.1, ELFENBEIN);
  for (let i = 0; i < 4; i++) zacke(b, i * 1.570796 - 1.570796, r * (i ? 1.02 : 1.08), r * 0.135, null);
  b.form(oval(0, 0, r * 0.1), gold(-r * 0.1, r * 0.1, { rund: 4 }));
  krone(b, 0, -r * 1.2, r * 0.17);
  return praege(b, [0, 0], 5, 0.5);
}

/** Zeichen am Bildrand „hier geht es weiter“: goldener Winkel mit Stein, zeigt nach links (`q` = -1) oder rechts (1). Fußpunkt ist die Mitte. */
export function maleWeiter(q: number): Ebenen {
  const b = new Blatt(72, 96, 2, -36, -48), winkel = (x: number, g: number, d: number): P2[] => [[q * x, 0], [q * (x - g * 0.62), -g], [q * (x - g * 0.62 - d * 0.5), -g + d * 0.35], [q * (x - d * 1.5), 0], [q * (x - g * 0.62 - d * 0.5), g - d * 0.35], [q * (x - g * 0.62), g]];
  b.form(winkel(26, 34, 11), gold(-34, 34, { rund: 4, ao: 0.6, aoR: 5 }));
  b.form(winkel(6, 20, 6), gold(-20, 20, { rund: 2.4 }));
  b.form([[q * -14, -7], [q * -7, 0], [q * -14, 7], [q * -21, 0]], gold(-6, 6, { rund: 2 }));
  b.form(oval(q * -14, 0, 3), { f: tuchton(KOENIGSBLAU), rund: 2, glanz: 1, ao: 0.4, aoR: 2 });
  return praege(b, [0, 0], 5, 0.6);
}

/** Ranke mit Blättern vom Eckpunkt aus. */
function ranke(b: Blatt, l: number, tausch: boolean): void {
  const p = (u: number, v: number): P2 => (tausch ? [v, u] : [u, v]), linie: Gl[] = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; linie.push([...p(26 + t * l, 26 + Math.sin(t * 7.2) * 13 * (1 - t * 0.7)), 2.6 * (1 - t * 0.75)]); }
  b.form(glied(linie), gold(0, 60, { rund: 2 }));
  for (let i = 1; i < 9; i++) {
    const t = i / 9.4, u = 26 + t * l, v = 26 + Math.sin(t * 7.2) * 13 * (1 - t * 0.7), q = i % 2 ? 1 : -1, g = 15 * (1 - t * 0.55);
    b.form(kurve([[...p(u, v), 1], p(u + g * 0.5, v + q * g * 0.75), [...p(u + g * 1.3, v + q * g * 0.8), 1], p(u + g * 0.9, v + q * g * 0.18)], true, 5), gold(v - g, v + g, { rund: 2.4 }));
  }
}

/** Ecke des Rahmens oben links, G × G Punkte; die anderen drei entstehen durch Spiegeln. */
export function maleEcke(g: number): Ebenen {
  const b = new Blatt(g + 40, g + 40, 2, 0, 0);
  for (const [v, d] of [[11, 2.2], [18, 0.9]]) for (const t of [false, true]) b.form(glied([[v, v, d], [t ? v : g + 60, t ? g + 60 : v, d]]), gold(4, 24, { rund: 2 }));
  ranke(b, g * 0.62, false);
  ranke(b, g * 0.62, true);
  b.form(kurve([[24, 6, 1], [42, 24, 1], [24, 42, 1], [6, 24, 1]], true, 3), gold(4, 44, { rund: 4, ao: 0.6, aoR: 4 }));
  b.form(oval(24, 24, 8), { f: tuchton(KOENIGSBLAU), rund: 6, glanz: 1, ao: 0.5, aoR: 3 });
  // mit Überstand gemalt, damit die Leiste ohne Naht anschließt
  const q = praege(b, [0, 0], 4, 0.5).farbe, o = new Bild(g, g);
  lege(o, q, 0, 0);
  return { farbe: o, fx: 0, fy: 0 };
}

/** Leiste zwischen den Ecken, beliebig dehnbar und ohne Naht: gemalt mit Überlänge, dann das Mittelstück ausgeschnitten. */
export function maleLeiste(l: number, senkrecht: boolean): Ebenen {
  const z = 40, L = l + z * 2, b = senkrecht ? new Blatt(28, L, 2, 0, 0) : new Blatt(L, 28, 2, 0, 0);
  for (const [v, d] of [[11, 2.2], [18, 0.9]]) b.form(glied(senkrecht ? [[v, -20, d], [v, L + 20, d]] : [[-20, v, d], [L + 20, v, d]]), gold(4, 24, { rund: 2 }));
  const q = praege(b, [0, 0], 4, 0.5).farbe, o = new Bild(senkrecht ? q.w : l, senkrecht ? l : q.h);
  // überall derselbe mittlere Schnitt, damit das Dehnen nichts verzieht
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) for (let c = 0; c < 4; c++) {
    let s = 0;
    for (let i = 0; i < 24; i++) s += senkrecht ? q.d[((z + i * 3) * q.w + x) * 4 + c] : q.d[(y * q.w + z + i * 3) * 4 + c];
    o.d[(y * o.w + x) * 4 + c] = s / 24;
  }
  return { farbe: o, fx: 0, fy: 0 };
}
