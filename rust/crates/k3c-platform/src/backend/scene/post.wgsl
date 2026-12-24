// Abschluss der gemalten Szene: Leuchten der hellen Stellen, Sättigung, Kontrast, Vignette, Korn; dann auf das Fenster.

@group(1) @binding(0) var bild: texture_2d<f32>;
@group(1) @binding(1) var schein1: texture_2d<f32>;
@group(1) @binding(2) var schein2: texture_2d<f32>;

struct Out { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };

/// Dreieck über die ganze Fläche.
@vertex
fn vs_voll(@builtin(vertex_index) v: u32) -> Out {
  let p = vec2(f32((v << 1u) & 2u), f32(v & 2u));
  var o: Out;
  o.pos = vec4(p * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  o.uv = p;
  return o;
}

/// Helle Stellen in Viertelgröße.
@fragment
fn fs_hell(o: Out) -> @location(0) vec4<f32> {
  let d = 1.0 / vec2<f32>(textureDimensions(bild));
  var c = textureSampleLevel(bild, klemme, o.uv + d * vec2(-1.0, -1.0), 0.0).rgb;
  c += textureSampleLevel(bild, klemme, o.uv + d * vec2(1.0, -1.0), 0.0).rgb;
  c += textureSampleLevel(bild, klemme, o.uv + d * vec2(-1.0, 1.0), 0.0).rgb;
  c += textureSampleLevel(bild, klemme, o.uv + d * vec2(1.0, 1.0), 0.0).rgb;
  c *= 0.25;
  return vec4(c * smoothstep(0.74, 1.25, max(c.r, max(c.g, c.b))), 1.0);
}

fn gauss(uv: vec2<f32>, achse: vec2<f32>) -> vec4<f32> {
  let d = achse / vec2<f32>(textureDimensions(bild));
  var c = textureSampleLevel(bild, klemme, uv, 0.0).rgb * 0.1146;
  let w = array<f32, 4>(0.2126, 0.1489, 0.0628, 0.0184);
  let r = array<f32, 4>(1.48, 3.45, 5.42, 7.4);
  for (var i = 0; i < 4; i++) {
    c += (textureSampleLevel(bild, klemme, uv + d * r[i], 0.0).rgb + textureSampleLevel(bild, klemme, uv - d * r[i], 0.0).rgb) * w[i];
  }
  return vec4(c, 1.0);
}
@fragment
fn fs_quer(o: Out) -> @location(0) vec4<f32> { return gauss(o.uv, vec2(1.0, 0.0)); }
@fragment
fn fs_hoch(o: Out) -> @location(0) vec4<f32> { return gauss(o.uv, vec2(0.0, 1.0)); }

struct Zelle { @builtin(position) pos: vec4<f32>, @location(0) p: vec2<f32> };

/// Die Zelle der Szene auf dem Fenster.
@vertex
fn vs_fenster(@builtin(vertex_index) v: u32) -> Zelle {
  var e = array<vec2<f32>, 6>(vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 0.0), vec2(1.0, 1.0), vec2(0.0, 1.0));
  let p = z.rect.xy + e[v] * z.rect.zw;
  var o: Zelle;
  o.pos = vec4(p.x * z.ziel.z / z.ziel.x * 2.0 - 1.0, 1.0 - p.y / 540.0, 0.0, 1.0);
  o.p = p;
  return o;
}

@fragment
fn fs_fenster(o: Zelle) -> @location(0) vec4<f32> {
  let s = o.p * z.ziel.zw / z.ziel.xy;
  var c = textureSampleLevel(bild, klemme, s, 0.0).rgb;
  c += textureSampleLevel(schein1, klemme, s, 0.0).rgb * 0.3 + textureSampleLevel(schein2, klemme, s, 0.0).rgb * 0.42;
  c = mix(c, c * z.ton.rgb, z.ton.w);
  let r = (o.p - z.rect.xy) / z.rect.zw;
  let u = (r.x - 0.54) * 1.05;
  let v = (r.y - 0.48) * 1.15;
  let rand = 1.0 - z.stimmung.z * smoothstep(0.12, 0.62, u * u + v * v) - z.stimmung.z * 0.25 * smoothstep(0.25, 0.95, abs(u) * 1.6);
  var w = mix(vec3(hell(c)), c, z.stimmung.x) * rand;
  let weich = 0.8 + 0.2 * (1.0 - exp(-(w - 0.8) / 0.2));
  w = select(w, weich, w > vec3(0.8));
  w = mix(w, w * w * (3.0 - 2.0 * w), (z.stimmung.y - 1.0) * 4.0);
  let korn = fract(sin(dot(floor(o.p) + floor(z.lage.w * 24.0) * 1.7, vec2(12.9898, 78.233))) * 43758.547) - 0.5;
  return vec4((w + korn * 0.016) * (1.0 - z.stimmung.w), 1.0);
}
