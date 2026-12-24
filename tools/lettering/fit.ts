// Dichte Linien → wenige quadratische Kurven (TrueType kennt nur Geraden und quadratische Bögen). Ecken bleiben als kurzer
// Bogen stehen, dazwischen laufen die Kurven ohne Knick; gesetzte Punkte liegen an den Extremen in x und y.

import type { Point } from './nib';

/** Umrisspunkt; `on` = auf der Kurve, sonst Steuerpunkt. */
export interface OutlinePoint {
  x: number;
  y: number;
  on: boolean;
}

/** Größte Abweichung der Kurve von der Linie in Einheiten. */
const TOLERANCE = 0.7;
/** Halbe Länge eines Eckbogens. */
const CORNER_REACH = 9;
/** Richtungswechsel über die Ecklänge, ab dem ein Punkt als Ecke gilt (Grad). */
const CORNER_TURN = 38;
/** So weit muss sich eine Linie von einem Extrem entfernen, damit es zählt. */
const BULGE = 0.3;
/** Strecke für die Tangente. */
const TANGENT_REACH = 11;

interface Curve {
  from: Point;
  /** fehlt bei einer Geraden */
  via?: Point;
  to: Point;
}

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const cross = (a: Point, b: Point): number => a[0] * b[1] - a[1] * b[0];
const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1];
const unit = (a: Point): Point => {
  const l = Math.hypot(a[0], a[1]) || 1;
  return [a[0] / l, a[1] / l];
};

/** Geschlossene Linie mit Zugriff nach Strecke. */
class Loop {
  readonly n: number;
  readonly step: number;

  constructor(readonly p: readonly Point[]) {
    this.n = p.length;
    let len = 0;
    for (let i = 0; i < p.length; i++) {
      const q = p[(i + 1) % p.length];
      len += Math.hypot(q[0] - p[i][0], q[1] - p[i][1]);
    }
    this.step = len / p.length;
  }

  at(i: number): Point {
    return this.p[((i % this.n) + this.n) % this.n];
  }

  /** Punktzahl für eine Strecke (mindestens 1). */
  count(reach: number): number {
    return Math.max(1, Math.round(reach / this.step));
  }
}

/** Gleichmäßig neu verteilte Punkte (die Rasterlinie hat sehr kurze und längere Stücke). */
function resample(p: readonly Point[], step: number): Point[] {
  const cum = [0];
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length];
    cum.push(cum[i] + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
  }
  const total = cum[p.length];
  const n = Math.max(8, Math.round(total / step));
  const out: Point[] = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const s = (total * i) / n;
    while (cum[k + 1] < s) k++;
    const [a, b] = [p[k], p[(k + 1) % p.length]];
    const t = (s - cum[k]) / (cum[k + 1] - cum[k] || 1);
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/** Richtungswechsel an jedem Punkt in Grad (über die Ecklänge davor und danach). */
function turns(l: Loop): number[] {
  const m = l.count(CORNER_REACH);
  return l.p.map((q, i) => {
    const [a, b] = [sub(q, l.at(i - m)), sub(l.at(i + m), q)];
    return (Math.abs(Math.atan2(cross(a, b), dot(a, b))) * 180) / Math.PI;
  });
}

/** Ecken: örtlich stärkster Richtungswechsel, mit Mindestabstand. */
function cornersOf(l: Loop): number[] {
  const t = turns(l);
  const m = l.count(CORNER_REACH);
  return [...t.keys()].filter((i) => {
    if (t[i] < CORNER_TURN) return false;
    for (let k = 1; k <= m; k++) {
      if (t[(i - k + l.n) % l.n] >= t[i] || t[(i + k) % l.n] > t[i]) return false;
    }
    return true;
  });
}

/** Tangente am Rand eines Abschnitts aus drei Punkten (`dir` = +1 vom Anfang aus, -1 vom Ende aus). */
function endTangent(l: Loop, i: number, dir: 1 | -1, room: number): Point {
  const m = Math.max(1, Math.min(l.count(TANGENT_REACH), Math.floor(room / 2)));
  const [a, b, c] = [l.at(i), l.at(i + dir * m), l.at(i + dir * 2 * m)];
  return unit([dir * (4 * b[0] - 3 * a[0] - c[0]), dir * (4 * b[1] - 3 * a[1] - c[1])]);
}

function midTangent(l: Loop, i: number): Point {
  const m = l.count(TANGENT_REACH / 2);
  return unit(sub(l.at(i + m), l.at(i - m)));
}

/** Schnitt der Tangenten; nur, wenn er vor dem Anfang und hinter dem Ende liegt. */
function meet(a: Point, ta: Point, b: Point, tb: Point): Point | undefined {
  const den = cross(ta, tb);
  if (Math.abs(den) < 0.02 || dot(ta, tb) < -0.2) return undefined;
  const ab = sub(b, a);
  const [s, t] = [cross(ab, tb) / den, cross(ta, ab) / den];
  const len = Math.hypot(ab[0], ab[1]);
  if (s < len * 0.08 || t < len * 0.08 || s > len * 2 || t > len * 2) return undefined;
  return [a[0] + ta[0] * s, a[1] + ta[1] * s];
}

function toSegment(q: Point, a: Point, b: Point): number {
  const e = sub(b, a);
  const t = Math.min(Math.max(dot(sub(q, a), e) / (dot(e, e) || 1), 0), 1);
  return Math.hypot(q[0] - a[0] - t * e[0], q[1] - a[1] - t * e[1]);
}

/** Größter Abstand der Linienpunkte i0..i1 von der Kurve. */
function error(l: Loop, i0: number, i1: number, c: Curve): number {
  const poly: Point[] = [c.from];
  const n = c.via ? 14 : 1;
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    const v = c.via ?? c.from;
    const [a, b, d] = c.via ? [(1 - t) ** 2, 2 * t * (1 - t), t * t] : [1 - t, 0, t];
    poly.push([a * c.from[0] + b * v[0] + d * c.to[0], a * c.from[1] + b * v[1] + d * c.to[1]]);
  }
  let worst = 0;
  for (let i = i0 + 1; i < i1; i++) {
    let near = Infinity;
    for (let k = 0; k < n; k++) near = Math.min(near, toSegment(l.at(i), poly[k], poly[k + 1]));
    worst = Math.max(worst, near);
  }
  return worst;
}

/** Passt einen glatten Abschnitt an und teilt ihn, bis die Abweichung stimmt. */
function fitSpan(l: Loop, i0: number, i1: number, t0: Point, t1: Point, out: Curve[]): void {
  const [from, to] = [l.at(i0), l.at(i1)];
  if (i1 - i0 <= 2 || error(l, i0, i1, { from, to }) < TOLERANCE * 0.6) {
    out.push({ from, to });
    return;
  }
  const via = meet(from, t0, to, t1);
  if (via && error(l, i0, i1, { from, via, to }) < TOLERANCE) {
    out.push({ from, via, to });
    return;
  }
  const mid = Math.round((i0 + i1) / 2);
  const tm = midTangent(l, mid);
  fitSpan(l, i0, mid, t0, tm, out);
  fitSpan(l, mid, i1, tm, t1, out);
}

/** Extreme in x und y zwischen zwei Knoten (mit Abstand zu den Enden). */
function extremes(l: Loop, i0: number, i1: number): number[] {
  const gap = l.count(CORNER_REACH * 1.6);
  const out: number[] = [];
  for (let i = i0 + gap; i <= i1 - gap; i++) {
    if (out.length > 0 && i - out[out.length - 1] <= gap) continue;
    const q = l.at(i);
    const turnsBack = [0, 1].some((k) => {
      const [far, close] = [[-gap, gap], [-1, 1]].map((o) => o.map((d) => l.at(i + d)[k] - q[k]));
      // echte Wölbung statt Zittern auf einer Geraden, und hier die äußerste Stelle
      return far[0] * far[1] > 0 && Math.min(Math.abs(far[0]), Math.abs(far[1])) > BULGE && close.every((c) => c * far[0] >= 0);
    });
    if (turnsBack) out.push(i);
  }
  return out;
}

function smooth(l: Loop, i0: number, i1: number, t0: Point, t1: Point, out: Curve[]): void {
  const nodes = [i0, ...extremes(l, i0, i1), i1];
  const tangent = (k: number): Point => {
    if (k === 0) return t0;
    if (k === nodes.length - 1) return t1;
    // am Extrem genau waagrecht oder senkrecht
    const t = midTangent(l, nodes[k]);
    return Math.abs(t[0]) > Math.abs(t[1]) ? [Math.sign(t[0]), 0] : [0, Math.sign(t[1])];
  };
  for (let k = 0; k + 1 < nodes.length; k++) fitSpan(l, nodes[k], nodes[k + 1], tangent(k), tangent(k + 1), out);
}

function curvesOf(loop: readonly Point[]): Curve[] {
  const l = new Loop(resample(loop, 3));
  const corners = cornersOf(l);
  const out: Curve[] = [];
  if (corners.length === 0) {
    const top = l.p.reduce((best, q, i) => (q[1] > l.p[best][1] ? i : best), 0);
    const t = midTangent(l, top);
    const flat: Point = [Math.sign(t[0]) || 1, 0];
    smooth(l, top, top + l.n, flat, flat, out);
    return out;
  }
  const r = l.count(CORNER_REACH);
  corners.forEach((c, k) => {
    const following = k + 1 < corners.length ? corners[k + 1] : corners[0] + l.n;
    const gap = following - c;
    const before = corners[(k + corners.length - 1) % corners.length] - (k === 0 ? l.n : 0);
    const [ra, rb] = [Math.min(r, Math.floor((c - before) / 2)), Math.min(r, Math.floor(gap / 2))];
    const rc = Math.min(r, Math.floor(gap / 2));
    const room = following - rc - (c + rb);
    const t0 = room > 1 ? endTangent(l, c + rb, 1, room) : midTangent(l, c + rb);
    const ta = endTangent(l, c - ra, -1, Math.max(c - before - ra - rb, 2));
    const [from, to] = [l.at(c - ra), l.at(c + rb)];
    out.push({ from, via: meet(from, ta, to, t0) ?? l.at(c), to });
    if (room > 0) smooth(l, c + rb, following - rc, t0, endTangent(l, following - rc, -1, Math.max(room, 2)), out);
  });
  return out;
}

/** Rundet auf ganze Zahlen und wirft Punkte weg, die nichts beitragen. */
function points(curves: readonly Curve[], scale: number): OutlinePoint[] {
  const raw: OutlinePoint[] = [];
  for (const c of curves) {
    raw.push({ x: Math.round(c.from[0] * scale), y: Math.round(c.from[1] * scale), on: true });
    if (c.via) raw.push({ x: Math.round(c.via[0] * scale), y: Math.round(c.via[1] * scale), on: false });
  }
  const distinct = raw.filter((p, i) => {
    const q = raw[(i + raw.length - 1) % raw.length];
    return p.x !== q.x || p.y !== q.y;
  });
  return distinct.filter((p, i) => {
    const [a, b] = [distinct[(i + distinct.length - 1) % distinct.length], distinct[(i + 1) % distinct.length]];
    if (!p.on) return true;
    // gesetzter Punkt genau in der Mitte zweier Steuerpunkte ist in TrueType mitgemeint
    if (!a.on && !b.on) return Math.abs(a.x + b.x - 2 * p.x) + Math.abs(a.y + b.y - 2 * p.y) > 1;
    return !(a.on && b.on && Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) < 1);
  });
}

/** Linien (gegen den Uhrzeigersinn außen) → TrueType-Umrisse (außen im Uhrzeigersinn), Koordinaten × `scale`. */
export function toOutline(loops: readonly (readonly Point[])[], scale: number): OutlinePoint[][] {
  return loops.map((l) => {
    const p = points(curvesOf(l), scale).reverse();
    const first = Math.max(p.findIndex((q) => q.on), 0);
    return [...p.slice(first), ...p.slice(0, first)];
  });
}
