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
  let oben = z.lage.x + (40.0 - z.wasserart.w) * z.lage.z;
  let px = vec2(z.rect.x + e[v].x * z.rect.z, mix(oben, z.rect.y + z.rect.w, e[v].y));
  let s = px * z.ziel.zw / z.ziel.xy;
  var o: Out;
  o.pos = vec4(s.x * 2.0 - 1.0, 1.0 - s.y * 2.0, 0.0, 1.0);
  return o;
}

fn hubstelle(i: i32) -> f32 { let k = clamp(i, 0, 39); return z.hub[k / 4][k % 4]; }

/// Hochwasser: Um so viele Punkte steht die Wasserlinie bei x über dem Bett, weich durch die Stützstellen (Catmull-Rom).
fn hub(x: f32) -> f32 {
  let s = (x - z.wasserart.z) * z.lage.z / z.rect.z * 36.0;
  let i = i32(floor(s));
  let f = s - floor(s);
  let a = hubstelle(i - 1); let b = hubstelle(i); let c = hubstelle(i + 1); let d = hubstelle(i + 2);
  return max(b + 0.5 * f * (c - a + f * (2.0 * a - 5.0 * b + 4.0 * c - d + f * (3.0 * (b - c) + d - a))), 0.0);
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

/// Vier Zufallszahlen 0..1 zu einer Zelle (Ganzzahl-Hash, auf jeder Grafikkarte gleich).
fn los(a: i32, b: i32, c: i32) -> vec4<f32> {
  var v = vec4(u32(a + 32768), u32(b + 32768), u32(c + 7), u32(a * 7 + b * 13 + 65536));
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  v = v ^ (v >> vec4(16u));
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  return vec4<f32>(v & vec4(0xffffu)) / 65535.0;
}

/// Glanz als einzelne Pinselstriche: Zeilen, die nach vorn höher werden, darin je Zelle ein linsenförmiger Strich. Er
/// leuchtet als Ganzes, in der Farbe der Sonne, des Monds oder des Feuers über ihm.
fn glanzstriche(farbe: vec3<f32>, g: vec2<f32>, tiefe: f32, t: f32) -> vec3<f32> {
  var c = farbe;
  let zeit = z.lage.w;
  for (var lage = 0; lage < 2; lage++) {
    let v = log(1.0 + tiefe / 150.0) * 40.0 + 0.5 * f32(lage);
    let zeile = floor(v);
    let hoch = (150.0 + tiefe) / 40.0;
    // eine Breite je Zeile, sonst liefen die Striche schräg
    let breite = 150.0 * exp((zeile + 0.5 - 0.5 * f32(lage)) / 40.0) / 40.0 * 7.0;
    let r0 = los(i32(zeile), lage, 91);
    let x = (g.x + z.welt.x) / breite + r0.x;
    let spalte = floor(x);
    let r = los(i32(spalte), i32(zeile), lage);
    // Versatz 0,1 + Schwanken 0,05 + halbe Länge 0,35 = 0,5: Kein Strich ragt über seine Zelle, sonst schnitte sie ihn ab
    let mitte = (spalte + 0.5 + (r.x - 0.5) * 0.2 - r0.x) * breite + sin(zeit * (0.5 + 0.5 * r.y) + r.y * 40.0) * breite * 0.05;
    let dx = (g.x + z.welt.x - mitte) / (breite * (0.15 + 0.2 * r.z));
    let dy = (v - zeile - 0.5 + (r.y - 0.5) * 0.36) * hoch;
    let form = hoch * (0.13 + 0.17 * r.z) * (1.0 - dx * dx) - abs(dy);
    let deckt = clamp(form * z.lage.z * z.ziel.z + 0.5, 0.0, 1.0);
    if (deckt <= 0.0) { continue; }
    let gx = mitte - z.welt.x;
    let puls = 0.62 + 0.38 * sin(zeit * (0.7 + 0.9 * r.w) + r.w * 50.0);
    let lauf = fract(r.w * 7.3 + zeit * (0.03 + 0.05 * r.y));
    // Bahn unter Sonne oder Mond
    let breit = (0.5 + 1.5 * t) * (58.0 + 46.0 * z.welt.y) * 1.25;
    let quer = (gx - z.quelle.x) / breit;
    let bahn = exp(-quer * quer * 2.2) * (1.0 - 0.35 * t) * (1.0 - z.welt.z) * z.fluss.z;
    c = mix(c, z.glanz.rgb, deckt * smoothstep(lauf, lauf + 0.2, bahn * 1.1) * puls * 0.92);
    // Feuer, Portale und Zauber
    let l = max(licht_bei(vec2(gx, 562.0)), licht_bei(vec2(gx, 606.0)));
    let kraft = max(l.r, max(l.g, l.b));
    let an = smoothstep(lauf * 0.7 + 0.3, lauf * 0.7 + 0.5, kraft * kraft * (1.55 - 0.3 * t));
    c = mix(c, min(l / max(kraft, 1e-3) * (0.72 + 0.5 * kraft), vec3(1.0)), deckt * an * puls * 0.9);
    // vereinzelter Himmelsglanz
    let gruppe = smoothstep(0.52, 0.72, rauschen(vec2(mitte, g.y), vec2(170.0, 26.0)));
    c = mix(c, z.glanz.rgb, deckt * gruppe * step(0.45, r.w) * puls * z.fluss.y);
  }
  return c;
}

/// Tropfen von der Decke: je Feld einer nach dem anderen, sein Ring läuft aus und verebbt. Drei Reihen, nach vorn größer.
/// xy = Versatz des Spiegelbilds in Punkten, z = Höhe der Welle −1..1.
fn tropfenringe(g: vec2<f32>, tiefe: f32) -> vec3<f32> {
  let reihe = i32(step(105.0, tiefe)) + i32(step(225.0, tiefe));
  let mitte = array<f32, 3>(55.0, 163.0, 302.0)[reihe];
  let weit = array<f32, 3>(150.0, 200.0, 260.0)[reihe];
  // Feld so breit, dass kein Ring über seinen Rand läuft
  let feld = weit * 2.9;
  let x = (g.x + z.welt.x) / feld + 0.37 * f32(reihe);
  let spalte = floor(x);
  let r = los(i32(spalte), reihe, 57);
  let dauer = 6.0 + 7.0 * r.x;
  let uhr = z.lage.w / dauer + r.y;
  let n = los(i32(spalte), i32(floor(uhr)) & 1023, 61 + reihe);
  let alter = fract(uhr) * dauer;
  let tempo = weit / 4.2;
  let e = vec2((x - spalte - 0.5) * feld - (n.x - 0.5) * 0.9 * weit, (tiefe - mitte) / 0.28);
  let d = length(e);
  let welle = weit * 0.11;
  let kraft = pow(max(1.0 - alter / 4.2, 0.0), 1.4) * smoothstep(0.0, 0.25, alter) * step(n.y, 0.8);
  let u = (d - tempo * alter) / welle;
  let berg = sin(u * 6.283) * exp(-(u + 1.3) * (u + 1.3) * 0.45) * kraft;
  // Einschlag: ein heller Punkt, der gleich vergeht
  let punkt = exp(-d * d / 160.0) * exp(-alter * 5.0) * step(n.y, 0.8);
  return vec3(e / (d + 6.0) * vec2(9.0, 15.0) * berg, berg + punkt * 1.6);
}

@fragment
fn fs(o: Out) -> @location(0) vec4<f32> {
  let g = vorbild(logisch(o.pos.xy));
  let zeit = z.lage.w;
  var tiefe = max(g.y - LINIE, 0.0);
  var glanztiefe = tiefe;
  // Hochwasser: Der ganze Fluss steht höher und spiegelt an der neuen Linie. Über der Böschung fallen die Buchten weg, dort
  // beginnt das Wasser genau auf ihr. Eigene Zweige, damit der Fluss im Bett auf den Punkt gleich bleibt
  let flut = z.wasserart.w > 0.0;
  var linie = LINIE;
  var ueber = 0.0;
  if (flut) {
    let h = hub(g.x);
    ueber = smoothstep(0.0, 26.0, h);
    linie = LINIE - h;
    tiefe = max(g.y - linie, 0.0);
    // Glanz liegt waagerecht: Nur am Ufer folgen seine Zeilen der schrägen Linie
    glanztiefe = tiefe + (0.6 * z.wasserart.w - h) * smoothstep(0.0, 220.0, tiefe);
  }
  let t = clamp(tiefe / 380.0, 0.0, 1.0);
  // Feine Striche am Ufer, grobe vorn; beide Lagen wandern gegeneinander
  let fein = strich(g, 0.8, vec2(zeit * 3.0, zeit * 1.6));
  let grob = strich(g, 1.7, vec2(-zeit * 2.4, zeit * 1.2));
  let gross = smoothstep(0.08, 0.6, t);
  let ab = mix((fein.rg * 2.0 - 1.0) * 64.0 * 0.6, (grob.rg * 2.0 - 1.0) * 64.0 * 1.2, gross);
  let zufall = mix(fein.a, grob.a, step(0.5, gross));
  let takt = sin(zeit * (0.7 + zufall) + zufall * 40.0);
  let wackeln = vec2(takt * (1.0 + 9.0 * t), sin(zeit * 0.9 + zufall * 23.0) * (1.5 + 12.0 * t));
  let y = tiefe + ab.y * (0.5 + 0.8 * t);
  var quelle = vec2(g.x + ab.x * (0.4 + 0.9 * t) + wackeln.x, ACHSE - max(y, 0.0) * (1.18 + 0.3 * t) + wackeln.y * 0.6);
  var weit = 1.0 + 5.0 * t;
  // Ruhiges Wasser verzerrt, wackelt und verwischt weniger und zeigt seine Striche kaum. Ein Zweig, der alles neu rechnet:
  // Der Wald (Ruhe 0) bleibt so auf den Punkt gleich
  let zug = 1.0 - 0.7 * z.fluss.x;
  let ruhig = z.fluss.x > 0.0;
  if (ruhig) {
    let still = vec2(g.x, ACHSE - tiefe * (1.18 + 0.3 * t));
    quelle = still + (quelle - still) * zug;
    weit *= zug;
  }
  var ringe = vec3(0.0);
  if (ruhig && z.wasserart.x > 0.0) {
    ringe = tropfenringe(g, tiefe) * z.wasserart.x;
    quelle += ringe.xy;
  }
  if (flut) { quelle.y += linie - LINIE + 24.0 * ueber; }
  let roh = (szene(quelle) * 2.0 + szene(quelle + vec2(weit, 2.0 * t)) + szene(quelle - vec2(weit, 2.0 * t))) / 4.0;
  let l = hell(roh);
  let k = (z.wasser.w + 0.26 * t) * (1.0 - clamp((l - 0.72) * 2.2, 0.0, 1.0));
  var c = mix(roh * (0.97 - 0.2 * t), z.wasser.rgb * (0.5 + l), k);
  var muster = 1.0 + (mix(fein.b, grob.b, gross) - 0.5) * 1.0 + 0.04 * takt;
  if (ruhig) { muster = mix(1.0, muster, zug); }
  c *= muster;
  if (ruhig) {
    // Klares Wasser: Der Grund steht schon in der Kopie; wo sich Helles spiegelt, deckt es ihn zu
    let sicht = z.wasserart.y * (1.0 - 0.45 * t) * (1.0 - 0.75 * smoothstep(0.3, 0.85, l)) * smoothstep(0.0, 6.0, tiefe);
    if (sicht > 0.0) { c = mix(c, szene(g + ab * vec2(0.16, 0.1) * zug), sicht); }
    c = mix(c * (1.0 + 0.4 * ringe.z), z.glanz.rgb, clamp(ringe.z, 0.0, 1.0) * clamp(ringe.z, 0.0, 1.0) * 0.3);
  }
  if (flut) { c *= 1.0 - (0.4 - 0.24 * ueber) * exp(-tiefe / 6.0); } else { c *= 1.0 - 0.4 * exp(-tiefe / 6.0); }
  // Feuer, Portale und Zauber färben das Wasser weich, darüber liegen die Glanzstriche
  c += licht_bei(vec2(g.x + ab.x * 1.2, 600.0)) * (1.0 - 0.55 * t) * 0.13 * step(1.0, tiefe);
  if (tiefe > 2.0) { c = glanzstriche(c, g, glanztiefe, t); }
  var a = smoothstep(-3.0, 1.0, g.y - LINIE + 24.0);
  if (flut) {
    // Über dem Weg ist es seicht und klar: Beine, Münzen, Warnflächen und Gras scheinen durch, erst zum Bett hin deckt es
    a = smoothstep(-3.0, 1.0, g.y - linie + 24.0 * (1.0 - ueber)) * (1.0 - 0.62 * ueber * (1.0 - smoothstep(4.0, 40.0, tiefe)));
  }
  return vec4(c * a, a);
}
