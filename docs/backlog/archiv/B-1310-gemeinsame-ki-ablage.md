# B-1310 · K3C findet Modelle und llama.cpp in der gemeinsamen KI-Ablage

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** LM8
- **Projekt:** LOK
- **Erstellt:** 2026-11-30
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Klasse A, Claude, 2026-11-30
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf vereinheitlicht die Ablage lokaler KI-Modelle für mehrere eigene Apps (K3C, Aufnahme-App, künftige Apps). Die Konvention steht in `C:\WORKSPACE\corporated-ai-rules\docs\standards\local-ai.md` (vor der Umsetzung lesen).

K3C sucht heute anders:

- `rust/tools/crates/k3c-kit/src/llm/mod.rs`: `text/*.gguf` und `vision/*.gguf` flach und nicht rekursiv, Whisper `ggml-*.bin` direkt in der Modell-Wurzel, Laufzeit in `vision/llama` oder `K3C_LLAMA_DIR`, Modell-Ordner per `models/ordner.json` (B-1309).
- `rust/tools/crates/k3c-studio/src/localmodels/**`: Laufzeit-Download entpackt nach `models/vision/llama/` (`runtime.rs`), Modell-Downloads aus `local-models.json` flach nach `text/` bzw. `vision/` (`downloads.rs`), Ordnerwechsel in `folder.rs`.
- `rust/tools/crates/k3c-workbench/src/playtest/vision.rs`: eigene Suche nach `llama-mtmd-cli.exe` in `models/vision/llama` oder `K3C_LLAMA_DIR`. Die Spracherkennung (`playtest/capability.rs`) erwartet `models/whisper/ggml-large-v3.bin`, `k3c-kit` dagegen `ggml-*.bin` in der Modell-Wurzel.

**Stand Rechner (2026-11-30):** `C:\WORKSPACE\AI` ist bereits nach der Konvention umgeräumt (`models\…`, `runtimes\llama.cpp\b12776-{vulkan,cpu}-x64\`), `LOCAL_AI_HOME=C:\WORKSPACE\AI` ist als Benutzer-Umgebungsvariable gesetzt, `models/ordner.json` zeigt auf `C:\WORKSPACE\AI\models`. K3C findet deshalb derzeit **weder Laufzeit noch Modelle**.

## Ziel

Studio, Workbench und `k3c-kit` finden lokale Modelle und llama.cpp-Laufzeiten nach der gemeinsamen Konvention `local-ai.md`. Ein Modell oder eine Laufzeit liegt auf dem Rechner genau einmal und wird von allen Apps genutzt; K3C lädt nichts doppelt herunter.

## Beteiligte und Zielgruppen

🧑 Ralf im Studio (Lokale Modelle, Katalog) und in der Workbench (Spieltest-Auswertung mit Bild- und Spracherkennung). Andere Apps teilen die Ablage und dürfen durch K3C nicht gestört werden.

## Anforderungen

- **Ablage Modelle:** `<models>\{text,vision}\<HF-Repo>\*.gguf`; der mmproj liegt im selben Repo-Ordner wie das Hauptmodell, die Zuordnung Projektor ↔ Modell gilt **je Ordner** (`mmproj-model-f16.gguf` heißt bei Gemma 3 4B und 12B gleich). Whisper unter `<models>\whisper\ggml-*.bin` (flach).
- **Ablage Laufzeiten:** `<runtimes>\llama.cpp\<tag>-<variante>\` (z. B. `b12776-vulkan-x64`). `models` und `runtimes` sind getrennte Geschwister-Ordner.
- **Auflösung je Wurzel**, in dieser Reihenfolge:
  1. eigene Einstellung: `models/ordner.json` für Modelle; für Laufzeiten ein neues Feld (z. B. in `models/ordner.json` oder `studio.json`) oder `K3C_LLAMA_DIR`,
  2. Benutzer-Umgebungsvariable `LOCAL_AI_HOME` → `%LOCAL_AI_HOME%\models` bzw. `%LOCAL_AI_HOME%\runtimes`,
  3. bisheriger Standard `models/` im Repo (Laufzeiten dann unter einem Geschwister-Ordner, Pfad legt die Umsetzung fest).
- **Laufzeit-Wahl:** Aus `runtimes\llama.cpp\` die gepinnte Version (`LLAMA_TAG` in `runtime.rs`) mit bevorzugter Variante (Vulkan vor CPU); fehlt sie, eine vorhandene passende Version melden statt still zu nehmen.
- **Eine Auflösung für alle:** `k3c-kit` liefert Modell- und Laufzeit-Wurzel; Studio (`localmodels`) und Workbench (`playtest/vision.rs`, `playtest/capability.rs`) nutzen sie, keine eigene Suche mehr.
- **Downloads des Studios** (Laufzeit per Klick, Modelle per Katalog `local-models.json`) schreiben in diese Ablage: Laufzeit versioniert nach `runtimes\llama.cpp\<tag>-<variante>\`, nicht mehr nach `vision/llama`; Modelle in `<Art>\<HF-Repo>\` (Repo-Name aus der Hugging-Face-URL oder einem Katalogfeld).
- **Anzeige:** Die Einstellungen im Studio zeigen beide wirksamen Pfade und ihre Herkunft (Einstellung, `LOCAL_AI_HOME`, Standard).
- **Übergang:** Die alte flache Ablage (`vision/llama`, flache `*.gguf` direkt unter `text/` und `vision/`, `ggml-*.bin` in der Modell-Wurzel) wird erkannt und im Studio gemeldet; K3C löscht nichts Fremdes und verschiebt nichts ungefragt.
- **Sicherheit:** Downloads weiter nur mit fester Version und SHA256 (wie LM7).

## Nicht-Ziele

- Automatisches Umziehen der alten Ablage (nur Erkennen und Melden; ein geprüfter Umzug wäre ein eigenes Ticket).
- Weitere Laufzeiten außer llama.cpp, weitere Modellarten außer `whisper`, `text`, `vision`.
- Änderungen an der Konvention `local-ai.md` selbst (liegt außerhalb des Repos bei 🧑).
- Neue Modelle im Katalog.

## Regeln und Einschränkungen

Konvention `C:\WORKSPACE\corporated-ai-rules\docs\standards\local-ai.md` ist verbindlich. Entscheidung 014 (Werkzeuge in Rust mit Tauri 2), `k3c-kit` hängt von keiner App ab. Dateien ≤ 400 Zeilen, Funktionen ≤ 60 Zeilen. Logging mit Emojis. Tests legen Ordner nur in Temp-Verzeichnissen der Test-Crates an; `LOCAL_AI_HOME` wird in Tests nicht global gesetzt, sondern als Parameter in die Auflösung gereicht (sonst kippen parallele Tests). Eine App schreibt nur Ordner, die sie selbst geladen hat.

- **Bereich:** `rust/tools/crates/k3c-kit/src/llm/**`, `rust/tools/crates/k3c-studio/src/localmodels/**`, `rust/tools/crates/k3c-studio/local-models.json`, `rust/tools/crates/k3c-workbench/src/playtest/vision.rs`, `rust/tools/crates/k3c-workbench/src/playtest/capability.rs`, `tools/k3c-studio/src/**`
- **Abhängig von:** LM7
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

- `LOCAL_AI_HOME=C:\WORKSPACE\AI`, keine eigene Einstellung → Modelle aus `C:\WORKSPACE\AI\models`, Laufzeit aus `C:\WORKSPACE\AI\runtimes\llama.cpp\b12776-vulkan-x64\`.
- `models/ordner.json` zeigt auf `D:\KI\models`, `LOCAL_AI_HOME` gesetzt → Modelle aus `D:\KI\models`, Laufzeit weiter aus `%LOCAL_AI_HOME%\runtimes` (Wurzeln werden einzeln aufgelöst).
- Weder Einstellung noch Variable → Modelle unter `models/` im Repo wie bisher.
- `vision\gemma-3-4b-it-GGUF\` und `vision\gemma-3-12b-it-GGUF\` enthalten je `mmproj-model-f16.gguf` → jedes Hauptmodell bekommt den Projektor aus seinem eigenen Ordner.
- Klick auf „Laufzeit laden“ → Entpacken nach `runtimes\llama.cpp\<LLAMA_TAG>-vulkan-x64\`, vorhandene andere Versionen bleiben unberührt.

## Ausnahme- und Fehlerfälle

- `LOCAL_AI_HOME` zeigt auf einen fehlenden Ordner → Meldung mit Pfad, Rückfall auf Stufe 3, kein Anlegen fremder Ordner ohne Download-Auftrag.
- Repo-Ordner mit zwei Hauptmodellen und einem mmproj → beide bekommen den Projektor; Ordner mit mmproj ohne Hauptmodell → nicht als Modell gelistet.
- Gepinnte Laufzeit fehlt, andere Version vorhanden → Meldung „Version X gefunden, erwartet Y“, Download-Angebot.
- Alte Ablage und neue Ablage gleichzeitig vorhanden → neue gilt, alte wird gemeldet, nichts gelöscht.
- Ziel des Laufzeit-Downloads existiert schon (halb entpackt) → wie LM7 über Zwischenordner und Umbenennen, nie fremde Ordner überschreiben.

## Akzeptanzkriterien

- **AC-01** Unit-Test in `k3c-kit`: Modell- und Laufzeit-Wurzel werden je Wurzel getrennt über alle drei Stufen aufgelöst (eigene Einstellung vor `LOCAL_AI_HOME` vor Standard `models/`), auch gemischt (Modelle per Einstellung, Laufzeit per Variable).
- **AC-02** Unit-Test: Ein Vision-Modell unter `vision\<HF-Repo>\` wird samt mmproj aus genau diesem Repo-Ordner gefunden; zwei Repo-Ordner mit gleichnamigem `mmproj-model-f16.gguf` werden nicht vertauscht. Text-Modelle unter `text\<HF-Repo>\` und Whisper unter `whisper\ggml-*.bin` werden gelistet.
- **AC-03** Test: Die Laufzeit wird aus `runtimes\llama.cpp\<tag>-<variante>\` gestartet (Studio `localmodels` und Workbench `playtest/vision.rs` nutzen dieselbe Auflösung aus `k3c-kit`); Vulkan-Variante vor CPU.
- **AC-04** Test: Studio-Download der Laufzeit landet in `runtimes\llama.cpp\<LLAMA_TAG>-<variante>\`, Modell-Downloads aus dem Katalog in `<models>\<Art>\<HF-Repo>\`; `vision/llama` wird nicht mehr angelegt.
- **AC-05** Test: Die alte flache Ablage (`vision/llama`, flache `*.gguf`, `ggml-*.bin` in der Wurzel) wird erkannt und im Studio als Hinweis gemeldet; keine Datei wird gelöscht oder verschoben.
- **AC-06** 🧑 Abnahme am Rechner: Mit `LOCAL_AI_HOME=C:\WORKSPACE\AI` zeigt das Studio unter Lokale Modelle die Gemma-Modelle und die Laufzeit `b12776-vulkan-x64` mit Herkunft „LOCAL_AI_HOME“, und eine Überarbeitung im Katalog läuft durch.

## Offene Fragen

keine (entschieden mit Default bei der Klasse-A-Freigabe, 2026-11-30):

- Eigene Laufzeit-Einstellung: Feld `runtimes` in `models/ordner.json` (absoluter Pfad auf den Laufzeit-Ordner, darunter `llama.cpp\<tag>-<variante>\`); `K3C_LLAMA_DIR` bleibt als Überschreibung für Entwickler und zeigt direkt auf den Ordner mit den Programmen. Eine Oberfläche dafür gehört nicht zu diesem Ticket.
- Standard ohne Einstellung und Variable: `runtimes/` neben `models/` im Repo (ignoriert).

## Notizen

Herkunft: Seitensession zur gemeinsamen KI-Ablage, 2026-11-30. Konvention: `C:\WORKSPACE\corporated-ai-rules\docs\standards\local-ai.md`. Vorgänger: B-1308 (LM7, Download per Klick), B-1309 (Modell-Ordner wählbar).

Umsetzungsentscheidungen (Freigabe 2026-11-30):

- `LOCAL_AI_HOME` liest nur der Start der Apps (`llm::Env::from_process`); alle Funktionen bekommen die Umgebung als Wert, damit Tests nie die echte Variable sehen.
- Flache `*.gguf` unter `text/` und `vision/` bleiben gelistet (Zuordnung wie bisher über den Namen), werden aber als alte Ablage gemeldet; `vision/llama` wird nur gemeldet, nicht mehr genutzt.
- Der Katalog `local-models.json` führt die mmproj-Dateien unter ihrem Originalnamen (`mmproj-model-f16.gguf`), Ziel ist `<Art>\<HF-Repo>\`, der Repo-Name kommt aus der Hugging-Face-URL.
- Der Ordnerwechsel (B-1309) verschiebt nie aus der gemeinsamen Ablage `%LOCAL_AI_HOME%\models` heraus, er stellt dann nur den Zeiger um; das Feld `runtimes` in `models/ordner.json` bleibt beim Wechsel erhalten.
- Jede Laufzeit-Variante entpackt in ihren eigenen Ordner; gefunden wird zuerst Vulkan, dann CPU der gepinnten Version.
