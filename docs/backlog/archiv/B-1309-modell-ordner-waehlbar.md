# B-1309 · Der Modell-Ordner ist in den Einstellungen wählbar, vorhandene Modelle ziehen mit um

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** LM7
- **Projekt:** LOK
- **Erstellt:** 2026-11-30
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 🧑 2026-12-02 Chat (rückwirkend, Abschluss LOK)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Modelle und Laufzeit liegen fest unter `models/` im Repo (`k3c_kit::llm`, Studio und Workbench). Große Modelle (mehrere GB) sollen auf ein anderes Laufwerk.

## Ziel

Ralf wählt unter Einstellungen › Lokale Modelle einen anderen Modell-Ordner; vorhandene Modelle, Laufzeit und angefangene Downloads ziehen dorthin um. Studio und Workbench finden sie danach dort.

## Beteiligte und Zielgruppen

🧑 im Studio; die Workbench liest denselben Ordner (Spieltest: Bildmodelle, Spracherkennung).

## Anforderungen

1. Der gewählte Ordner steht in `models/ordner.json` im Repo (`{"dir": "D:/k3c-models"}`, ignoriert wie `models/`); ohne Datei gilt `models/`.
2. Pfade der Modelle bleiben logisch `models/vision/x.gguf`; `k3c_kit::llm` löst sie über den gewählten Ordner auf (Liste, Laufzeit, Spracherkennung der Workbench).
3. Ordner wechseln verschiebt alles aus dem bisherigen Ordner in den neuen; gleichnamige Dateien dort werden überschrieben. `models/ordner.json` und `models/studio.json` bleiben im Repo.
4. Verschieben erst umbenennen, bei anderem Laufwerk kopieren (über `<datei>.copy`) und dann löschen. Erst nach vollständigem Verschieben gilt der neue Ordner.
5. Abgelehnt: relativer Pfad, Ziel im bisherigen Ordner, laufender Download. Leeres Feld führt zurück nach `models/`.
6. Die Seite zeigt den aktuellen Ordner, ein Feld für den neuen und fragt vor dem Verschieben nach (Hinweis: überschreibt gleichnamige Dateien).

## Nicht-Ziele

Ordner-Dialog von Windows, mehrere Modell-Ordner, `K3C_LLAMA_DIR` ändern.

## Regeln und Einschränkungen

Keine neue Abhängigkeit. Schreiben außerhalb des Repos nur in den von 🧑 gewählten Ordner.

- **Bereich:** `rust/tools/crates/k3c-kit/src/llm/**`, `rust/tools/crates/k3c-studio/src/localmodels/**`, `rust/tools/crates/k3c-studio/src/app/{models,rpc}.rs`, `rust/tools/crates/k3c-studio/tests/data/ui-methoden.txt`, `rust/tools/crates/k3c-workbench/src/playtest/transcribe.rs`, `tools/k3c-studio/frontend/src/settings/**`, `tools/k3c-studio/frontend/src/api/{typesModels,mockModels,http}.ts`
- **Abhängig von:** B-1308
- **Braucht 🧑:** Abnahme mit echtem Ordner
- **Größe:** M
- **Sperre:** –

## Beispiele

Ordner `D:/k3c-models` eintragen → Rückfrage → „Verschieben“ → Modelle erscheinen unverändert unter Installiert, Pfad zeigt `D:/k3c-models`, `models/` im Repo enthält nur noch `ordner.json` und `studio.json`.

## Ausnahme- und Fehlerfälle

Datei gesperrt (Modell läuft) → Fehler mit Dateiname, Ordner bleibt der alte, bereits Verschobenes liegt im neuen; erneutes Verschieben macht weiter (überschreibt). Download läuft → Ablehnung.

## Akzeptanzkriterien

- **AC-01** `llm::list`, `llm::runtime_dir` und die Spracherkennung der Workbench folgen `models/ordner.json` (Tests in k3c-kit und Workbench).
- **AC-02** Ein Test belegt Verschieben samt Überschreiben, verbleibende Einstellungsdateien, neuen Ordner im Status und den Weg zurück nach `models/`.
- **AC-03** Ein Test belegt die Ablehnungen (relativ, Ziel im alten Ordner, laufender Download).
- **AC-04** Vitest: Feld, Rückfrage, Aufruf mit dem Pfad.
- **AC-05** 🧑 verschiebt die Modelle in einen echten Ordner, Testlauf antwortet (manuelle Abnahme).

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
