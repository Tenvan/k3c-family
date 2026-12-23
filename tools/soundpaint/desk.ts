// Mischpult: rechnet die Stimmen eines Stücks, mischt sie in einen Raum, schließt die Schleife und begrenzt die Spitzen.
import { raum as stube } from './dsp/chamber';
import { SR, addiere, begrenze, beide, biquad, db, lufs, skal, stereo, type Stereo } from './dsp/core';
import { raum as halle } from './dsp/hall';
import { stimme } from './pool';
import type { Auftrag } from './voices';

type Regler = [Parameters<typeof biquad>[1], number, number, number];
export interface Spur {
  auftrag: Auftrag[];
  /** Lautheit der Stimme in der Mischung (LUFS) */ ziel: number;
  /** Anteil in den Raum (dB) */ raum: number;
  /** -1 links bis 1 rechts */ seite?: number;
  /** Klangregelung: Art, Hz, Güte, dB */ eq?: Regler[];
}
export interface Stueck {
  name: string;
  /** Länge in Sekunden; der Nachklang dahinter liegt bei Schleifen über dem Anfang */ laenge: number;
  schleife: boolean;
  nachklang: number;
  lufs: number;
  /** höchste Spitze in dB, sonst -4 */ spitze?: number;
  spuren: Record<string, Spur>;
  hall: { art: 'halle'; nachhall: number; vorlauf: number; hoehenHz: number; start: number } | { art: 'stube'; t60: number; vor: number; hell: number };
  /** ohne Schleife: Ausblenden der letzten Sekunden */ ausblenden?: number;
  /** handgeführter Pegel: wie stark leise Stellen angehoben und laute gesenkt werden (0 bis 1) */ ausgleich?: number;
  /** Schleife ab dieser Sekunde beginnen lassen, damit das Einblenden nicht in eine leise Stelle fällt */ einstieg?: number;
}

function seite(s: Stereo, p: number): void {
  const gl = 1 - 0.55 * Math.max(0, p), gr = 1 - 0.55 * Math.max(0, -p);
  for (let i = 0; i < s.l.length; i++) { s.l[i] *= gl; s.r[i] *= gr; }
}

/** Nachklang hinter dem Ende auf den Anfang legen. */
export function schliesse(s: Stereo, L: number): Stereo {
  const y = stereo(L);
  for (let i = 0; i < s.l.length; i++) { y.l[i % L] += s.l[i]; y.r[i % L] += s.r[i]; }
  return y;
}

/** Schleife im Kreis drehen: Sie beginnt danach an der Sekunde `ab`. */
export function drehe(s: Stereo, ab: number): Stereo {
  const n = s.l.length, o = Math.round(ab * SR) % n, d = (x: Float32Array) => { const y = new Float32Array(n); y.set(x.subarray(o)); y.set(x.subarray(0, o), n - o); return y; };
  return { l: d(s.l), r: d(s.r) };
}

/** Gleitendes Mittel im Kreis, Fenster 2·w Schritte. */
function glatt(x: Float64Array, w: number): Float64Array {
  const Z = x.length;
  return x.map((_, i) => { let a = 0, b = 0; for (let k = -w; k <= w; k += 4) { const h = 1 + Math.cos((Math.PI * k) / w); a += h * x[(i + k + Z) % Z]; b += h; } return a / b; });
}

/** Pegelfahrt wie am Mischpult: leise Stellen etwas anheben, laute etwas zurücknehmen (3-s-Fenster, im Kreis gerechnet). */
function fahrePegel(s: Stereo, staerke: number): void {
  const L = s.l.length, H = 480, Z = Math.floor(L / H), e = new Float64Array(Z), F = 260;
  for (let j = 0; j < Z * H; j++) e[(j / H) | 0] += (s.l[j] ** 2 + s.r[j] ** 2) / H;
  const pegel = glatt(e, F).map((x) => 10 * Math.log10(x + 1e-9)), mittel = Math.max(...pegel) - 5;
  const fahrt = glatt(pegel.map((x) => Math.max(-3, Math.min(6, (mittel - x) * staerke))), F);
  beide(s, (y) => { for (let j = 0; j < L; j++) { const p = (j / H) % Z, i = p | 0; y[j] *= db(fahrt[i] + (p - i) * (fahrt[(i + 1) % Z] - fahrt[i])); } });
}

/** Weiches Ende eines einmaligen Stücks. */
function blendeAus(s: Stereo, L: number, sekunden: number): Stereo {
  const a = Math.round(sekunden * SR), y = { l: s.l.slice(0, L), r: s.r.slice(0, L) };
  beide(y, (x) => { for (let i = 0; i < a; i++) x[L - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / a); });
  return y;
}

/** Begrenzt eine Schleife über zwei Umläufe und nimmt den zweiten, damit die Naht glatt bleibt. */
export function begrenzeSchleife(s: Stereo, grenze: number): Stereo {
  const M = s.l.length, d = stereo(2 * M + SR);
  for (let i = 0; i < d.l.length; i++) { d.l[i] = s.l[i % M]; d.r[i] = s.r[i % M]; }
  begrenze(d, grenze);
  return { l: d.l.slice(M, 2 * M), r: d.r.slice(M, 2 * M) };
}

async function spurKlang(sp: Spur, n: number): Promise<Stereo> {
  const s = stereo(n);
  for (const x of await Promise.all(sp.auftrag.filter((a) => a.toene.length > 0).map((a) => stimme(a, n)))) addiere(s, x);
  for (const [art, f, q, g] of sp.eq ?? []) beide(s, (x) => biquad(x, art, f, q, g));
  skal(s, db(sp.ziel - lufs(s)));
  if (sp.seite) seite(s, sp.seite);
  return s;
}

/** Rechnet ein Stück fertig: genau `laenge` Sekunden, Lautheit und Spitze wie verlangt. */
export async function mische(st: Stueck): Promise<Stereo> {
  const L = Math.round(st.laenge * SR), n = L + Math.round(st.nachklang * SR), senden = stereo(n), mix = stereo(n);
  const spuren = await Promise.all(Object.values(st.spuren).map(async (sp) => [sp, await spurKlang(sp, n)] as const));
  for (const [sp, s] of spuren) { addiere(senden, s, db(sp.raum)); addiere(mix, s); }
  addiere(mix, st.hall.art === 'halle' ? halle(senden, st.hall) : stube(senden, st.hall));
  if (st.hall.art === 'halle') beide(mix, (y) => { biquad(y, 'hoch', 32); biquad(y, 'glocke', 280, 0.8, -1.5); biquad(y, 'regalH', 5500, 0.7, -2.5); });
  let aus = st.schleife ? schliesse(mix, L) : blendeAus(mix, L, st.ausblenden ?? 0.05);
  if (st.ausgleich) fahrePegel(aus, st.ausgleich);
  skal(aus, db(st.lufs - lufs(aus)));
  const grenze = db(st.spitze ?? -4);
  if (st.schleife) aus = begrenzeSchleife(aus, grenze); else begrenze(aus, grenze);
  return st.einstieg ? drehe(aus, st.einstieg) : aus;
}
