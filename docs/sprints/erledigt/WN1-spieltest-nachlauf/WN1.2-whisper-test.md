# WN1.2 · Whisper-Test mit deutschem WAV und Dauer-Messung

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wn1/2-whisper-test
- **Abhängig von:** –
- **Tickets:** B-1223, B-1315
- **Kriterien:** AC-03, AC-04

## Ziel

Die Transkription ist mit einem deutschen Test-WAV belegt und ihre Dauer für 10 min gemessen.

## Kontext

`rust/tools/crates/k3c-workbench/src/playtest/transcribe*.rs`; Modellablage inzwischen in der gemeinsamen KI-Ablage (LM8). `requirements.md` Zeile um 17 nennt noch das Turbo-Modell; Standard ist seit B-1236 large-v3. Ticket B-1223.

## Erlaubte Dateien

- `rust/tools/crates/k3c-workbench/src/playtest/**`
- `rust/tools/crates/k3c-workbench/testdata/**`
- `rust/tools/crates/k3c-workbench/tests/data/go-tools.json`
- `requirements.md`

## Nicht-Ziele

Kein Modell-Download, kein Knopf „Modell laden“ (überholt durch die gemeinsame KI-Ablage, LM8).

## Schritte

1. Test: kurzes deutsches WAV (per Windows-Sprachausgabe erzeugt, im Repo abgelegt) → Transkript enthält den Satz; ohne Modell oder ffmpeg übersprungen mit Meldung.
2. Dauer für 10 min Sprache messen (Wiederholung des WAV), nur wenn das Modell vorhanden ist.
3. `requirements.md` auf den heutigen Standard bringen.

## Fertig, wenn

- [ ] AC-03: Test grün bzw. übersprungen mit Grund; Dauer im Ergebnis oder `blockiert` (Modell fehlt).

## Prüfen

```bash
task check:diff
```

## Ergebnis

- **AC-03** umgesetzt und geprüft: `whisper_deutsches_wav_enthaelt_den_satz` grün (ohne Modell übersprungen); 600 s Sprache in 92,6 s (large-v3, Ryzen 7 5800X + RX 6700 XT, GPU-Nutzung ungeprüft). Beobachtet: bei wiederholtem Audio verdoppelt Whisper Sätze (am echten Spieltest ungeprüft).
- **AC-04** erledigt: B-1218, B-1219, B-1221, B-1223, B-1315; B-1229 verworfen (Gen im Projekt-Abnahme-Ticket). Offen nur Abnahmen 🧑: B-1220, B-1222, B-1224, B-1225, B-1233–B-1242.
- B-1315: `tools_wie_go` war auf `main` rot (`older_than`, `lane`), Schnappschuss nachgezogen. Knopf „Modell laden“ nicht gebaut (überholt durch die gemeinsame KI-Ablage).
