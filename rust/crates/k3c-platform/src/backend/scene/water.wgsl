// Gemaltes Wasser: spiegelt die Szene über der Wasserlinie in waagerechten Pinselstrichen, dazu Glanzbahnen von Quelle und Punktlichtern.

@group(1) @binding(0) var streifen: texture_2d<f32>; // Kopie der Szene
@group(1) @binding(1) var striche: texture_2d<f32>;  // wasser-striche: Abstand zur Strichmitte, Helligkeit, Zufall je Strich
@group(2) @binding(0) var licht: texture_2d<f32>;
@group(2) @binding(1) var richtung: texture_2d<f32>;
@group(2) @binding(2) var strahlen: texture_2d<f32>;

const LINIE = 700.0;
// Gespiegelt wird ab hier: In den Buchten reicht das Wasser bis 674, tiefer steht dort kein Ufer mehr im Bild.
const ACHSE = 670.0;

struct Out { @builtin(position) pos: vec4<f32> };

@vertex
fn vs(@builtin(vertex_index) v: u32) -> Out {
  var e = array<vec2<f32>, 6>(vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 0.0), vec2(1.0, 1.0), vec2(0.0, 1.0));
  let oben = z.lage.x + 40.0 * z.lage.z;
  let px = vec2(z.rect.x + e[v].x * z.rect.z, mix(oben, z.rect.y + z.rect.w, e[v].y));
  let s = px * z.ziel.zw / z.ziel.xy;
  var o: Out;
  o.pos = vec4(s.x * 2.0 - 1.0, 1.0 - s.y * 2.0, 0.0, 1.0);
  return o;
}

/// Ein Strichmuster in der Größe `gr` (Punkte je Kachelpunkt), wandernd.
fn strich(g: vec2<f32>, gr: f32, lauf: vec2<f32>) -> vec4<f32> {
  return textureSampleLevel(striche, kachel, (vec2(g.x + z.welt.x, g.y) / gr + lauf) / vec2(1024.0, 512.0), 0.0);
}

/// Farbe der Szene an einer Stelle des Vorbilds, auf die Zelle geklemmt.
fn szene(p: vec2<f32>) -> vec3<f32> {
  let l = vec2(z.lage.y + (p.x - 960.0) * z.lage.z, z.lage.x + (p.y - GEH) * z.lage.z);
  let r = clamp(l, z.rect.xy + 1.0, z.rect.xy + z.rect.zw - 1.0);
  return textureSampleLevel(streifen, klemme, r * z.ziel.zw / z.ziel.xy, 0.0).rgb;
}

fn licht_bei(p: vec2<f32>) -> vec3<f32> {
  let l = vec2(z.lage.y + (p.x - 960.0) * z.lage.z, z.lage.x + (p.y - GEH) * z.lage.z);
  return textureSampleLevel(licht, klemme, l * z.ziel.zw / z.ziel.xy, 0.0).rgb;
}

@fragment
fn fs(o: Out) -> @location(0) vec4<f32> {
  let g = vorbild(logisch(o.pos.xy));
  let zeit = z.lage.w;
  let tiefe = max(g.y - LINIE, 0.0);
  let t = clamp(tiefe / 380.0, 0.0, 1.0);
  // Feine Striche am Ufer, grobe vorn; beide Lagen wandern gegeneinander
  let fein = strich(g, 0.42, vec2(zeit * 5.0, zeit * 3.0));
  let grob = strich(g, 1.0, vec2(-zeit * 4.0, zeit * 2.0));
  let gross = smoothstep(0.08, 0.6, t);
  let ab = mix((fein.rg * 2.0 - 1.0) * 64.0 * 0.42, (grob.rg * 2.0 - 1.0) * 64.0, gross);
  let zufall = mix(fein.a, grob.a, step(0.5, gross));
  let takt = sin(zeit * (0.7 + zufall) + zufall * 40.0);
  let wackeln = vec2(takt * (1.0 + 9.0 * t), sin(zeit * 0.9 + zufall * 23.0) * (1.5 + 12.0 * t));
  let y = tiefe + ab.y * (0.5 + 0.8 * t);
  let quelle = vec2(g.x + ab.x * (0.4 + 0.9 * t) + wackeln.x, ACHSE - max(y, 0.0) * (1.18 + 0.3 * t) + wackeln.y * 0.6);
  let weit = 1.0 + 5.0 * t;
  let roh = (szene(quelle) * 2.0 + szene(quelle + vec2(weit, 2.0 * t)) + szene(quelle - vec2(weit, 2.0 * t))) / 4.0;
  let l = hell(roh);
  let k = (z.wasser.w + 0.26 * t) * (1.0 - clamp((l - 0.72) * 2.2, 0.0, 1.0));
  var c = mix(roh * (0.97 - 0.2 * t), z.wasser.rgb * (0.5 + l), k);
  c *= 1.0 + (mix(fein.b, grob.b, gross) - 0.5) * 1.0 + 0.04 * takt;
  c *= 1.0 - 0.4 * exp(-tiefe / 6.0);
  // Glanzbahn unter der Quelle: Striche leuchten je nach Zufall auf
  let breit = (0.5 + 1.5 * t) * (58.0 + 46.0 * z.welt.y) * 1.5;
  let mitte = (g.x + ab.x - z.quelle.x) / breit;
  let bahn = exp(-mitte * mitte * 2.4) * (1.0 - 0.45 * t) * (1.0 - z.welt.z) * step(2.0, tiefe) * z.welt.w;
  let auf = smoothstep(1.0 - 0.55 * bahn, 1.02 - 0.5 * bahn, fract(zufall * 7.3 + zeit * (0.11 + 0.17 * zufall))) * smoothstep(0.05, 0.3, bahn);
  c = mix(c, z.glanz.rgb, auf * (0.72 - 0.2 * t));
  // Feuer, Portale und Zauber ziehen farbige Bahnen nach vorn
  let schein = licht_bei(vec2(g.x + ab.x * 1.2, 600.0)) * (1.0 - 0.55 * t);
  let funkeln = 0.16 + 0.95 * smoothstep(0.62, 0.9, fract(zufall * 3.1 + zeit * (0.2 + 0.3 * zufall)));
  c += schein * funkeln * step(1.0, tiefe);
  // vereinzelter Himmelsglanz
  let gruppe = smoothstep(0.55, 0.72, rauschen(vec2(g.x + z.welt.x, g.y), vec2(170.0, 22.0)));
  c = mix(c, mix(c, z.glanz.rgb, 0.5), gruppe * smoothstep(0.8, 0.95, zufall) * 0.4);
  let a = smoothstep(-3.0, 1.0, g.y - LINIE + 24.0);
  return vec4(c * a, a);
}
