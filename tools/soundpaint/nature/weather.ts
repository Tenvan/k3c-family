// Wind im Wald, Fluss, Feuer: nahtlose Schleifen (alles wird im Kreis gerechnet, es gibt keine Überblendung).
import { SR, Zufall, type Mono, type Stereo, mono, stereo, sek, rosa, kurve, filter, band, moden, stoss, mal, plus, eins, rms, klemme, auf } from '../dsp/field';
import { Buehne, wald, nah } from '../dsp/stage';

/** kurzes Rauschkorn um f, klingt in ms aus: ein Blatt, ein Spritzer, ein Funke */
export function korn(ziel: Mono, ab: number, z: Zufall, f: number, ms: number, g: number, q = 1.2) {
  const n = Math.round((ms / 1000) * SR * 4), w = (2 * Math.PI * f) / SR, r = Math.exp(-w / 2 / q), a1 = 2 * r * Math.cos(w), a2 = -r * r, N = ziel.length;
  const k = Math.exp(-1 / ((ms / 1000) * SR)), an = Math.max(4, Math.round(n * 0.08)), norm = g * (1 - r) * 2.2;
  let y1 = 0, y2 = 0, e = 1;
  for (let i = 0; i < n; i++) {
    const x = (z.roh() - 0.5) * 2 * e * (i < an ? i / an : 1), y = a1 * y1 + a2 * y2 + x; y2 = y1; y1 = y; e *= k;
    ziel[(ab + i) % N]! += (y - 0) * norm * Math.min(1, (n - i) / 24);
  }
}

/** Knarrender Ast: Haft-Gleit-Reibung (unregelmäßige Rucke) regt Holzschwingungen an. */
export function knarren(z: Zufall, dauer: number, o: { von?: number; bis?: number; tief?: number } = {}): Mono {
  const n = sek(dauer), x = mono(n + sek(0.4)), v = o.von ?? 28, b = o.bis ?? 75, bogen = z.von(0.35, 0.7), wank = kurve(n, z, 7);
  let t = 0;
  while (t < n) {
    const u = t / n, rate = (v + (b - v) * Math.sin(Math.PI * u ** bogen) ** 1.5) * Math.exp(0.18 * wank[Math.floor(t)]!);
    const g = Math.sin(Math.PI * u) ** 0.7 * z.mal(1.7) * (z.roh() < 0.12 ? 0.15 : 1);
    plus(x, stoss(z.von(0.35, 0.9), z, 0.3), Math.floor(t), g);
    t += (SR / rate) * z.mal(1.13);
  }
  const f0 = (o.tief ?? 1) * z.von(210, 290);
  const ms = [1, 1.83, 2.71, 3.9, 5.2, 6.9, 9.1].map((k, i) => ({ f: f0 * k * z.mal(1.05), t60: 0.11 / (1 + i * 0.55), a: 0.75 ** i * z.von(0.6, 1.3) }));
  return auf(filter(moden(x, ms), 'tp', 3200, 0.6));
}

export function windWald(z: Zufall): Stereo {
  const n = sek(53), aus = stereo(n);
  // Böen: langsame Kurven, betont (steigen über eine Schwelle), wandern von links nach rechts durch die Bäume
  const a = kurve(n, z, 0.16, true), b = kurve(n, z, 0.42, true), boe = mono(n);
  for (let i = 0; i < n; i++) boe[i] = Math.log1p(Math.exp(1.3 * (a[i]! + 0.5 * b[i]!))) / 1.6 + 0.12;
  const baeume = 8, blatt: Mono[] = [], blattL = mono(n), blattR = mono(n);
  for (let k = 0; k < baeume; k++) {
    const pan = -0.95 + (1.9 * k) / (baeume - 1), spaet = sek(0.3 + (pan + 1) * 1.35 + z.von(-0.25, 0.25)), fern = z.von(0, 1);
    const flat = kurve(n, z, 1.7, true), zit = kurve(n, z, 6.5, true), h = mono(n);
    for (let i = 0; i < n; i++) h[i] = klemme(boe[(i - spaet + n) % n]! * Math.exp(0.32 * flat[i]! + 0.16 * zit[i]!), 0, 3.2);
    // Laub: Rauschen, dessen Schwerpunkt mit der Böe steigt, dazu einzelne Blattberührungen
    const lage = z.von(0.8, 1.25), fo = mono(n), fu = mono(n);
    for (let i = 0; i < n; i++) { fo[i] = lage * (1100 + 1500 * h[i]! ** 0.8) * (1 - 0.35 * fern); fu[i] = lage * (320 + 260 * h[i]!); }
    const r = filter(filter(rosa(n, z, true), 'tp', fo, 0.6, true), 'hp', fu, 0.6, true), x = mono(n);
    for (let i = 0; i < n; i++) x[i] = r[i]! * (0.1 + h[i]! ** 1.7);
    let t = 0;
    while (t < n) {
      const s = h[Math.floor(t)]!, rate = 14 + 330 * s ** 2;
      t += z.warte(rate) * SR; if (t >= n) break;
      korn(x, Math.floor(t), z, lage * z.von(1300, 3300) * (1 - 0.3 * fern), z.von(0.6, 3.2), 0.16 * z.mal(1.9) * (0.35 + s) * (1 - 0.5 * fern), 1.1);
    }
    blatt.push(x);
    const w = ((pan + 1) * Math.PI) / 4, v = Math.round(pan * 25);
    for (let i = 0; i < n; i++) { blattL[(i + Math.max(0, v)) % n]! += x[i]! * Math.cos(w); blattR[(i + Math.max(0, -v)) % n]! += x[i]! * Math.sin(w); }
  }
  luftstrom(aus, z, boe, blattL, blattR);
  const h = aeste(z, boe, rms(aus.l));
  plus(aus.l, h.l); plus(aus.r, h.r);
  return aus;
}

/** Tiefer Luftstrom, je Ohr eigenes Rauschen mit gemeinsamem Kern, darüber das Laub. */
function luftstrom(aus: Stereo, z: Zufall, boe: Mono, blattL: Mono, blattR: Mono): void {
  const n = boe.length;
  const kern = rosa(n, z, true);
  for (const [s, bl] of [[aus.l, blattL], [aus.r, blattR]] as const) {
    const eig = rosa(n, z, true), mix = mono(n), ft = mono(n), wel = kurve(n, z, 0.9, true);
    for (let i = 0; i < n; i++) { mix[i] = kern[i]! * 0.6 + eig[i]!; ft[i] = 170 + 190 * boe[i]!; }
    const tief = filter(filter(mix, 'tp', ft, 0.6, true, 2), 'hp', 75, 0.7, true);
    for (let i = 0; i < n; i++) s[i] = bl[i]! * 0.5 + tief[i]! * (0.25 + 0.75 * boe[i]!) * Math.exp(0.15 * wel[i]!) * 1.0;
  }
}

/** Zwei bis drei ferne Äste knarren, jeweils kurz nach dem Höhepunkt einer Böe. */
function aeste(z: Zufall, boe: Mono, rast: number): Stereo {
  const n = boe.length, bu = new Buehne(n, true), gipfel: number[] = [];
  for (let i = sek(1); i < n; i += sek(0.25)) if (boe[i] > boe[(i + sek(1)) % n] && boe[i] >= boe[(i - sek(1) + n) % n] && boe[i] > 0.7) gipfel.push(i);
  let letzter = -sek(12), zahl = 0;
  for (const g of gipfel) if (g - letzter > sek(11) && zahl < 3) { bu.setze(knarren(z, z.von(0.7, 1.6)), g + sek(z.von(0.4, 1.2)), { pan: z.von(-0.7, 0.7), fern: z.von(0.4, 0.65), g: rast * 2.6 }); letzter = g; zahl++; }
  return bu.fertig(wald(z));
}

/** Eine Blase nach Minnaert/van den Doel: Radius bestimmt Tonhöhe und Ausklingen, Höhe steigt beim Aufsteigen. */
export function blase(ziel: Mono, ab: number, r: number, g: number, steig: number) {
  const f0 = 3 / r, d = 0.13 / r + 0.0072 * r ** -1.5, s = steig * d, n = Math.round((5.5 / d) * SR), N = ziel.length, an = Math.max(8, (SR / f0) * 0.6);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; ph += (2 * Math.PI * f0 * (1 + s * t)) / SR;
    ziel[(ab + i) % N]! += g * Math.sin(ph) * Math.exp(-d * t) * (i < an ? 0.5 - 0.5 * Math.cos((Math.PI * i) / an) : 1);
  }
}
export function fluss(z: Zufall): Stereo {
  const n = sek(43), bu = new Buehne(n, true), l = mono(n), r = mono(n);
  // mehrere Stellen am Ufer, jede mit eigenem Lauf und eigener Blasengröße
  const stellen = [[-0.75, 0.25, 1.1], [-0.35, 0.1, 0.8], [0.1, 0.35, 1.35], [0.45, 0.05, 0.95], [0.85, 0.3, 1.2]];
  for (const [pan, fern, gross] of stellen) {
    const x = mono(n), dicht = kurve(n, z, 0.6, true), schnell = kurve(n, z, 3.2, true);
    let t = 0;
    while (t < n) { // feines Rieseln
      const i = Math.floor(t), rate = 115 * Math.exp(0.6 * dicht[i]! + 0.75 * schnell[i]!);
      t += z.warte(rate) * SR; if (t >= n) break;
      const ra = 0.0013 * gross! * (1 - z.roh() * 0.97) ** -0.42; // viele kleine, wenige große
      blase(x, Math.floor(t), Math.min(ra, 0.0085), 0.085 * (ra / 0.0013) ** 0.75 * z.roh() ** 1.6, z.roh() < 0.55 ? 0 : z.von(0.02, 0.16));
    }
    t = z.warte(0.5) * SR;
    while (t < n) { // Gluckser: Folge großer Blasen, meist steigend
      const zahl = z.ganz(2, 7); let ra = z.von(0.0055, 0.0105) * gross! ** 0.5, tt = t; const g = 0.55 * z.mal(1.6);
      for (let k = 0; k < zahl; k++) { blase(x, Math.floor(tt) % n, ra, g * z.von(0.35, 1) * (k === zahl - 1 ? 0.6 : 1), z.von(0.04, 0.2)); tt += sek(z.von(0.045, 0.16)); ra *= z.von(0.78, 1.06); }
      t += z.warte(0.62) * SR;
    }
    bu.setze(filter(x, 'tp', 5200, 0.6, true), 0, { pan, fern, hall: 0.14 });
  }
  const m = bu.fertig(nah(z)), kern = rosa(n, z, true);
  for (const [s, q] of [[l, m.l], [r, m.r]] as const) {
    const e = rosa(n, z, true), mix = mono(n), f = mono(n), w = kurve(n, z, 0.5, true), w2 = kurve(n, z, 2.4, true);
    for (let i = 0; i < n; i++) { mix[i] = e[i]! + 0.5 * kern[i]!; f[i] = 620 * Math.exp(0.22 * w[i]!); }
    const weich = eins(filter(filter(mix, 'tp', f, 0.55, true, 2), 'hp', 130, 0.7, true)), fein = eins(band(mix, 1200, 3400, true)), p = rms(q);
    for (let i = 0; i < n; i++) s[i] = q[i]! + p * (0.33 * weich[i]! * Math.exp(0.16 * w[i]! + 0.1 * w2[i]!) + 0.12 * fein[i]! * Math.exp(0.35 * w2[i]!));
  }
  return { l, r };
}

export function feuer(z: Zufall): Stereo {
  const n = sek(41), bu = new Buehne(n, true), l = mono(n), r = mono(n);
  // Glut-Knistern: Ereignisse in Schüben, Stärke nach Potenzgesetz (viele leise, wenige laute)
  const schub = kurve(n, z, 0.9, true), flink = kurve(n, z, 5, true);
  for (let q = 0; q < 3; q++) {
    const x = mono(n); let t = 0;
    while (t < n) {
      const i = Math.floor(t); t += z.warte(7 * Math.exp(0.95 * schub[i]! + 0.55 * flink[i]!)) * SR; if (t >= n) break;
      const g = 0.05 * (1 - z.roh() * 0.985) ** -0.62, zahl = z.roh() < 0.22 ? z.ganz(2, 6) : 1; let tt = t;
      for (let k = 0; k < zahl; k++) { // ein Riss: extrem kurzer Druckstoß durch Holzfasern und Luft
        const f = z.von(900, 3600) * (1.25 - Math.min(0.6, g)); korn(x, Math.floor(tt) % n, z, f, z.von(0.25, 1.1), g * 2.2 * z.von(0.4, 1), 1.0);
        korn(x, Math.floor(tt) % n, z, f * z.von(0.3, 0.5), z.von(1.2, 4), g * 0.9, 2.2); tt += sek(z.von(0.004, 0.045));
      }
    }
    bu.setze(filter(x, 'tp', 7500, 0.6, true), 0, { pan: (q - 1) * 0.4, fern: 0, hall: 0.12 });
  }
  let t = z.von(1, 4) * SR; // kräftiges Knacken: Scheit springt, mit Holzkörper und leisem Bumms
  while (t < n - sek(0.5)) {
    const f = z.von(260, 520), x = moden(stoss(z.von(0.25, 0.8), z, 0.5), [{ f, t60: 0.05, a: 0.7 }, { f: f * 2.3, t60: 0.03, a: 0.9 }, { f: f * 4.1, t60: 0.018, a: 0.8 }, { f: f * 7.3, t60: 0.01, a: 0.6 }, { f: 85, t60: 0.09, a: 0.35 }], sek(0.12));
    const y = auf(x); bu.setze(y, Math.floor(t), { pan: z.von(-0.4, 0.4), g: z.von(0.3, 0.75), hall: 0.16 });
    for (let k = z.ganz(1, 7), tt = t + sek(0.02); k > 0; k--) { bu.setze(mal(y.slice(0, 700), 0.1 * z.roh()), Math.floor(tt), { pan: z.von(-0.5, 0.5) }); tt += sek(z.von(0.01, 0.09)); }
    t += sek(z.von(1.6, 6.5));
  }
  const m = bu.fertig(nah(z)), kern = rosa(n, z, true);
  // Bullern: Flammen schlagen 4 bis 14 mal je Sekunde unregelmäßig um, der Luftzug schwankt langsam
  const lang = kurve(n, z, 0.35, true), fl = kurve(n, z, 6, true), fl2 = kurve(n, z, 13, true), hh = mono(n), f = mono(n);
  for (let i = 0; i < n; i++) { hh[i] = Math.exp(0.38 * lang[i]! + 0.42 * fl[i]! + 0.25 * fl2[i]!); f[i] = klemme(235 * hh[i]! ** 0.7, 80, 900); }
  for (const [s, q] of [[l, m.l], [r, m.r]] as const) {
    const e = rosa(n, z, true), mix = mono(n); for (let i = 0; i < n; i++) mix[i] = kern[i]! + 0.55 * e[i]!;
    const tief = eins(filter(filter(mix, 'tp', f, 0.6, true, 2), 'hp', 62, 0.7, true)), luft = eins(band(mix, 500, 2600, true)), zisch = kurve(n, z, 1.2, true);
    for (let i = 0; i < n; i++) s[i] = 2.3 * q[i]! + 0.034 * tief[i]! * hh[i]! + 0.0085 * luft[i]! * hh[i]! ** 0.6 * Math.exp(0.35 * zisch[i]!);
  }
  return { l, r };
}
