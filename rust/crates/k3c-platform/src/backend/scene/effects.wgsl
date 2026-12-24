// Gemalte Szene: Punktlichter, Strahlen, Wasser. Alles außer dem Wasser rechnet auf Flächen in Viertelgröße.

struct Voll { @builtin(position) pos: vec4<f32> };

/// Rechteck über die Zelle der Szene.
@vertex
fn vs_zelle(@builtin(vertex_index) v: u32) -> Voll {
  var e = array<vec2<f32>, 6>(vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 0.0), vec2(1.0, 1.0), vec2(0.0, 1.0));
  let s = (z.rect.xy + e[v] * z.rect.zw) * z.ziel.zw / z.ziel.xy;
  var o: Voll;
  o.pos = vec4(s.x * 2.0 - 1.0, 1.0 - s.y * 2.0, 0.0, 1.0);
  return o;
}

// ---------- Punktlichter ----------
struct Lampe { @location(0) ort: vec4<f32>, @location(1) farbe: vec4<f32> }; // x, y, Reichweite (logisch), Stärke; rgb
struct LampeOut { @builtin(position) pos: vec4<f32>, @location(0) d: vec2<f32>, @location(1) @interpolate(flat) f: vec4<f32> };

@vertex
fn vs_lampe(@builtin(vertex_index) v: u32, i: Lampe) -> LampeOut {
  var e = array<vec2<f32>, 6>(vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0));
  let s = (i.ort.xy + e[v] * i.ort.z) * z.ziel.zw / z.ziel.xy;
  var o: LampeOut;
  o.pos = vec4(s.x * 2.0 - 1.0, 1.0 - s.y * 2.0, 0.0, 1.0);
  o.d = e[v];
  o.f = vec4(i.farbe.rgb, i.ort.w);
  return o;
}

struct LampeZiel { @location(0) licht: vec4<f32>, @location(1) richtung: vec4<f32> };

@fragment
fn fs_lampe(o: LampeOut) -> LampeZiel {
  let d = length(o.d);
  let a = pow(max(1.0 - d, 0.0), 2.4) * o.f.a;
  var r: LampeZiel;
  r.licht = vec4(o.f.rgb * a, 0.0);
  r.richtung = vec4(-o.d / max(d, 0.08) * a * hell(o.f.rgb), 0.0, 0.0);
  return r;
}

// ---------- Strahlen ----------
@group(1) @binding(0) var maske: texture_2d<f32>;

/// Lücken im Laub eines Vorhangs in der Höhe y: wenige klare Spalten, fein zerfranst. 0 zu, 1 offen.
fn luecke(y: f32, muster: f32) -> f32 {
  let w = 2.4 * sin(z.lage.w * 0.35 + y / 31.0 + muster) + 1.3 * sin(z.lage.w * 0.6 - y / 17.0);
  let n = textureSampleLevel(rausch, kachel, vec2((y + w) / 190.0 + muster * 0.37, muster * 0.183 + 0.11), 0.0);
  let f = textureSampleLevel(rausch, kachel, vec2((y + w) / 70.0 + muster * 0.71, muster * 0.291 + 0.43), 0.0);
  return clamp(smoothstep(0.46, 0.7, n.r * 0.55 + f.r * 0.45) * (0.55 + 0.75 * f.g) + 0.25 * smoothstep(0.62, 0.8, f.b), 0.0, 1.0);
}

@fragment
fn fs_strahlen(o: Voll) -> @location(0) vec4<f32> {
  // Viertelgröße: Fragment mal vier ist der Punkt der großen Fläche
  let g = vorbild(o.pos.xy * 4.0 / z.ziel.zw);
  let q = z.quelle.xy;
  let hin = q - g;
  let weg = length(hin);
  let zu = hin / max(weg, 1.0);
  // Schatten: Stämme und Kronen zwischen Punkt und Quelle schlucken Licht, der Dunst füllt nach
  var summe = 0.0;
  let versatz = fract(sin(dot(floor(o.pos.xy), vec2(12.9898, 78.233))) * 43758.547);
  for (var i = 0; i < 22; i++) {
    let r = (f32(i) + versatz) * 20.0;
    if (r > weg) { break; }
    let p = g + zu * r;
    let l = vec2(z.lage.y + (p.x - 960.0) * z.lage.z, z.lage.x + (p.y - GEH) * z.lage.z) * z.ziel.zw / z.ziel.xy;
    summe += textureSampleLevel(maske, klemme, l, 0.0).r * exp(-r / 150.0);
  }
  let schatten = exp(-summe * 20.0 * 0.02);
  // Lücken: Wo die Gerade zur Quelle einen Vorhang kreuzt, entscheidet dort die Höhe
  var frei = 1.0;
  let seite = sign(hin.x);
  for (var k = 0; k < 8; k++) {
    let v = z.vorhang[k];
    let vor = (v.x - g.x) * seite;
    if (v.y <= 0.0 || (q.x - v.x) * seite <= 1.0) { continue; }
    // Von oben fällt nach, was der Vorhang weit hinter sich schluckt
    let t = smoothstep(-0.35 * v.z, 0.65 * v.z, vor) * exp(-max(vor, 0.0) / 760.0);
    let y = q.y + (g.y - q.y) * (v.x - q.x) / min(abs(g.x - q.x), 1e6) * -seite;
    frei *= 1.0 - t * v.y * (1.0 - luecke(y, v.w));
  }
  let winkel = atan2(-hin.y, abs(hin.x));
  // Hinter dem Wald fächert die Quelle in schmalen Bahnen durch die Stämme, im Freien beginnt das Licht weich unter ihrer Höhe
  let hinter = max(smoothstep(0.2, 0.75, wald(q.x)), smoothstep(0.05, 0.5, wald(g.x)) * (1.0 - smoothstep(260.0, 760.0, abs(hin.x))));
  let bahn = luecke(winkel * 210.0 + 40.0, 5.0);
  frei *= mix(0.3 + 0.6 * bahn, (0.1 + 0.8 * bahn) * smoothstep(30.0, 430.0, weg), hinter);
  let steil = smoothstep(0.0, mix(0.5, 0.75, hinter), winkel);
  return vec4(vec2(frei * schatten * steil, schatten) * z.fluss.w, 0.0, 1.0);
}
