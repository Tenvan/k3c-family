# B-1118 · Die Spiel-EXE trägt Symbol und Manifest

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW13
- **Projekt:** NAC
- **Erstellt:** 2026-11-19
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Go bettet `native/k3c-game/winres/icon.png` und das Manifest (`winres.json`: Name `K3C.Game`, DPI-Bewusstsein per monitor v2, long-path-aware) als Windows-Ressource ein. Die Rust-EXE (`k3c-game`) hat beides nicht. Ein Ressourcen-Crate ist eine neue Abhängigkeit und braucht Freigabe von Ralf (RU30.6, Haltepunkt). Das Titelleisten-Icon des Fensters setzt Rust nicht (kein API in `k3c-platform`).

## Ziel

Das Spiel hat in Explorer und Taskleiste sein Symbol und bleibt auf hochauflösenden Bildschirmen scharf.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- `build.rs` bettet Symbol und Manifest (`K3C.Game`, DPI per Monitor v2, lange Pfade) nur unter Windows ein.
- Das Symbol passt zum gemalten Look und liegt vorher als Vorschlag mit Code in der Vorschau.

## Nicht-Ziele

Symbol in der Titelleiste (Fenster-API).

## Regeln und Einschränkungen

Neue Bau-Abhängigkeit `winresource` von Ralf freigegeben (2026-12-24, Dialog), feste Version, mindestens zwei Wochen alt.

- **Bereich:** `rust/crates/k3c-game/build.rs`, `rust/crates/k3c-game/assets/**`, `rust/crates/k3c-game/Cargo.toml`, `rust/Cargo.lock`, `tools/rustpaket/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** deps

## Beispiele

Die Verknüpfung auf dem Desktop zeigt das Spielsymbol.

## Ausnahme- und Fehlerfälle

Fehlt die Symboldatei beim Bauen, bricht der Bau mit klarer Meldung ab.

## Akzeptanzkriterien

- **AC-01** Die gebaute `k3c-game.exe` enthält Symbol und Manifest (Prüfung im Paket).
- **AC-02** Bauten ohne Windows laufen unverändert.
- **AC-03** 🧑 Ralf nimmt das Symbol ab.

## Offene Fragen

keine

## Notizen

2026-12-24, NAC aufgeräumt: Freigabe der Abhängigkeit erteilt.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Von 🧑 abgenommen (31.12.2026, Abnahmeliste).
