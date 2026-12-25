# B-1345 · F12 speichert das Bild so, wie es im Fenster steht

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW14
- **Projekt:** NAC
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`game/devshot.rs` zeichnet das Bild für F12 ein zweites Mal in Software. Dort fehlen die Texturen des Fensters und die gemalte Welt, und das Bild ist immer 16:9.

## Ziel

F12 speichert genau das, was im Fenster zu sehen ist.

## Beteiligte und Zielgruppen

Ralf, wenn er eine Stelle aus dem Spiel zeigen will.

## Anforderungen

- Auf Wunsch wird die Fensterfläche vor dem Anzeigen kopiert und ausgelesen.
- Ohne Tastendruck ändern sich Bild und Rechenzeit nicht.

## Nicht-Ziele

Der Aufnahme-Modus `--shots`.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `rust/crates/k3c-platform/src/{lib,batch,frame_canvas}.rs`, `rust/crates/k3c-platform/src/backend/{gpu,gpu_shot,mod}.rs`, `rust/crates/k3c-game/src/game/devshot.rs`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

F12 bei 1920x1200 im gemalten Wald: Die Datei zeigt denselben Wald in 1920x1200.

## Ausnahme- und Fehlerfälle

Die Grafikkarte kann die Fläche nicht kopieren: Es gilt der alte Weg.

## Akzeptanzkriterien

- **AC-01** Test auf der Grafikkarte: Das gespeicherte Bild hat Größe und Farben der Fensterfläche.
- **AC-02** Test: Ohne Wunsch wird nichts kopiert.

## Offene Fragen

keine

## Notizen

2026-12-24, NAC aufgeräumt: Geprüft, gilt weiter; übernimmt den F12-Teil von B-1115.

2026-12-25: Aus NW5 nach NW14 vorgezogen. NW14 entfernt die Software-Zeichenwege, auf denen das heutige F12-Bild beruht, und baut dieselben Dateien der Plattform um. Für das Auslesen braucht die Fensterfläche `COPY_SRC` (`backend/surface.rs`), das bisher nur der alte Spiegel anfordert.
