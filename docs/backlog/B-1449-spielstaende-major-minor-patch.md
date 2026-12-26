# B-1449 · Spielstände tragen Major, Minor und Patch, unladbare verschwinden beim Start

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW17
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-26 🧑 im Gespräch
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Spielstände tragen eine einzelne Nummer (`NATIVE_SAVE_VERSION` 15, `k3c-sim/src/island/save.rs`). Ältere native Stände werden beim Laden abgelehnt, bleiben aber liegen und in der Liste. Ob eine Änderung klein oder groß war, sagt die Nummer nicht.

## Ziel

Man sieht im Spiel nur Spielstände, die auch laden.

## Beteiligte und Zielgruppen

Beide Spieler am PC; Claude bei jeder Änderung am Format.

## Anforderungen

- Jeder native Spielstand trägt Major, Minor und Patch (🧑 2026-12-26).
- **Major** entscheidet, ob er ladbar ist. Hat ein Stand eine ältere Major-Version, löscht ihn das Spiel gleich beim Start, samt seinen Sicherungen, mit Meldung im Log.
- **Minor:** Ein Stand mit älterer Minor-Version wird beim Laden angepasst, Schritt für Schritt bis zur heutigen.
- **Patch:** keine spielrelevante Änderung, lädt ohne Anpassung.
- Mit dem Hub-Umbau beginnt Major 16 (16.0.0).
- Die Regel, wann welche Stelle steigt, steht in `docs/standards/rust-port.md` oder dem dort genannten Ort für den Spielstand.

## Nicht-Ziele

Umrechnung heutiger Stände, Versionen für Einstellungen, Anzeige der Version im Menü.

## Regeln und Einschränkungen

`version` bleibt die ganze Zahl im JSON und ist die Major-Stelle, dazu kommen `minor` und `patch` (fehlen sie, gelten sie als 0). So bleiben die eingefrorenen Stände 1 bis 14 ohne native Regeln unverändert lesbar.

- **Bereich:** `rust/crates/k3c-sim/src/{island,state}/**`, `rust/crates/k3c-room/src/**`, `rust/crates/k3c-game/src/local/**`, `docs/standards/**`
- **Abhängig von:** B-1448
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Spiel 16.2.0: Ein Stand 16.0.3 lädt und wird über 16.1 auf 16.2 angepasst. Ein Stand 15 ist nach dem Start weg.

## Ausnahme- und Fehlerfälle

- Ein **beschädigter** Stand (kein lesbares JSON oder keine Version) wird beim Start wie ein veralteter gelöscht, samt Sicherungen (🧑 2026-12-26: Das Spiel ist in reiner Entwicklung, es gibt noch keine echten Spielstände).
- Ein Stand mit **neuerer** Major- oder Minor-Version (altes Spiel, neuer Stand, etwa vom zweiten PC) wird nicht geladen, aber auch nicht gelöscht.
- Als Spielstand gilt jede `*.json` direkt im Ordner der Spielstände, deren Name nicht mit `_` beginnt. Einstellungen, Logs und andere Dateien bleiben unberührt.
- Aufgeräumt wird nur der eigene Ordner `saves/` neben der EXE. Startet das Spiel mit einem anderen `--saves`, löscht es nichts, denn dort können fremde JSON-Dateien liegen.
- Eine Datei, die sich nicht öffnen lässt (gesperrt, keine Rechte), gilt nicht als beschädigt.
- Scheitert das Löschen, startet das Spiel trotzdem und meldet es im Log.
- Gelöscht wird nur beim Start des Spiels, nie durch Messung, `k3c-game sim` oder das Studio.

## Akzeptanzkriterien

- **AC-01** Test: Beim Start verschwinden Stände mit älterer Major-Version und beschädigte samt Sicherungen; neuere Stände, Einstellungen und Logs bleiben Byte für Byte gleich.
- **AC-02** Test: Ein Stand mit älterer Minor-Version durchläuft die Anpassungen in der richtigen Reihenfolge, einer mit anderer Patch-Version lädt unverändert.
- **AC-03** Alle eingefrorenen Stände unter `testdata/saves` laden weiter wie bisher.

## Offene Fragen

keine

## Notizen

2026-12-26: Vorgabe von Ralf im Gespräch, auch beschädigte Stände löschen. Von Claude ergänzt: Neuere Stände werden nicht gelöscht. Vor der ersten Weitergabe an Spieler die Regel für beschädigte Stände neu ansehen.
