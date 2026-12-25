// Zeichen an den Inseln: Banner der abgeschlossenen, Goldsiegel der gewählten Insel, Leuchtring unter dem Zeiger, Perlen und Funken der Route.
import { Bild, Blatt, fbm, glatt, glied, klemme, kurve, mix3, zufall, type Ebenen, type Gl, type Pt } from '../../core';
import { gold, GOLD, GOLD_H, KOENIGSBLAU, krone, oval, praege, PURPUR, tuchton, type P2 } from './metal';

/** Banner des Königshauses an goldener Stange, Fuß am Boden; `phase` bewegt das Tuch. */
export function maleBanner(phase: number): Ebenen {
  const b = new Blatt(86, 112, 3, -18, -106), v = (x: number, y: number): P2 => [x + Math.sin(phase + y * 0.05) * x * 0.03, y + Math.sin(x * 0.11 - phase) * (0.6 + x * 0.05)];
  const rand = (d: number): Pt[] => {
    const o: Pt[] = [];
    for (let i = 0; i <= 8; i++) o.push([...v(1 + d + (i * (48 - 2 * d)) / 8, -94 + d), i % 8 ? 0 : 1]);
    for (let i = 1; i <= 5; i++) o.push([...v(49 - d, -94 + d + (i * 46) / 5), i === 5 ? 1 : 0]);
    o.push([...v(25, -36 - d * 1.6), 1], [...v(1 + d, -48 + d), 1]);
    return o;
  };
  b.form(glied([[0, 2, 2], [0, -98, 1.7]]), gold(-100, 0, { rund: 2 }));
  b.form(kurve(rand(0), true, 4), { ...gold(-94, -40), rund: 5 });
  b.form(kurve(rand(2.6), true, 4), { f: tuchton(KOENIGSBLAU), rund: 9, ao: 0.3, aoR: 2, win: 1.5 });
  for (let i = 1; i < 5; i++) b.wulst(glied([[...v(i * 10, -92), 1.6], [...v(i * 10 + 1, -46), 2.4]] as Gl[]), Math.sin(phase + i * 1.4) * 0.8, 4, Math.sin(phase + i * 1.4) * 0.12);
  const [kx, ky] = v(25, -66);
  krone(b, kx, ky, 13);
  b.form(oval(0, -101, 3.4), gold(-105, -97, { rund: 2 }));
  return praege(b, [0, 0], 2.4, 0.5);
}

/** Goldsiegel: Münzrand, blaues Feld, Krone, zwei Bänder. */
export function maleSiegel(): Ebenen {
  const b = new Blatt(104, 124, 3, -52, -52), zackig = Array.from({ length: 64 }, (_v, i): P2 => { const w = (i / 64) * 6.28318, r = i % 2 ? 45 : 41.5; return [Math.cos(w) * r, Math.sin(w) * r]; });
  for (const q of [-1, 1]) b.form(kurve([[q * 6, 24, 1], [q * 26, 30, 1], [q * 31, 66, 1], [q * 20, 58, 1], [q * 11, 68, 1]], true, 5), { f: tuchton(PURPUR), rund: 6, ao: 0.4, aoR: 4, win: 1.5 });
  b.form(zackig, gold(-46, 46, { rund: 5, ao: 0.6, aoR: 6 }));
  b.form(oval(0, 0, 36), gold(-36, 36, { rund: 4, flach: -0.8, ao: 0.3 }));
  b.form(oval(0, 0, 31.5), { f: tuchton(KOENIGSBLAU, 0.5), rund: 14, ao: 0.5, aoR: 3, glanz: 0.3 });
  for (let i = 0; i < 24; i++) b.form(oval(Math.cos(i * 0.2618) * 34, Math.sin(i * 0.2618) * 34, 1.4, 1.4, 10), gold(-36, 36, { rund: 1, ao: 0.4, aoR: 1 }));
  krone(b, 0, 3, 19);
  return praege(b, [0, 0], 4, 0.6);
}

/** Funken auf dem Leuchtring: Winkel, Abstand und Takt je Funke. */
const FUNKEN = (() => { const r = zufall(17); return Array.from({ length: 46 }, () => [r() * 6.28318, 0.965 + r() * 0.1, r(), 1 + Math.floor(r() * 2)]); })();

/** Kleiner Lichtstern mit vier Strahlen. */
function stern(m: Bild, x: number, y: number, hell: number): void {
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
    const f = klemme(Math.exp(-(i * i + j * j) / 2.6) + klemme(1 - Math.abs(i * j) * 2 - (Math.abs(i) + Math.abs(j)) / 5) * 0.6) * hell;
    if (f > 0.02) m.punkt(x + i, y + j, [1, 0.96, 0.8], f);
  }
}

/** Leuchtring auf dem Wasser: Lichtband mit zwei umlaufenden Schweifen und Funken; `t` 0..1 im Umlauf. */
export function maleRing(t: number, rx: number, ry: number): Ebenen {
  const w = Math.ceil(rx * 2.4), h = Math.ceil(ry * 2.5), m = new Bild(w, h), puls = 0.5 + 0.5 * Math.sin(t * 6.28318);
  m.fuelle((x, y) => {
    const u = (x + 0.5 - w / 2) / rx, v = (y + 0.5 - h / 2) / ry, r = Math.hypot(u, v), a = Math.atan2(v, u), d = Math.abs(r - 1), zug = (((a / 3.14159 - t) % 1) + 1) % 1, lauf = zug ** 2 * glatt(1, 0.86, zug);
    const kern = glatt(0.015 + lauf * 0.016, 0.006, d), schein = Math.exp(-d * (17 - puls * 4)) * 0.75, innen = r < 1 ? 0.26 * glatt(0.55, 1, r) : 0, alles = klemme(kern * (0.8 + 0.2 * lauf) + schein * (0.6 + 0.5 * lauf) + innen);
    return alles > 0.006 ? [...mix3([1, 0.62, 0.2], [1, 0.95, 0.74], klemme(kern * 0.8 + lauf * 0.3)), alles] as [number, number, number, number] : null;
  });
  for (const [w0, q, takt, n] of FUNKEN) {
    const a = Math.max(0, Math.sin((t * n + takt) * 6.28318)), x = w / 2 + Math.cos(w0) * rx * q, y = h / 2 + Math.sin(w0) * ry * q - a * 3;
    if (a > 0.05) stern(m, x, y, a);
  }
  return { farbe: m, fx: w / 2, fy: h / 2 };
}

/** Lichtperle der Route, flach auf dem Wasser; `an` 0..1 wie hell sie steht. */
export function malePerle(an: number): Ebenen {
  const n = 52, m = new Bild(n, 34).fuelle((x, y) => {
    const u = (x + 0.5 - 26) / 26, v = (y + 0.5 - 17) / 17, r = Math.hypot(u, v), kern = glatt(0.27 + an * 0.05, 0.17, r), a = klemme(kern * (0.7 + an * 0.3) + Math.exp(-r * 4.2) * (0.3 + an * 0.9) * glatt(1, 0.7, r));
    return a > 0.004 ? [...mix3(GOLD, GOLD_H, klemme(kern + an * 0.25)), a] as [number, number, number, number] : null;
  });
  return { farbe: m, fx: 26, fy: 17 };
}

/** Gischtfleck der Kielspur: wird mit dem Alter `t` 0..1 breiter und blasser. */
export function maleGischt(t: number, keim: number): Ebenen {
  const w = 72, h = 46, r = zufall(keim), ox = r() * 90, m = new Bild(w, h).fuelle((x, y) => {
    const u = (x + 0.5 - w / 2) / (w / 2), v = (y + 0.5 - h / 2) / (h / 2), d = Math.hypot(u, v) / (0.42 + 0.55 * t), n = fbm(x / 7 + ox, y / 4.4, 4, keim), loch = glatt(0.3 + t * 0.26, 0.56 + t * 0.2, n + (1 - d) * 0.22);
    const a = loch * glatt(1, 0.45, d) * (1 - t) ** 1.2 * 0.95;
    return a > 0.004 ? [0.97, 0.93, 0.88, a] : null;
  });
  return { farbe: m, fx: w / 2, fy: h / 2 };
}
