// Gemalte Stücke: ein Rechteck je Stück, die Art (Himmel, Berg, Stamm, Laub, Figur …) wählt eine Konstante der Pipeline.
// Kanäle der Bilder und Formeln: tools/paint/codemap.md. Bilder sind vormultipliziert.

@group(1) @binding(0) var bild: texture_2d<f32>;
@group(1) @binding(1) var normalen: texture_2d<f32>;
@group(2) @binding(0) var licht: texture_2d<f32>;
@group(2) @binding(1) var richtung: texture_2d<f32>;
@group(2) @binding(2) var strahlen: texture_2d<f32>;

override ART: u32 = 0u;
const HIMMEL = 0u; const FERNE = 1u; const WOLKEN = 2u; const NEBEL = 3u; const WALDGRUND = 4u; const STAMM = 5u; const BLATT = 6u;
const HALM = 7u; const UFER = 8u; const FIGUR = 9u; const FARBE = 10u; const SCHERENSCHNITT = 11u; const STRAHLEN = 12u; const SCHATTEN = 13u;

// p: Reihe, Dunst oder Tiefe 0..1, Helligkeit, Deckkraft   q: Verdeckung (Strahlen), eigene Stärke, Fuß (Vorbild-y), -
struct In {
  @location(0) m: vec4<f32>,
  @location(1) t: vec4<f32>,
  @location(2) c: vec4<f32>,
  @location(3) uv: vec4<f32>,
  @location(4) p: vec4<f32>,
  @location(5) q: vec4<f32>,
  @location(6) f: vec4<f32>, // Spielerfarbe; w: 0 ohne Maske, 1 wie gemalt, 2 gefärbt
};
struct Out {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) @interpolate(flat) c: vec4<f32>,
  @location(2) @interpolate(flat) p: vec4<f32>,
  @location(3) @interpolate(flat) q: vec4<f32>,
  @location(4) @interpolate(flat) dreh: vec4<f32>, // Achsen des Bildes auf dem Schirm (für die Normalen)
  @location(5) @interpolate(flat) f: vec4<f32>,
};

@vertex
fn vs(@builtin(vertex_index) v: u32, i: In) -> Out {
  var e = array<vec2<f32>, 6>(vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 0.0), vec2(1.0, 1.0), vec2(0.0, 1.0));
  let k = e[v];
  let px = vec2(i.m.x * k.x + i.m.y * k.y, i.m.z * k.x + i.m.w * k.y) + i.t.xy;
  let s = px * z.ziel.zw / z.ziel.xy;
  var o: Out;
  o.pos = vec4(s.x * 2.0 - 1.0, 1.0 - s.y * 2.0, 0.0, 1.0);
  o.uv = i.uv.xy + k * i.uv.zw;
  o.c = i.c;
  o.p = i.p;
  o.q = i.q;
  o.f = i.f;
  let ax = normalize(vec2(i.m.x, i.m.z) + vec2(1e-6, 0.0));
  let ay = normalize(vec2(i.m.y, i.m.w) + vec2(0.0, 1e-6));
  o.dreh = vec4(ax, ay);
  return o;
}

/// Verdeckung für die Strahlen: Stämme und Kronen in eine kleine Karte.
@fragment
fn fs_maske(o: Out) -> @location(0) vec4<f32> {
  let a = textureSample(bild, klemme, o.uv).a * o.q.x;
  return vec4(a, 0.0, 0.0, a);
}

/// Normale aus zwei Kanälen (0,5 = flach), gedreht wie das Bild.
fn normale(n: vec2<f32>, d: vec4<f32>) -> vec2<f32> { let v = n * 2.0 - 1.0; return v.x * d.xy + v.y * d.zw; }

/// Punktlichter (Feuer, Zauber, Portal) auf einer Farbe; `n` die Normale, `matt` der Anteil ohne Eigenfarbe.
fn punktlicht(c: vec3<f32>, n: vec2<f32>, s: vec2<f32>, matt: f32) -> vec3<f32> {
  let l = textureSampleLevel(licht, klemme, s, 0.0).rgb;
  let r = textureSampleLevel(richtung, klemme, s, 0.0).rg;
  let seite = 0.62 + 0.55 * dot(n, r / max(length(r), 1e-3));
  return c + l * max(seite, 0.05) * (matt + (0.25 + 1.5 * hell(c)) * (1.0 - matt));
}

/// Licht am Boden: im Wald nur, wo ein Strahl auftrifft, im Freien voll.
fn bodenlicht(g: vec2<f32>) -> f32 {
  let frei = 1.0 - smoothstep(0.12, 0.75, wald(g.x));
  let p = vec2(z.lage.y + (g.x - 960.0) * z.lage.z, z.lage.x - 8.0 * z.lage.z) * z.ziel.zw / z.ziel.xy;
  let st = textureSampleLevel(strahlen, klemme, p, 0.0).r;
  let fleck = 0.8 + 0.4 * rauschen(vec2(g.x + z.welt.x, 40.0), vec2(48.0));
  return mix(0.17 + 0.5 * st, 0.89, frei) * fleck;
}

fn male_himmel(g: vec2<f32>) -> vec4<f32> {
  let s = textureSampleLevel(bild, kachel, g / 1024.0, 0.0);
  let mitte = g + (s.rg * 2.0 - 1.0) * 64.0;
  var c = himmelfarbe(mitte) * (0.5 + s.b);
  let d = g - z.quelle.xy;
  let rand = z.quelle.z * (0.955 + 0.08 * wolkig(vec2(atan2(d.y, d.x) * 81.487, 9.0)));
  c = mix(c, z.quelle_farbe.rgb, clamp((rand - length(d)) * 0.55 + 0.5, 0.0, 1.0) * z.hof.w);
  return vec4(c, 1.0);
}

fn male_ferne(o: Out, t: vec4<f32>, g: vec2<f32>) -> vec4<f32> {
  let flach = 1.0 - 0.65 * z.welt.z;
  let zu = clamp((z.quelle.x - g.x) / 90.0, -1.0, 1.0) * flach * z.fluss.w;
  let nah = exp(-pow(abs(g.x - z.quelle.x) / 430.0, 1.5)) * flach * z.welt.w;
  let ton = t.r + 0.45 * (t.g * 2.0 - 1.0) * zu + 0.2 * nah + 0.1 * z.welt.z;
  let c = mix(reihe(u32(o.p.x), ton), dunstfarbe(g), clamp(t.b * o.p.y + nah * 0.12, 0.0, 0.97));
  return vec4(c, 1.0);
}

fn male_wolke(o: Out, t: vec4<f32>, g: vec2<f32>) -> vec4<f32> {
  let l = normalize((z.quelle.xy - g) * vec2(1.0, 1.6));
  let nah = exp(-pow(length((z.quelle.xy - g) * vec2(1.0, 1.6)) / 620.0, 1.3)) * z.welt.w;
  let li = dot(normale(t.gb, o.dreh), l) * z.fluss.w;
  let ton = t.r + 0.42 * li + 0.34 * nah + 0.3 * nah * (1.0 - t.a) + 0.14 * z.welt.z;
  return vec4(reihe(WOLKE, ton), 1.0);
}

/// Stamm oder Laub versinkt zum Anteil `k` im Waldgrund, am Rand weniger und in dessen Farbe.
fn im_waldgrund(c: vec3<f32>, g: vec2<f32>, k: f32) -> vec3<f32> {
  if (k <= 0.0) { return c; }
  let v = saum(g.x);
  return mix(c, waldfarbe(g, v), k * mix(0.5, 1.0, v));
}

fn male_stamm(o: Out, t: vec4<f32>, g: vec2<f32>, s: vec2<f32>) -> vec4<f32> {
  let l = zur_quelle(g);
  let st = textureSampleLevel(strahlen, klemme, s, 0.0).rg;
  // Breite Stücke wechseln die Lichtseite weich (q.w Punkte), sonst stünde unter der Quelle eine Naht
  let seite = select(sign(l.x), clamp((z.quelle.x - g.x) / max(o.q.w, 1.0), -1.0, 1.0), o.q.w > 0.0);
  let n = (t.g * 2.0 - 1.0) * sign(o.dreh.x) * seite * z.fluss.w;
  let staerke = o.q.y;
  let rand = smoothstep(0.5, 0.96, n);
  let ton = t.r + 0.13 * n + rand * (0.2 + 0.24 * st.g + 0.42 * st.r) * staerke + st.r * (0.3 + 0.2 * n) * staerke * 0.9;
  var c = mix(reihe(RINDE, ton), reihe(MOOS, ton * 0.95), t.b) * o.p.z;
  c = im_waldgrund(c, g, o.p.y);
  return vec4(punktlicht(c, vec2((t.g * 2.0 - 1.0) * sign(o.dreh.x), 0.0), s, 0.08), 1.0);
}

fn male_blatt(o: Out, t: vec4<f32>, g: vec2<f32>, s: vec2<f32>) -> vec4<f32> {
  let l = zur_quelle(g);
  let n = normale(t.gb, o.dreh);
  let st = textureSampleLevel(strahlen, klemme, s, 0.0).r;
  let ton = t.r + 0.55 * dot(n, vec2(l.x * 0.9, clamp(l.y, -0.6, 0.25))) * z.fluss.w + st * 0.16 * o.q.y;
  var c = reihe(u32(o.p.x), ton) * o.p.z;
  c = im_waldgrund(c, g, o.p.y);
  return vec4(punktlicht(c, n, s, 0.1), 1.0);
}

fn male_halm(o: Out, t: vec4<f32>, g: vec2<f32>, s: vec2<f32>) -> vec4<f32> {
  let bl = bodenlicht(g) * o.p.z;
  let ton = t.r + t.g * bl;
  var c = mix(reihe(GRAS, ton), reihe(MOOS, ton), t.b);
  c = mix(c, dunstfarbe(g), o.p.y * (1.0 - smoothstep(586.0, 640.0, g.y)));
  return vec4(punktlicht(c, vec2(0.0, -0.4), s, 0.12), 1.0);
}

fn male_ufer(o: Out, t: vec4<f32>, g: vec2<f32>, s: vec2<f32>) -> vec4<f32> {
  let ton = t.r + t.g * bodenlicht(g) * o.p.z;
  return vec4(punktlicht(mix(reihe(ERDE, ton), reihe(STEIN, ton), t.b), vec2(0.0, -0.5), s, 0.1), 1.0);
}

/// Figur oder Bau: Farbe mal Umgebungslicht, Hauptlicht, Lichtkante, Punktlichter, Dunst, Farbe des Bodens am Fuß.
/// Blau des Umhangs im Licht, so malt es tools/paint/assets/king.
const STOFFBLAU = vec3(0.114, 0.247, 0.58);
/// Stoff in der Spielerfarbe `f`: `m` ist die Maske aus der Deckkraft der Normalen (tools/paint/assets/king/mask.ts). Sie tauscht das
/// Blau gegen `f`, so hell, wie der Blauton des Bilds ist; bis 0,7 wächst der Anteil, darüber wird die Farbe dunkler.
fn faerbe(c: vec3<f32>, m: f32, f: vec3<f32>) -> vec3<f32> {
  let neu = f * (1.0 - 0.6 * max(m - 0.7, 0.0)) - STOFFBLAU;
  return clamp(c + min(m / 0.7, 1.0) * c.b / STOFFBLAU.b * neu, vec3(0.0), vec3(1.0));
}

fn male_figur(o: Out, t: vec4<f32>, g: vec2<f32>, s: vec2<f32>) -> vec4<f32> {
  let n4 = textureSample(normalen, klemme, o.uv);
  // Mit Maske sind die Normalen gerade, sonst mit ihrer Deckkraft vormultipliziert
  let na = select(1.0 / max(n4.a, 1e-3), 1.0, o.f.w > 0.5);
  let n = normale(n4.rg * na, o.dreh);
  let lk2 = n4.b * na * 2.0;
  let lk = min(lk2, 1.0);
  var stoff = t.rgb;
  if (o.f.w > 1.5 && n4.a > 0.012) { stoff = faerbe(t.rgb, n4.a, o.f.rgb); }
  let alb = mix(vec3(hell(stoff)), stoff, z.saum.w) * o.c.rgb;
  let l = zur_quelle(vec2(g.x, 560.0));
  let umgebung = mix(z.unten.rgb, z.oben.rgb, clamp(0.5 - 0.62 * n.y, 0.0, 1.0)) * o.p.z;
  // Im Wald erreicht die Quelle nur, wer in einem Strahl steht
  let st = textureSampleLevel(strahlen, klemme, s, 0.0).r;
  let frei = mix(1.0, 0.2 + 0.9 * st, smoothstep(0.15, 0.7, wald(g.x)));
  let d = vec2(dpdx(o.uv.x), dpdy(o.uv.y));
  let schritt = l * abs(d) * vec2(sign(o.dreh.x), 1.0) * 1.2 * max(z.lage.z * z.ziel.z, 0.6);
  let kante = textureSampleLevel(bild, klemme, o.uv - schritt, 0.0).a - textureSampleLevel(bild, klemme, o.uv + schritt, 0.0).a;
  let key = smoothstep(0.42, 0.86, dot(n, l)) * z.oben.w * lk2;
  let rand = smoothstep(0.35, 0.85, kante * 1.25) * z.unten.w * (0.35 + 0.65 * lk);
  var c = alb * umgebung * (0.45 + 0.55 * lk) + z.saum.rgb * (frei * key * (alb * 1.15 + 0.05) + max(frei, 0.55) * rand * (0.3 + alb * 0.8));
  let pl = textureSampleLevel(licht, klemme, s, 0.0).rgb;
  let r = textureSampleLevel(richtung, klemme, s, 0.0).rg;
  let warm = (smoothstep(0.12, 0.85, dot(n, r / max(length(r), 1e-3))) * 0.95 + 0.26) * lk2;
  c += pl * warm * (alb + 0.05);
  c = mix(c, dunstfarbe(g), o.p.y);
  c = mix(c, reihe(GRAS, 0.2) * 0.8, (1.0 - smoothstep(0.0, 15.0, o.q.z - g.y)) * 0.3 * o.q.w);
  return vec4(c, 1.0);
}

/// Strahlen der Tiefe `p.y`: hell in den Lücken, dunkler dazwischen, im Bodennebel auslaufend; dazu flache Bahnen über das Tal.
fn male_strahlen(o: Out, g: vec2<f32>, s: vec2<f32>) -> vec4<f32> {
  let st = textureSampleLevel(strahlen, klemme, s, 0.0).rg;
  // Am Waldrand verlieren sie ihre Kraft: Es zählt der Schleier hier und dort, woher das Licht kommt; oben enden sie früher
  let v = saum(g.x);
  let dichte = 0.5 * (v + saum(g.x + zur_quelle(g).x * 220.0)) * mix(1.0, v, 1.0 - smoothstep(60.0, 300.0, g.y));
  let d = distance(g, z.quelle.xy);
  let unten = smoothstep(500.0, 640.0, g.y);
  let aus = 1.0 - smoothstep(612.0, 690.0, g.y);
  var k = st.r + 0.13 * st.g;
  k = mix(k, 0.55 * k + 0.16 * z.fluss.w, unten) * (1.05 - 0.28 * smoothstep(500.0, 1350.0, d));
  k *= 0.7 + 0.55 * rauschen(vec2(g.x + z.lage.w * 5.0, g.y), vec2(70.0, 50.0));
  let q = clamp(k * z.strahl.w * o.p.w * dichte * aus, 0.0, 1.0);
  let w = atan2(g.y - z.quelle.y, g.x - z.quelle.x);
  let bahn = smoothstep(0.44, 0.76, wolkig(vec2(w * 240.0 + 40.0, z.lage.w * 0.9)));
  let tal = bahn * smoothstep(30.0, 160.0, d) * exp(-pow(d / 560.0, 2.0)) * smoothstep(z.quelle.y + 10.0, z.quelle.y + 150.0, g.y)
    * (1.0 - dichte) * (1.0 - 0.6 * smoothstep(560.0, 640.0, g.y)) * (1.0 - smoothstep(600.0, 690.0, g.y)) * z.glanz.w * o.q.y;
  let farbe = mix(z.strahl.rgb, z.glanz.rgb, q * 0.45) * q + z.strahl.rgb * tal;
  let dunkel = 1.0 - o.p.y * dichte * aus * clamp(1.0 - k * 1.6, 0.0, 1.0);
  let rest = dunkel * (1.0 - q * (0.6 * hell(z.strahl.rgb) + 0.4)) * (1.0 - tal * 0.7);
  return vec4(farbe, rest);
}

fn male_waldgrund(o: Out, g: vec2<f32>) -> vec4<f32> {
  // Zum Freien hin löst er sich weit und weich in den Dunst der Landschaft auf, über den Kronen früher als am Boden
  let v = saum(g.x);
  let a = v * mix(1.0, v, 1.0 - smoothstep(140.0, 460.0, g.y)) * (1.0 - smoothstep(622.0, 640.0, g.y)) * o.p.w;
  return vec4(waldfarbe(g, v) * a, a);
}

@fragment
fn fs(o: Out) -> @location(0) vec4<f32> {
  let g = vorbild(logisch(o.pos.xy));
  let s = stelle(o.pos.xy);
  if (ART == HIMMEL) { return male_himmel(g); }
  if (ART == WALDGRUND) { return male_waldgrund(o, g); }
  if (ART == STRAHLEN) { return male_strahlen(o, g, s); }
  let roh = textureSample(bild, klemme, o.uv);
  let a = roh.a * o.p.w * o.c.a;
  let t = vec4(roh.rgb / max(roh.a, 1e-3), roh.a);
  if (ART == FARBE) { return vec4(roh.rgb * o.c.rgb * o.p.z * o.p.w * o.c.a, a * (1.0 - o.p.y)); }
  if (ART == NEBEL) {
    // Im Wald (p.y) trägt er das Licht des Waldgrunds und bleibt unter den Bäumen
    let v = saum(g.x);
    let d = a * z.dunst.w * mix(1.0, v, o.p.y);
    return vec4(mix(dunstfarbe(g), waldfarbe(g + vec2(90.0, 0.0), v), o.p.y) * d, d);
  }
  if (ART == SCHATTEN) { return vec4(reihe(ERDE, 0.0) * a, a); }
  var c = vec4(0.0);
  if (ART == FERNE) { c = male_ferne(o, t, g); }
  if (ART == WOLKEN) { c = male_wolke(o, t, g); }
  if (ART == STAMM) { c = male_stamm(o, t, g, s); }
  if (ART == BLATT) { c = male_blatt(o, t, g, s); }
  if (ART == HALM) { c = male_halm(o, t, g, s); }
  if (ART == UFER) { c = male_ufer(o, t, g, s); }
  if (ART == FIGUR) { c = male_figur(o, t, g, s); }
  if (ART == SCHERENSCHNITT) { c = vec4(punktlicht(reihe(VORN, t.r), vec2(0.0), s, 0.02), 1.0); }
  return vec4(c.rgb * a, a);
}
