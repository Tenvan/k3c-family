//! RU33.1 (AC-02): Die Läufe des Spiels (`k3c_game::runs::exec`, im Prozess) geben für dieselben Aufrufe dieselben JSON-Zeilen
//! und Exit-Codes aus wie `k3c-sim` (Go). Die Vergleichsdateien schreibt der Go-Test `TestRustRef` aus `engine/simcli` mit
//! dem Schalter `-write` nach `testdata/rust/runs/`. Bei `error`-Zeilen, deren Text aus Gos `flag`-Paket oder JSON-Fehlern
//! stammt, zählen nur Zeile `event` und Code.
//!
//! RU40.1: Die Fälle `balance-*` laufen mit `--legacy` (Regeln des Go-Orakels, ohne die nativen Regeln des Rust-Spiels);
//! `pre` ist ein Vorlauf, der Dateien nach `{tmp}` schreibt (`balance --replay-dir`), `{tmp}` liegt unter `.work/`.

#![allow(clippy::expect_used)]

use k3c_game::runs::{self, gojson, stop::Stop};
use k3c_sim::building::special::SPECIALS;
use k3c_sim::unit::ninja::{DOJO, NINJA};
use serde_json::Value;

fn root() -> String {
    format!("{}/../../..", env!("CARGO_MANIFEST_DIR"))
}

fn lines(out: &[u8]) -> Vec<String> {
    String::from_utf8_lossy(out).lines().map(ToString::to_string).collect()
}

fn event(line: &str) -> String {
    let v: Value = serde_json::from_str(line).expect("JSON-Zeile");
    v["event"].as_str().unwrap_or_default().to_string()
}

/// Rust kennt die Basis-Datei `welt-events` (RU62), Go nicht: Die Zeile `world values` verliert sie vor dem Vergleich.
fn without_welt_events(line: &str) -> String {
    let report = gojson::raw_field(line, "report").unwrap_or_default();
    let base = gojson::raw_field(report, "base").unwrap_or_default();
    match gojson::raw_entries(base).into_iter().find(|(k, _)| k == "welt-events") {
        Some((_, raw)) => line.replacen(&format!(",\"welt-events\":{raw}"), "", 1),
        None => line.to_string(),
    }
}

/// B-1244: Das Schiff kostet seit dem Orakel mehr (`data/ship.json`). In den Zeilen `world values` fallen die drei
/// Abschnitts-Kosten auf die Werte des Orakels zurück; alles andere bleibt byte-genau.
fn without_ship_costs(line: &str) -> String {
    [
        (
            "\"cost\":{\"gold\":25,\"wood\":240}",
            "\"cost\":{\"gold\":10,\"wood\":80}",
        ),
        (
            "\"cost\":{\"gold\":30,\"stone\":180,\"copper\":120}",
            "\"cost\":{\"gold\":20,\"stone\":60,\"copper\":40}",
        ),
        (
            "\"cost\":{\"gold\":30,\"iron\":120,\"crystal\":60}",
            "\"cost\":{\"gold\":30,\"iron\":40,\"crystal\":20}",
        ),
    ]
    .iter()
    .fold(line.to_string(), |l, (now, old)| l.replacen(now, old, 1))
}

/// B-1246: Die Standard-Welt übersteuert `recruitCamp.perDay`, Go kennt den Nachwuchs je Tag nicht. Aus der Zeile
/// `world values` der Standard-Welt fällt nur dieser Override (mit beliebiger Zahl); alles andere bleibt byte-genau.
fn without_per_day(line: &str) -> String {
    let (key, tail) = ("\"overrides\":{\"economy\":{\"recruitCamp\":{\"perDay\":", "}}}");
    let Some((head, rest)) = line.split_once(key) else {
        return line.to_string();
    };
    let after = rest.trim_start_matches(|c: char| c.is_ascii_digit());
    match after.strip_prefix(tail) {
        Some(after) => format!("{head}\"overrides\":{{}}{after}"),
        None => line.to_string(),
    }
}

/// B-1385: `hub.json` kennt `topHubLevel` (Treppe runter auf Tiefe 0), Go nicht. Aus den Zeilen `world values` fällt nur
/// dieses Feld (letztes Feld seines Platzes).
fn without_top_hub_level(line: &str) -> String {
    let key = ",\"topHubLevel\":";
    let Some((head, rest)) = line.split_once(key) else {
        return line.to_string();
    };
    format!("{head}{}", rest.trim_start_matches(|c: char| c.is_ascii_digit()))
}

/// B-1252: `economy.json` kennt `maxMarkedStones`, Go die Markier-Grenze nicht. Aus den Zeilen `world values` fällt nur
/// dieses Feld (mit beliebiger Zahl).
fn without_marked_limit(line: &str) -> String {
    let cut = line.split_once("\"maxMarkedStones\":").and_then(|(head, rest)| {
        let after = rest
            .trim_start_matches(|c: char| c.is_ascii_digit())
            .strip_prefix(',')?;
        Some(format!("{head}{after}"))
    });
    cut.unwrap_or_else(|| line.to_string())
}

/// NW10: `economy.json` führt mit `folk` die Werte der eigenen Leute, Go kennt sie nicht. Nur dieses Objekt fällt weg; es
/// ist flach und steht als Letztes in der Datei.
fn without_folk(line: &str) -> String {
    let parts = line.split_once(",\"folk\":{");
    let cut = parts.and_then(|(head, rest)| Some(format!("{head}{}", rest.split_once('}')?.1)));
    cut.unwrap_or_else(|| line.to_string())
}

/// WN2.3: Die Welt-Daten sind seit dem Orakel geändert: Sengoku erbt nicht mehr von Nil, die Gegner-Namen in Nil stehen
/// ohne wörtliche Anführungszeichen, und Nil übersteuert den Sandsturm. B-1591 benennt acht weitere Gegner. Aus
/// `world values` der Welt Nil fallen genau diese Unterschiede.
fn without_nil_edits(line: &str) -> String {
    let line = line
        .replacen("\"children\":[\"sengoku\"]", "\"children\":[]", 1)
        .replacen("\"economy\":{\"recruitCamp\":{\"perDay\":2}},", "", 1)
        .replacen(
            ",\"welt-events\":{\"events\":{\"sandstorm\":{\"everyNights\":6}}}",
            "",
            1,
        );
    // Die neuen Namen stehen vor Skorpion und Mumie, die das Orakel schon kennt
    let ends = ["\"greed\":{\"name\":\"Grabräuber\"", "\"wolf\":{\"name\":\"Skorpion\""].map(|e| line.rfind(e));
    let line = match ends {
        [Some(from), Some(to)] => [&line[..from], &line[to..]].concat(),
        _ => line,
    };
    ["Skorpion", "Mumie"].iter().fold(line, |l, name| {
        l.replace(&format!("\"name\":\"\\\"{name}\\\"\""), &format!("\"name\":\"{name}\""))
    })
}

/// `windupSeconds` (B-1370, Ausholzeit des Flächenangriffs) und `fleeSpeedFactor` (B-1420, Tempo der Flucht) sind neu, das
/// Orakel kennt sie nicht.
fn without_new_fields(line: &str) -> String {
    line.replace(",\"windupSeconds\":0.7", "")
        .replace(",\"windupSeconds\":1.2", "")
        .replace(",\"fleeSpeedFactor\":1.25", "")
        // Abnahme 2026-12-28: Randbäume (B-1550), ein Handwerker je Ader (B-1559)
        .replace(",\"markableEdgeTrees\":5", "")
        .replace(",\"nativeVeinWorkers\":1", "")
        .replace(",\"secondBuilderSeconds\":9,\"thirdBuilderSeconds\":18", "")
        // Gäste der Taverne (B-1558), Schritte der Endbosse am Bau (B-1544)
        .replace(",\"cost\":5},\"levels\"", "},\"levels\"")
        // Ankunftsschutz (B-1447): neues Feld und sein Satz im Kommentar
        .replace(",\"arrivalShieldSeconds\":2.6", "")
        .replace(",\"campOffsetUnits\":40", "")
        // B-1525: die Welten setzen feste Lager, die eingefrorenen Daten kennen das nicht
        .replace(",\"hub\":{\"campOffsetUnits\":135}", "")
        .replace(",\"campOffsetUnits\":0.0", "")
        .replace(",\"campOffsetUnits\":0", "")
        .replace(",\"gateCost\":8,\"gateTravelMin\":2,\"gateTravelMax\":10,\"gateOffsetUnits\":-4", "")
        .replace(" arrivalShieldSeconds = Schutz nach dem Wechsel der Ebene, solange das Bild lädt (B-1447), endet mit Schlag, Skill oder Zahlen;", "")
}

/// Der Endzustand-Hash einer Wiedergabe (`balance --play`) gleicht nicht dem von Go: Die Rust-Insel hat kein JSON, gehasht
/// wird ihre `Debug`-Ausgabe (`k3c_balance::replay::end_hash`). Die Zeile verliert ihn vor dem Vergleich; Ticks, Burgfall und
/// Warnungen zählen.
fn without_end_hash(line: &str) -> String {
    let key = "\"endHash\":\"";
    let Some(at) = line.find(key) else {
        return line.to_string();
    };
    let value = at + key.len();
    let end = line[value..].find('"').map_or(line.len(), |n| value + n + 1);
    let end = if line[end..].starts_with(',') { end + 1 } else { end };
    format!("{}{}", &line[..at], &line[end..])
}

/// Die erste Stelle, an der zwei Zeilen auseinandergehen, mit Umgebung.
fn first_diff(got: &str, want: &str) -> String {
    let at = got.chars().zip(want.chars()).take_while(|(a, b)| a == b).count();
    let cut = |s: &str| s.chars().skip(at.saturating_sub(60)).take(160).collect::<String>();
    format!("ab Zeichen {at}\n  Rust: {}\n  Go:   {}", cut(got), cut(want))
}

/// B-1584: Der Hafen der ersten Insel steht heute näher an der Burg als im Orakel.
const HARBOR_NOW: &str = r#"{ "kind": "harbor", "slot": -1 }"#;
const HARBOR_ORACLE: &str = r#"{ "kind": "harbor", "slot": -6 }"#;

/// B-1388 (Ansage 🧑 2026-12-24): Startgold und Beutel stehen auf 100, das Orakel rechnet mit 14 und 30. Die Läufe lesen
/// darum eine Kopie der Daten unter `tmp`, in der nur diese beiden Werte, ihre Erklärung und der Hafen zurückgesetzt sind. `sim run`
/// nimmt seine Werte immer aus den eingebetteten Daten, siehe `with_new_gold`.
fn oracle_data(tmp: &str) {
    fn copy(from: &std::path::Path, to: &std::path::Path) {
        std::fs::create_dir_all(to).expect("Ordner");
        for e in std::fs::read_dir(from).expect("data/").map(|e| e.expect("Eintrag")) {
            let to = to.join(e.file_name());
            if e.path().is_dir() {
                copy(&e.path(), &to);
            } else {
                std::fs::copy(e.path(), to).expect("Kopie");
            }
        }
    }
    let dir = std::path::Path::new(tmp).join("data");
    copy(&std::path::Path::new(&root()).join("data"), &dir);
    for (file, now, old) in [
        (
            "economy.json",
            "Startgold 100, Beutel 100 (B-1388, außerhalb der Skala)",
            "Startgold 14, Beutel 30",
        ),
        (
            "economy.json",
            "\"startGold\": 100, \"maxGold\": 100",
            "\"startGold\": 14, \"maxGold\": 30",
        ),
        ("worlds/standard.json", HARBOR_NOW, HARBOR_ORACLE),
    ] {
        let path = dir.join(file);
        let text = std::fs::read_to_string(&path).expect(file);
        assert!(text.contains(now), "{file} ohne {now}");
        std::fs::write(&path, text.replacen(now, old, 1)).expect(file);
    }
}

/// B-1388: Das Gold am Ende von `sim run` mit Startgold 100 statt 14: Wer nichts zahlt, behält alles; wer im Fall
/// `run-zwei-spieler` zahlt, wird nicht mehr leer. Jede andere Zeile bleibt, wie sie ist.
fn with_new_gold(line: &str) -> String {
    line.replacen("Gold je Monarch: 14\\n", "Gold je Monarch: 100\\n", 1)
        .replacen("Gold je Monarch: 0, 14\\n", "Gold je Monarch: 56, 100\\n", 1)
}

/// B-1389: Die Entwürfe der Fälle `world-check` tragen noch die Texte der Flaschenpost, die Welt-Prüfung kennt sie nicht
/// mehr. Nur dieses Feld fällt aus der Eingabe.
fn without_bottles(stdin: &str) -> String {
    let mut v: Value = serde_json::from_str(stdin).expect("Eingabe");
    let story = v.pointer_mut("/draft/story").and_then(Value::as_object_mut);
    assert!(
        story.and_then(|s| s.remove("bottles")).is_some(),
        "Entwurf ohne Flaschenpost"
    );
    v.to_string()
}

/// Die Argumente eines Falls unter `key` (`args` oder `pre`): `{tmp}` ersetzt, `--data` und bei `balance` `--legacy` dahinter.
fn call_args(want: &Value, key: &str, tmp: &str) -> Vec<String> {
    let Some(list) = want[key].as_array() else {
        return Vec::new();
    };
    let mut args: Vec<String> = list
        .iter()
        .map(|a| a.as_str().expect("Text").replace("{tmp}", tmp))
        .collect();
    if !args.is_empty() {
        args.push("--data".into());
        args.push(format!("{tmp}/data"));
        if args[0] == "balance" {
            // Go kennt die nativen Regeln des Rust-Spiels nicht (Hafenstart, Wächter-Bäume): Vergleich mit den Regeln des
            // Orakels
            args.push("--legacy".into());
        }
    }
    args
}

/// Die Zeilen unter `out` der Vergleichsdatei.
fn want_lines(want: &Value) -> Vec<String> {
    want["out"]
        .as_array()
        .expect("out")
        .iter()
        .map(|l| l.as_str().expect("Zeile").to_string())
        .collect()
}

/// B-1009: Der Beruf `craftsman` heißt in `data/troops.json` seit dem Orakel „Geselle“.
fn with_old_name(line: &str) -> String {
    line.replace("Geselle", "Handwerker")
}

/// B-1385: Die Erklärung `notes` der hub.json ist Freitext; ihr geänderter Schluss fällt aus beiden Seiten.
fn without_hub_notes(line: &str) -> String {
    let key = "startTroops: damit die erste Nacht";
    let Some((head, rest)) = line.split_once(key) else {
        return line.to_string();
    };
    // Der geänderte Teil ist der Schluss des Textes, bis zu seinem schließenden Anführungszeichen
    match rest.find('"') {
        Some(end) => format!("{head}{key}{}", &rest[end..]),
        None => line.to_string(),
    }
}

/// B-1419: Jede Stufe trägt einen Bau, Go kennt ihn nur in der tiefsten. Aus der Zeile `world level` fällt nur dieser Eintrag.
fn without_side_lair(line: &str) -> String {
    let key = "{\"kind\":\"lair\",";
    let Some((head, rest)) = line.split_once(key) else {
        return line.to_string();
    };
    match rest.split_once("},") {
        Some((_, tail)) => format!("{head}{tail}"),
        None => line.to_string(),
    }
}

/// B-1429: Die Notizen von Werkstatt, Schmiede und Rüstkammer in buildings.json sind Freitext und beschreiben heute die
/// nativen Regeln; sie fallen aus beiden Seiten, alle anderen Felder bleiben im Vergleich.
fn without_craft_notes(line: &str) -> String {
    let mut out = line.to_string();
    for kind in ["workshop", "smithy", "armory"] {
        let (site, key) = (format!("\"{kind}\":{{\"name\":"), "\"notes\":\"");
        let Some(at) = out.find(&site) else { continue };
        let Some(from) = out[at..].find(key).map(|n| at + n + key.len()) else {
            continue;
        };
        if let Some(len) = out[from..].find('"') {
            out.replace_range(from..from + len, "");
        }
    }
    out
}

/// Der Ninja und die Häuser, die nur eine Welt hat (B-1431, B-1418): Das Orakel kennt sie nicht, weder als Art noch als Änderung der Welt.
fn without_world_houses(l: &str) -> String {
    let mut out = l.to_string();
    for kind in [DOJO, NINJA].into_iter().chain(SPECIALS) {
        let key = format!("\"{kind}\":{{");
        while let Some(at) = out.find(&key) {
            let mut depth = 0;
            let close = out[at..].find(|c| {
                depth += i32::from(c == '{') - i32::from(c == '}');
                c == '}' && depth == 0
            });
            let end = at + close.expect("Klammer zu") + 1;
            let end = end + usize::from(out[end..].starts_with(','));
            out.replace_range(at..end, "");
        }
    }
    out.replace("\"buildings\":{},", "")
}

/// Alle Unterschiede einer `world values`-Zeile zum Orakel, die aus späteren Änderungen der Daten kommen.
fn without_world_edits(name: &str, l: &str) -> String {
    let l = without_top_hub_level(&without_folk(&without_marked_limit(&without_welt_events(l))));
    let l = without_craft_notes(&without_hub_notes(&without_world_houses(&l)));
    without_ship_costs(&match name {
        "world-values-standard.json" => without_per_day(&l),
        "world-values-nil.json" => without_nil_edits(&l),
        _ => l,
    })
}

/// Führt einen Fall aus und vergleicht Exit-Code und Zeilen mit Go.
fn check_case(name: &str, want: &Value, tmp: &str) {
    let pre = call_args(want, "pre", tmp);
    if !pre.is_empty() {
        let (mut out, mut err) = (Vec::new(), Vec::new());
        let code = runs::exec(&pre, &mut "".as_bytes(), &mut out, &mut err, &Stop::never());
        assert_eq!(code, 0, "{name}: Vorlauf {}", String::from_utf8_lossy(&err));
    }
    let args = call_args(want, "args", tmp);
    let mut stdin = want["stdin"].as_str().expect("stdin").to_string();
    if name.starts_with("world-check") {
        stdin = without_bottles(&stdin);
    }
    let (mut out, mut err) = (Vec::new(), Vec::new());
    let code = runs::exec(&args, &mut stdin.as_bytes(), &mut out, &mut err, &Stop::never());
    assert_eq!(
        i64::from(code),
        want["code"].as_i64().expect("code"),
        "{name}: Exit-Code"
    );
    let normalize = |l: &String| match name {
        n if n.starts_with("world-values") => without_world_edits(n, &without_new_fields(l)),
        "world-level-standard.json" => without_side_lair(l),
        "balance-play.json" => without_end_hash(l),
        n if n.starts_with("run-") => with_new_gold(l),
        _ => l.clone(),
    };
    let got: Vec<String> = lines(&out).iter().map(|l| with_old_name(&normalize(l))).collect();
    let want_lines: Vec<String> = want_lines(want).iter().map(normalize).collect();
    assert_eq!(got.len(), want_lines.len(), "{name}: Zahl der Zeilen\n{got:?}");
    for (g, w) in got.iter().zip(&want_lines) {
        let json_error =
            event(w) == "error" && (w.contains("flag") || w.contains("Eingabe-JSON: invalid") || w.contains("EOF"));
        if json_error {
            assert_eq!(event(g), event(w), "{name}");
        } else {
            assert!(g == w, "{name}: {}", first_diff(g, w));
        }
    }
}

#[test]
fn laeufe_gleich_go() {
    let dir = format!("{}/testdata/rust/runs", root());
    // Ordner für `{tmp}` in den Fällen, die Dateien schreiben (balance --play); im Repo, nie im Temp (CLAUDE.md)
    let tmp = format!("{}/.work/runs-ref-{}", root(), std::process::id());
    std::fs::create_dir_all(&tmp).expect("Ordner");
    oracle_data(&tmp);
    let mut names: Vec<_> = std::fs::read_dir(&dir)
        .expect("Vergleichsdateien (Go-Test RustRef mit -write, siehe Kopf der Datei)")
        .filter_map(|e| e.ok()?.file_name().to_str().map(ToString::to_string))
        .filter(|n| n.ends_with(".json"))
        .collect();
    names.sort();
    assert!(names.len() >= 8, "nur {} Fälle", names.len());
    for name in names {
        let want: Value =
            serde_json::from_str(&std::fs::read_to_string(format!("{dir}/{name}")).expect("Datei")).expect("JSON");
        check_case(&name, &want, &tmp);
    }
    let _ = std::fs::remove_dir_all(&tmp);
}
