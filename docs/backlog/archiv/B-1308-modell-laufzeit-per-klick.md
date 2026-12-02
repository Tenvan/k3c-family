# B-1308 · Das Studio lädt Laufzeit und Modelle per Klick wie orgaCapture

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

Die Einstellungsseite › Lokale Modelle (LM1) zeigt bei fehlender Laufzeit nur den Hinweis, llama.cpp von Hand nach `models/vision/llama/` zu entpacken, und die geprüfte Liste `rust/tools/crates/k3c-studio/local-models.json` ist leer. orgaCapture lädt beides per Klick: llama.cpp als fest versioniertes Release `b12776` von `github.com/ggml-org/llama.cpp` mit SHA-256, Modelle aus einem Katalog von Hugging Face.

## Ziel

Ralf richtet die lokalen Modelle im Studio ohne Handarbeit ein: Laufzeit und Modell per Klick laden, prüfen, installieren. Am Ende sichtbar: „Laufzeit llama.cpp · gefunden“ und ein geladenes Modell, der Testlauf antwortet.

## Beteiligte und Zielgruppen

🧑 im Studio (Einstellungen › Lokale Modelle).

## Anforderungen

1. Fehlt die Laufzeit, bietet die Karte „Laufzeit“ llama.cpp `b12776` in den Varianten Vulkan (empfohlen) und Nur CPU zum Laden an, mit Größe, Fortschritt, Anhalten, Fortsetzen und Abbrechen wie bei den Modellen.
2. Der Download ist fest: Adresse `https://github.com/ggml-org/llama.cpp/releases/download/b12776/<datei>`, Größe und SHA-256 im Code (Werte aus orgaCapture `crates/oc-models/src/runtime.rs`). Nach der Prüfung entpackt das Studio das ZIP nach `models/vision/llama/` und löscht es.
3. Entpackt wird mit `tar.exe` von Windows (keine neue Abhängigkeit), erst in einen Zwischenordner, dann umbenennen; liegt `llama-completion.exe` nicht oben oder in genau einem Unterordner, scheitert die Installation mit Meldung.
4. Ist `K3C_LLAMA_DIR` gesetzt, lehnt das Studio den Laufzeit-Download mit Hinweis ab.
5. Die Liste `local-models.json` enthält die Gemma-3-Modelle aus dem Katalog von orgaCapture: 4B mit mmproj (empfohlen), 12B mit mmproj, 1B Text; mmproj-Dateien bekommen eindeutige Namen (`mmproj-gemma-3-4b-it-f16.gguf`), damit die Paar-Erkennung greift.
6. Der Modell-Download erlaubt zusätzlich `github.com` und `githubusercontent.com` (Weiterleitung der Releases); https und Prüfsumme bleiben Pflicht.

## Nicht-Ziele

Spracherkennung (whisper), freie Hugging-Face-Eingabe, Token, Download ohne Klick, Update auf neuere llama.cpp-Versionen.

## Regeln und Einschränkungen

Keine neue Abhängigkeit. Downloads nur auf Klick. `models/` bleibt nicht eingecheckt.

- **Bereich:** `rust/tools/crates/k3c-studio/src/localmodels/**`, `rust/tools/crates/k3c-studio/local-models.json`, `rust/tools/crates/k3c-assetkit/src/model_download*.rs`, `tools/k3c-studio/frontend/src/settings/**`, `tools/k3c-studio/frontend/src/api/*Models*.ts`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme im Studio (echter Download)
- **Größe:** M
- **Sperre:** –

## Beispiele

Kein `models/vision/llama/` → die Karte zeigt llama.cpp Vulkan (37 MB) mit „Herunterladen“ → Klick → Fortschritt → „gefunden“, die Grafikkarte erscheint. Danach „Gemma 3 4B“ herunterladen → erscheint unter Installiert als Bildmodell mit mmproj.

## Ausnahme- und Fehlerfälle

Prüfsumme falsch → Datei verworfen, Fehler in der Zeile. ZIP ohne `llama-completion.exe` → Fehler, alter Ordner bleibt. Abbrechen → ZIP und Teildatei weg. `K3C_LLAMA_DIR` gesetzt → Ablehnung mit Hinweis.

## Akzeptanzkriterien

- **AC-01** Ohne Laufzeit liefert der Status die zwei llama.cpp-Varianten mit Größe und Zustand; ein Test belegt Laden, Entpacken nach `models/vision/llama/` und Löschen des ZIP (Attrappe für Download und `tar`).
- **AC-02** Ein Test belegt: ZIP ohne `llama-completion.exe` scheitert und lässt einen vorhandenen Laufzeit-Ordner unverändert; gesetztes `K3C_LLAMA_DIR` lehnt ab.
- **AC-03** `local-models.json` enthält die drei Gemma-Einträge mit Größe und SHA-256; ein Test prüft die Liste (eindeutige Ids, mmproj passt per `llm::projects` zum Modell).
- **AC-04** Der Modell-Download erlaubt `github.com` und `githubusercontent.com` über https, andere Hosts bleiben abgelehnt (Test).
- **AC-05** Die Karte „Laufzeit“ zeigt ohne Laufzeit die Varianten mit Laden, Fortschritt, Anhalten und Abbrechen (Vitest).
- **AC-06** 🧑 lädt im Studio llama.cpp und ein Modell, der Testlauf antwortet (manuelle Abnahme).

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
