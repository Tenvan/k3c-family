// Gemalte Szene, gemeinsamer Kopf aller Durchgänge: Werte der Szene (Packung: scene.rs, Scene::rows), Farbreihen, Himmel, Dunst.
// Gerechnet wird in Bildmaßen des Vorbilds: Gehlinie y = 626, Bildmitte x = 960, 45,3 Punkte je Unit (`vorbild`).

struct Scene {
  rect: vec4<f32>,         // Zelle in logischen Pixeln (x, y, Breite, Höhe)
  lage: vec4<f32>,         // Gehlinie y, Mitte x (logisch), logische Pixel je Vorbild-Punkt, Zeit in s
  ziel: vec4<f32>,         // Größe der Zwischenfläche in Pixeln, Pixel je logischem Pixel (x, y)
  welt: vec4<f32>,         // Welt-x der Bildmitte in Vorbild-Punkten, Nacht 0..1, Höhe der Quelle 0..1, Stärke der Quelle 0..1
  quelle: vec4<f32>,       // Sonne oder Mond: x, y, Halbmesser, Kern
  quelle_farbe: vec4<f32>, // rgb, Reichweite des Hofs
  hof: vec4<f32>,          // rgb, Scheibe sichtbar 0..1
  dunst: vec4<f32>,        // rgb, Stärke der Nebel
  dunst_licht: vec4<f32>,  // Dunst zur Quelle hin, x der ersten Stelle von wald und helle (Vorbild)
  oben: vec4<f32>,         // Umgebungslicht von oben, Stärke des Hauptlichts auf Figuren
  unten: vec4<f32>,        // Umgebungslicht von unten, Stärke der Lichtkante
  saum: vec4<f32>,         // Farbe des Hauptlichts, Sättigung der Figuren
  strahl: vec4<f32>,       // Farbe der Strahlen, Stärke
  glanz: vec4<f32>,        // Farbe des Glanzes, Stärke der Talstrahlen
  wasser: vec4<f32>,       // Farbe des Wassers, Anteil
  stimmung: vec4<f32>,     // Sättigung, Kontrast, Vignette, Abblenden 0..1
  ton: vec4<f32>,          // Tönung über alles (Blutmond, Wetter), Anteil
  fluss: vec4<f32>,        // Wasser: Ruhe 0..1, Deckkraft der Glanzstriche, Stärke der Glanzbahn (mal Stärke der Quelle); w: wie viel die Lage der Quelle zählt 0..1
  wasserart: vec4<f32>,    // Wasser: Tropfenringe 0..1, Durchsicht auf den Grund 0..1 (beide nur bei Ruhe über 0); Hochwasser: x der ersten Stelle von hub (Vorbild), höchster Hub in Punkten (0 = keins)
  himmel: array<vec4<f32>, 8>,   // rgb, Lage 0..1
  wald: array<vec4<f32>, 8>,     // Walddichte an 32 Stellen, 1/30 der Zelle auseinander
  helle: array<vec4<f32>, 8>,    // Licht im Waldgrund an denselben Stellen
  vorhang: array<vec4<f32>, 8>,  // Lücken im Laub: x (Vorbild), Stärke, Tiefe, Muster
  reihen: array<vec4<f32>, 96>,  // 16 Farbreihen zu je 6 Farben, dunkel nach hell; w der ersten 32: Schleier an den Stellen von wald
  hub: array<vec4<f32>, 10>,     // Hochwasser: Hub der Wasserlinie an 40 Stellen, 1/36 der Zelle auseinander
};

@group(0) @binding(0) var<uniform> z: Scene;
@group(0) @binding(1) var kachel: sampler;
@group(0) @binding(2) var klemme: sampler;
@group(0) @binding(3) var rausch: texture_2d<f32>;

const GEH = 626.0;
const WOLKE = 0u; const FERN1 = 1u; const FERN2 = 2u; const WALD1 = 3u; const WALD2 = 4u; const TIEF = 5u;
const LAUB = 6u; const RINDE = 7u; const MOOS = 8u; const ERDE = 9u; const GRAS = 10u; const STEIN = 11u;
const HOLZ = 12u; const TUCH = 13u; const BURG = 14u; const VORN = 15u;

fn vorbild(p: vec2<f32>) -> vec2<f32> {
  return vec2(960.0 + (p.x - z.lage.y) / z.lage.z, GEH + (p.y - z.lage.x) / z.lage.z);
}

/// Logische Pixel zu einem Fragment der Zwischenfläche und die Stelle in ihr (0..1).
fn logisch(frag: vec2<f32>) -> vec2<f32> { return frag / z.ziel.zw; }
fn stelle(frag: vec2<f32>) -> vec2<f32> { return frag / z.ziel.xy; }

fn reihe(r: u32, t: f32) -> vec3<f32> {
  let l = clamp(t, 0.0, 1.0) * 5.0;
  let i = min(u32(l), 4u);
  return mix(z.reihen[r * 6u + i].rgb, z.reihen[r * 6u + i + 1u].rgb, l - f32(i));
}

fn hell(c: vec3<f32>) -> f32 { return dot(c, vec3(0.299, 0.587, 0.114)); }

/// Weiches Rauschen 0..1 (Kachel 256 Punkte, vier Lagen in den Kanälen r = grob bis a = fein).
fn wolkig(p: vec2<f32>) -> f32 {
  let n = textureSampleLevel(rausch, kachel, p / 256.0, 0.0);
  return dot(n, vec4(0.5, 0.27, 0.15, 0.08));
}

/// Wie `wolkig` mit der Zellgröße in Punkten.
fn rauschen(p: vec2<f32>, zelle: vec2<f32>) -> f32 { return wolkig(p * 32.0 / zelle); }

fn feld(i: i32) -> f32 { let k = clamp(i, 0, 31); return z.wald[k / 4][k % 4]; }
fn feld2(i: i32) -> f32 { let k = clamp(i, 0, 31); return z.helle[k / 4][k % 4]; }
/// Lage im Feld der Walddichte zu einem x des Vorbilds.
fn spalte(x: f32) -> f32 { return (x - z.dunst_licht.w) * z.lage.z / z.rect.z * 30.0; }
fn wald(x: f32) -> f32 { let s = spalte(x); let i = i32(floor(s)); return mix(feld(i), feld(i + 1), fract(s)); }
fn waldhelle(x: f32) -> f32 { let s = spalte(x); let i = i32(floor(s)); return mix(feld2(i), feld2(i + 1), fract(s)); }

/// Schleier 0..1: wie viel Waldgrund und Strahlen hier wirken; läuft am Waldrand über mehrere Units aus.
fn saum(x: f32) -> f32 {
  let s = spalte(x);
  let i = i32(floor(s));
  return mix(z.reihen[clamp(i, 0, 31)].w, z.reihen[clamp(i + 1, 0, 31)].w, fract(s));
}

fn himmelfarbe(g: vec2<f32>) -> vec3<f32> {
  let v = clamp(g.y / 640.0, 0.0, 1.0);
  var c = z.himmel[0].rgb;
  for (var i = 1; i < 8; i++) {
    let a = z.himmel[i - 1].w;
    c = mix(c, z.himmel[i].rgb, clamp((v - a) / max(z.himmel[i].w - a, 1e-4), 0.0, 1.0));
  }
  let d = g - z.quelle.xy;
  let l = length(vec2(d.x * 0.6, d.y * select(1.0, 1.5, d.y < 0.0)));
  c = mix(c, z.hof.rgb, exp(-pow(l / z.quelle_farbe.w, 1.25)) * 0.8 * z.welt.w);
  return mix(c, z.quelle_farbe.rgb, exp(-l / (z.quelle.z * 1.7)) * 0.75 * z.quelle.w * z.welt.w);
}

/// Dunstfarbe einer Stelle: zur Quelle hin heller.
fn dunstfarbe(g: vec2<f32>) -> vec3<f32> {
  let d = length(vec2(g.x - z.quelle.x, (g.y - z.quelle.y) * 0.7));
  return mix(z.dunst.rgb, z.dunst_licht.rgb, exp(-pow(d / 420.0, 1.4)) * z.welt.w);
}

/// Licht in der Tiefe des Waldes: vom Dunkel innen zum Glühen am Waldrand.
fn waldlicht(g: vec2<f32>) -> vec3<f32> {
  let t = waldhelle(g.x) * 0.95 - abs(g.y - 330.0) / 1700.0 + 0.1 + (rauschen(vec2(g.x + z.welt.x * 0.5, g.y), vec2(120.0, 90.0)) - 0.5) * 0.25;
  // Quelle hinter dem Wald: weiches Glühen zwischen den Stämmen
  let glut = 0.3 * exp(-pow(distance(g, z.quelle.xy) / 260.0, 1.3)) * z.welt.w * smoothstep(0.2, 0.75, wald(z.quelle.x));
  return reihe(TIEF, t * 0.86 + glut);
}

/// Farbe des Waldgrunds beim Schleier `v`: Zum Freien hin geht sie in den Dunst der Landschaft über.
fn waldfarbe(g: vec2<f32>, v: f32) -> vec3<f32> { return mix(dunstfarbe(g), waldlicht(g), mix(0.15, 1.0, v)); }

/// Richtung von einer Stelle zur Quelle.
fn zur_quelle(g: vec2<f32>) -> vec2<f32> { return normalize(z.quelle.xy - g + vec2(0.0, 0.001)); }
