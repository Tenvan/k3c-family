# WN1.2 · Whisper-Test mit deutschem WAV und Dauer-Messung

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wn1/2-whisper-test
- **Abhängig von:** –
- **Tickets:** B-1223
- **Kriterien:** AC-03, AC-04

## Ziel

Die Transkription ist mit einem deutschen Test-WAV belegt und ihre Dauer für 10 min gemessen.

## Kontext

`rust/tools/crates/k3c-workbench/src/playtest/transcribe*.rs`; Modellablage inzwischen in der gemeinsamen KI-Ablage (LM8). `requirements.md` Zeile um 17 nennt noch das Turbo-Modell; Standard ist seit B-1236 large-v3. Ticket B-1223.

## Erlaubte Dateien

- `rust/tools/crates/k3c-workbench/src/playtest/**`
- `rust/tools/crates/k3c-workbench/testdata/**`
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

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
