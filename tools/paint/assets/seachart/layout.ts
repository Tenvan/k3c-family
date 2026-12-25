// Rechenregel der Karte: Plätze für beliebig viele Inseln, Kamera, Wege und Fahrt aus `data/painted-scenes/sea-chart.json`. Das Spiel baut
// genau diese Formeln nach; hier prüfen sie die Tests. Einheit ist ein Bildpunkt bei 1080p, x wächst nach rechts ohne Ende.

/** x-Versatz zur Spalte, y im Bild, Größe. */
export type Platzmuster = [number, number, number];
export interface Regel {
  layout: { perColumn: number; edge: number; reach: number; advance: { single: number; mixed: number; pair: number }; columns: { shift: number; single: Platzmuster; upper: Platzmuster; lower: Platzmuster }[] };
  camera: { seconds: number; accel: number; step: number };
  route: { rim: [number, number]; flat: number; turn: number; pull: number; bend: number; bendMax: number };
  voyage: { length: number; seconds: number; start: number; end: number; rim: number; dip: number; pull: number };
}
export interface Platz { x: number; y: number; s: number; spalte: number; etappe: number }
export type Kurve = [number, number][];

/** Plätze aller Inseln; `inseln[e]` = Zahl der Inseln in Etappe e, Reihenfolge wie auf der Reise. */
export function platziere(r: Regel, inseln: readonly number[]): Platz[] {
  const { perColumn, advance, columns } = r.layout, o: Platz[] = [];
  let spalte = 0, x = 0, vorher = 0;
  inseln.forEach((zahl, etappe) => {
    for (let rest = zahl; rest > 0; rest -= perColumn, spalte++) {
      const hier = Math.min(perColumn, rest), muster = columns[spalte % columns.length];
      if (spalte > 0) x += (hier + vorher === 2 ? advance.single : hier + vorher === 3 ? advance.mixed : advance.pair) + muster.shift;
      for (const [dx, y, s] of hier === 1 ? [muster.single] : [muster.upper, muster.lower]) o.push({ x: x + dx, y, s, spalte, etappe });
      vorher = hier;
    }
  });
  return o;
}

/** Linker und rechter Rand des Meers um alle Inseln. */
export function grenzen(r: Regel, p: readonly Platz[]): [number, number] {
  const { edge, reach } = r.layout;
  return [Math.min(...p.map((q) => q.x - reach * q.s)) - edge, Math.max(...p.map((q) => q.x + reach * q.s)) + edge];
}

/** Ziel der Kamera (linker Bildrand in der Karte): Insel in die Mitte, an den Enden Halt; passt alles ins Bild, steht die Karte mittig. */
export function kameraziel([links, rechts]: [number, number], breite: number, x: number): number {
  if (rechts - links <= breite) return (links + rechts - breite) / 2;
  return Math.min(Math.max(x - breite / 2, links), rechts - breite);
}

/** Ein Takt der Kamera: gedämpfte Feder ohne Überschwingen, deren Beschleunigung nie über `accel` geht. */
export function kameraschritt(r: Regel, k: { x: number; v: number }, ziel: number): { x: number; v: number } {
  const { seconds, accel, step } = r.camera, w = 4.74 / seconds, weit = accel / (w * w), d = Math.min(Math.max(k.x - ziel, -weit), weit);
  const v = k.v + (-w * w * d - 2 * w * k.v) * step, x = k.x + v * step;
  return Math.abs(x - ziel) < 0.25 && Math.abs(v) < 4 ? { x: ziel, v: 0 } : { x, v };
}

/** Wege zwischen benachbarten Spalten als Paare von Platznummern: eins zu eins, bei verschieden vielen fächern sie auf. */
export function wege(p: readonly Platz[]): [number, number][] {
  const spalten: number[][] = [], o: [number, number][] = [];
  p.forEach((q, i) => (spalten[q.spalte] ??= []).push(i));
  for (let j = 1; j < spalten.length; j++) {
    const a = spalten[j - 1], b = spalten[j], n = Math.max(a.length, b.length);
    for (let i = 0; i < n; i++) o.push([a[Math.min(i, a.length - 1)], b[Math.min(i, b.length - 1)]]);
  }
  return o;
}

/** Weg von Insel a nach rechts zu Insel b: Kubische Bézierkurve von Rand zu Rand, abwechselnd nach oben und unten gebogen. */
export function weg(r: Regel, a: Platz, b: Platz): Kurve {
  const { rim, flat, turn, pull, bend, bendMax } = r.route, seite = a.spalte % 2 ? -1 : 1, w = Math.atan2((b.y - a.y) * flat, b.x - a.x);
  const p: [number, number] = [a.x + Math.cos(w + seite * turn) * rim[0] * a.s, a.y + Math.sin(w + seite * turn) * rim[1] * a.s];
  const q: [number, number] = [b.x - Math.cos(w - seite * turn) * rim[0] * b.s, b.y - Math.sin(w - seite * turn) * rim[1] * b.s];
  const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, k = seite * Math.min(bendMax, l * bend), nx = (-dy / l) * k, ny = (dx / l) * k;
  return [p, [p[0] + dx * pull + nx, p[1] + dy * pull + ny], [q[0] - dx * pull + nx, q[1] - dy * pull + ny], q];
}

export function punktauf(k: Kurve, t: number): [number, number] {
  const u = 1 - t, g = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((c) => g[0] * k[0][c] + g[1] * k[1][c] + g[2] * k[2][c] + g[3] * k[3][c]) as [number, number];
}

/** Bühne der Fahrt: nur Start (x = 0) und Ziel (x = ±`length`) mit offenem Meer dazwischen; Höhe und Größe behalten beide. */
export interface Reise { richtung: 1 | -1; start: Platz; ziel: Platz; kurve: Kurve; kamera: [number, number] }
export function reise(r: Regel, p: readonly Platz[], von: number, nach: number, breite: number): Reise {
  const v = r.voyage, a = p[von], b = p[nach], richtung = nach > von ? 1 : -1, start = { ...a, x: 0 }, ziel = { ...b, x: richtung * v.length };
  const x0 = richtung * v.rim * a.s, x1 = ziel.x - richtung * v.rim * b.s, zug = (x1 - x0) * v.pull, y0 = a.y + 60 * a.s, y1 = b.y + 60 * b.s;
  const kamera: [number, number] = richtung > 0 ? [-breite * v.start, ziel.x - breite * v.end] : [-breite * (1 - v.start), ziel.x - breite * (1 - v.end)];
  return { richtung, start, ziel, kurve: [[x0, y0], [x0 + zug, v.dip], [x1 - zug, v.dip], [x1, y1]], kamera };
}
/** Weicher Verlauf der Fahrt 0..1; Schiff und Kamera nutzen denselben, darum bleibt das Schiff im Bild. */
export const fahrtverlauf = (t: number): number => { const u = Math.min(1, Math.max(0, t)); return u * u * u * (u * (u * 6 - 15) + 10); };
