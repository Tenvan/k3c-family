# B-1297 · Das Studio verwaltet lokale Modelle auf einer Einstellungsseite

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** LM1
- **Projekt:** LOK
- **Erstellt:** 2026-11-29
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-11-29 🧑 Chat
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Lokale Modelle liegen von Hand unter `models/`; welche da sind, was sie können und ob die Laufzeit gefunden wird, sieht man im Studio nicht.

## Ziel

Im Studio lassen sich lokale Modelle prüfen, herunterladen, wählen und löschen.

## Beteiligte und Zielgruppen

🧑 am Entwicklungsrechner (AMD RX 6700 XT, Windows). Die Workbench nutzt dieselben Modelle (Bildbeschreibung, Spracherkennung).

## Anforderungen

Neuer Bereich „Einstellungen“ mit der Seite „Lokale Modelle“:

1. Als Designer will ich sehen, ob die Laufzeit gefunden ist, welche Grafikkarte rechnet und wie viel Platz frei ist, und einen Testlauf starten.
2. Als Designer will ich installierte Modelle mit Zweck und Größe sehen (samt mmproj-Datei) und eines als Standard für Assets wählen.
3. Als Designer will ich ein Modell aus einer geprüften Liste herunterladen, den Fortschritt sehen, anhalten, fortsetzen und abbrechen.
4. Als Designer will ich ein Modell nach Bestätigung löschen, bei Spracherkennungs-Modellen mit Warnung.
5. Als Designer will ich eine eigene `.gguf`-Datei hinzufügen und den Modellordner öffnen.

Das Studio bleibt während eines Downloads bedienbar.

## Nicht-Ziele

Freie Download-Adressen oder Modellsuche im Netz; die Laufzeit (Programme) herunterladen oder aktualisieren; Cloud-Modelle.

## Regeln und Einschränkungen

- Design: `docs/decisions/005/mockup-modelle-einstellungen.html` (🧑 abgenommen 2026-11-29).
- Download-Liste: eingecheckte Datei mit Name, Zweck, Dateien, Adresse, Größe, SHA-256, Lizenz. Nur https und erlaubte Hosts, jede Weiterleitung geprüft (Hilfen in `k3c-assetkit`: `net.rs`, `import_download.rs`). Erst Teildatei, nach geprüfter Summe umbenennen; Ziel und Löschen nur unter `models/`. Ein Download startet nur auf Klick.
- Modelle: `*.gguf` in `models/text/` und `models/vision/` ohne `mmproj-*`; Laufzeit llama.cpp in `models/vision/llama/` oder `K3C_LLAMA_DIR`.
- Modellsuche und Prozesslauf, die Studio und Workbench brauchen, wandern nach `k3c-kit`; die Apps hängen nicht voneinander ab.
- Oberfläche nur über `@webkit` (Atomic Design). Review vor dem Commit (Pfad- und Eingabe-Code).

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `rust/tools/crates/k3c-kit/**`, `rust/tools/crates/k3c-assetkit/**`, `rust/tools/crates/k3c-workbench/src/playtest/**`, `tools/k3c-studio/frontend/**`
- **Abhängig von:** –
- **Braucht 🧑:** Freigabe, Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Fünf vorhandene Modelle erscheinen mit Größe; „Standard für Assets“ auf `Qwen3.5-4B` bleibt nach Neustart gesetzt.

## Ausnahme- und Fehlerfälle

- Falsche Prüfsumme, fremder Host oder zu wenig Platz → abgelehnt, keine fertige Datei.
- Laufzeit fehlt → Hinweis mit Ablageort.
- Löschen eines Spracherkennungs-Modells → Warnung, dass die Workbench es nutzt.

## Akzeptanzkriterien

- **AC-01** Die Seite zeigt Laufzeit, installierte Modelle mit Größe und Standardwahl; die Wahl bleibt nach Neustart (Backend- und Frontend-Test).
- **AC-02** Download aus der Liste mit Fortschritt, Anhalten, Fortsetzen, Abbrechen; falsche Summe, fremder Host oder zu wenig Platz → abgelehnt, keine fertige Datei (Backend-Test mit lokalem Testserver).
- **AC-03** Löschen nur nach Bestätigung und nur unter `models/`; Pfade außerhalb werden abgelehnt (Tests).
- **AC-04** Eigene Datei hinzufügen, Ordner öffnen und Testlauf funktionieren (Tests mit Attrappe).
- **AC-05** 🧑 lädt ein Modell über die Seite und nutzt es (manuelle Abnahme).

## Offene Fragen

Welche Modelle stehen in der Download-Liste? Default: Claude schlägt sie nach der Probe (B-1298/AC-08) mit Adresse, Summe und Lizenz vor, 🧑 bestätigt. Bis dahin ist die Liste leer.

## Notizen

Getestet an zwei Nahtstellen: Backend-Methoden des Studios (Vorbild `paperassets`-Tests, `vision_tests.rs`) und die Seite mit Mock-Backend.
