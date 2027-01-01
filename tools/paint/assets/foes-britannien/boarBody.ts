// Leib des Wildebers: Schwarte mit groben Borsten, gesträubter Rückenkamm, kurze Läufe mit Schalen, abgebrochene Pfeile früherer Jäger und eine Spirale aus Waid.
import { fbm, glatt, glied, hex, klemme, kurve, mix3, zufall, type Gl, type Pt, type RGB } from '../../core';
import { bueschel, type Fellblatt } from '../foes/fur';
import { G, kreuz, strecke, zwischen, type P2 } from '../foes/rig';
import { huelle, type Huelle } from '../foes/wolfBody';
import type { Gerippe } from '../foes/wolfPose';
import { BORSTE, kopf, SCHWARTE, SCHWARTE_D, SCHWARTE_H } from './boarHead';

const LAUF = hex('#3a2820'), LAUF_D = hex('#120b0a'), SCHALE = hex('#8c7a66'), WAID = hex('#4690c0');
type Zufall = () => number;

/** Gespaltene Schale; w kippt sie über die Spitze. */
function schale(b: Fellblatt, [x, y]: P2, w: number, lk: number): void {
  const K = kreuz([x, y], (w * 180) / Math.PI);
  b.form(glied(G([[-24, -8, 9], [-32, 8, 6]], K)), { f: SCHALE, rund: 6, lk: lk * 0.7, ao: 0.3, aoR: 5 });
  for (const [dx, k] of [[14, 0.7], [0, 1]]) b.feinform(kurve(G([[dx - 18, -18, 1], [dx + 16, -16, 0], [dx + 38, 22, 1], [dx - 14, 23, 1]], K).map(([a, c, e]) => [a, c, e] as Pt)), { f: mix3(hex('#1d1512'), SCHALE, 0.45 * k), rund: 9, lk: lk * k, ao: 0.4, aoR: 5, glanz: 0.4 }, 0.7);
}

function vorderlauf(b: Fellblatt, k: P2[], w: number, nah: boolean): void {
  const lk = nah ? 1 : 0.55, [oben, bug, ell, hand, ball] = k, f = (_x: number, y: number): RGB => mix3(nah ? SCHWARTE : LAUF, nah ? LAUF : LAUF_D, glatt(-300, -120, y)), p: Gl[] = [[...bug, 92], [...ell, 76], [...zwischen(ell, hand, 0.5), 47], [...hand, 35], [...zwischen(hand, ball, 0.6), 25], [ball[0] - 4, ball[1] - 8, 24]];
  schale(b, ball, w, lk);
  const o = { f, rund: 36, lk, ao: nah ? 0.35 : 0.2, aoR: 20, win: 1.5 };
  if (nah) b.einblenden(glied(p), o, (_x, y) => glatt(150, 300, y - oben[1]));
  else b.form(glied(p), o);
  b.wulst(glied([[...zwischen(ell, hand, 0.2), 22], [...zwischen(ell, hand, 0.7), 14]]), 0.6, 14, 0.14).wulst(glied([[hand[0] + 8, hand[1], 12], [hand[0] + 8, hand[1] + 14, 10]]), 0.7, 8, 0.16);
}

function hinterlauf(b: Fellblatt, k: P2[], w: number, nah: boolean): void {
  const lk = nah ? 1 : 0.55, [h, knie, sprung, ball] = k, f = (_x: number, y: number): RGB => mix3(nah ? SCHWARTE : LAUF, nah ? LAUF : LAUF_D, glatt(-330, -130, y));
  schale(b, ball, w, lk);
  const p: Gl[] = [[h[0], h[1], 130], [...zwischen(h, knie, 0.55), 124], [...knie, 88], [...zwischen(knie, sprung, 0.6), 48], [...sprung, 34], [...zwischen(sprung, ball, 0.55), 25], [ball[0] - 4, ball[1] - 8, 24]], o = { f, rund: 52, lk, ao: nah ? 0.35 : 0.2, aoR: 24, win: 1.7 };
  if (nah) b.einblenden(glied(p), o, (_x, y) => glatt(-40, 110, y - h[1]));
  else b.form(glied(p), o);
  b.wulst(glied([[...zwischen(h, knie, 0.4), 46], [...knie, 34]]), 0.4, 30, 0.08);
}

/** Schwanz mit Quaste; `w` wie die Rute des Wolfs. */
function schwanz(b: Fellblatt, g: Gerippe, r: Zufall): void {
  const k = g.rute, p = k.slice(0, 4).map(([x, y], i) => [k[0][0] + (x - k[0][0]) * 0.72 + 8, k[0][1] + (y - k[0][1]) * 0.72 + 14, [17, 12, 9, 7][i]] as Gl), e = p[3], w = strecke([p[2][0], p[2][1]], [e[0], e[1]]);
  b.form(glied(p), { f: SCHWARTE_D, rund: 10, ao: 0.3 });
  for (let i = 0; i < 9; i++) bueschel(b, r, { ort: [e[0], e[1]], w: w + (r() - 0.5) * 0.9, l: 50 + 34 * r(), b: 7, grund: LAUF_D, licht: SCHWARTE_H, nk: 0.8 });
}

/** Borsten in Lagen vom Hinterteil zur Schulter, oben dunkel, am Bauch heller; der Kamm steht gesträubt. */
function borsten(b: Fellblatt, g: Gerippe, h: Huelle): void {
  const r = zufall(81), lagen = Array.from({ length: 300 }, () => ({ u: 0.02 + 0.95 * r(), v: -0.94 + 1.86 * r(), k: r() })).sort((x, y) => x.u - y.u);
  for (const { u, v, k } of lagen) {
    const schulter = glatt(0.5, 0.75, u);
    bueschel(b, r, { ort: h.haut(u, v), w: h.win(u) + Math.PI - 0.2 - 0.45 * klemme(v + 0.3) + (k - 0.5) * 0.3, l: 48 + 40 * k + 34 * schulter, b: 7.5, grund: v < -0.2 ? mix3(SCHWARTE_D, SCHWARTE, k * 0.7) : mix3(SCHWARTE_D, SCHWARTE, 0.3 + 0.7 * k), licht: k > 0.8 ? BORSTE : SCHWARTE_H, n: 2, nk: 0.36, deck: 0.86, bg: -0.12 });
  }
  const n = 74, { kamm } = g.o;
  for (let i = 0; i < n; i++) {
    const u = 0.04 + (0.94 * i) / n, auf = kamm * glatt(0.1, 0.6, u), k = r();
    bueschel(b, r, { ort: h.haut(u, -0.88 + 0.1 * k), w: h.win(u) + Math.PI + 0.2 + 0.85 * auf + (k - 0.5) * 0.3, l: (44 + 34 * k) * (1 + 1.15 * auf), b: 9, grund: SCHWARTE_D, licht: k > 0.35 ? BORSTE : SCHWARTE_H, n: 2, nk: 0.8, bg: -0.3 });
  }
}

/** Kürzere Borsten über Keule und Blatt, damit die Läufe aus demselben Fell wachsen. */
function schenkelborsten(b: Fellblatt, oben: P2, unten: P2, breit: number, n: number, seed: number): void {
  const r = zufall(seed), w = strecke(oben, unten);
  for (let i = 0; i < n; i++) {
    const t = i / n, k = r(), q = (r() - 0.5) * 2 * breit * (1 - 0.35 * t), [x, y] = zwischen(oben, unten, t);
    bueschel(b, r, { ort: [x + q, y], w: (w * 2 + 2.5) / 3 + (k - 0.5) * 0.5, l: 34 + 30 * k, b: 7, grund: mix3(SCHWARTE_D, SCHWARTE, 0.2 + 0.7 * k), licht: k > 0.85 ? BORSTE : SCHWARTE_H, n: 2, nk: 0.35, deck: 0.8 * (1 - 0.4 * t) });
  }
}

/** Waidspirale auf der Schulter: Die Stämme zeichnen so ihr heiliges Tier. */
function spirale(b: Fellblatt, h: Huelle): void {
  for (const [u0, v0, gross, s] of [[0.63, 0.06, 1, 1], [0.44, 0.02, 0.62, -1]]) {
    const p = Array.from({ length: 26 }, (_v, i): Gl => {
      const t = i / 25, w = s * (t * 12.2 + 0.6), q = (0.16 + 0.84 * t) * gross;
      return [...h.haut(u0 + Math.cos(w) * 0.085 * q, v0 + Math.sin(w) * 0.5 * q), (6 + 7 * t) * (0.6 + 0.4 * gross)];
    });
    b.haar(p, WAID, mix3(WAID, [0.9, 0.97, 1], 0.35), { nk: 0.15, deck: 0.66, fein: 0.5 });
  }
}

/** Abgebrochene Pfeile im Rücken, sie wippen mit dem Kamm. */
function pfeile(b: Fellblatt, h: Huelle, wippt: number): void {
  for (const [u, l, w0, feder] of [[0.5, 190, 2.05, 1], [0.59, 120, 1.62, 0], [0.36, 165, 2.4, 1]]) {
    const [x, y] = h.haut(u, -0.6), w = -w0 + wippt, q = (t: number, v = 0): P2 => [x + Math.cos(w) * l * t - Math.sin(w) * v, y + Math.sin(w) * l * t + Math.cos(w) * v];
    b.strich([[...q(0), 6], [...q(0.6), 6], [...q(1), 5]], hex('#c09a66'), { ao: 0.4, aoR: 7 });
    if (feder) for (const s of [-1, 1]) b.form(kurve([[...q(0.66), 1], [...q(0.74, s * 21)], [...q(1.02, s * 20), 1], [...q(0.98), 1]] as Pt[]), { f: s < 0 ? hex('#e8dcc0') : hex('#b0342a'), rund: 6, ao: 0.2 });
    else b.haar([[...q(0.94, -5), 3], [...q(1.12, -3), 0.8]], hex('#ecd0a0'), hex('#ecd0a0'), {});
  }
}

export function male(b: Fellblatt, g: Gerippe): void {
  const r = zufall(82), h = huelle(g.rumpf), { o, bein } = g, [mx, my] = h.haut(0.5, 0);
  hinterlauf(b, bein.hf, o.hfw, false);
  vorderlauf(b, bein.vf, o.vfw, false);
  schwanz(b, g, r);
  b.form(h.rand(), { f: (x, y) => mix3(mix3(SCHWARTE, SCHWARTE_D, klemme(fbm((x - mx) / 80 + 30, (y - my) / 50 + 30, 3, 4) * 1.6 - 0.4)), SCHWARTE_D, 0.5 * glatt(40, -170, y - my)), rund: 130, win: 2.9 + o.neig });
  b.wulst(glied([[...h.haut(0.66, -0.4), 60], [...h.haut(0.66, 0.4), 62]]), 0.4, 50, 0.08).wulst(glied([[...h.haut(0.53, -0.5), 18], [...h.haut(0.54, 0.7), 20]]), -0.6, 22, -0.2).wulst(glied([[...h.haut(0.14, -0.2), 60], [...h.haut(0.2, 0.3), 60]]), 0.4, 46, 0.08);
  borsten(b, g, h);
  hinterlauf(b, bein.hn, o.hnw, true);
  vorderlauf(b, bein.vn, o.vnw, true);
  schenkelborsten(b, bein.hn[0], bein.hn[1], 104, 80, 84);
  schenkelborsten(b, bein.vn[0], bein.vn[2], 62, 50, 85);
  spirale(b, h);
  pfeile(b, h, 0.05 * Math.sin(6.283 * o.wph) - 0.1 * o.neig);
  kopf(b, g, zufall(83));
}
