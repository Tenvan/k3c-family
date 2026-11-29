# LM2.2 · Probe mit echten Modellen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm2/2-probe-modelle
- **Abhängig von:** LM2.1
- **Tickets:** B-1298
- **Kriterien:** AC-02

## Ziel

Messwerte, was die vorhandenen lokalen Modelle beim Ändern von Specs leisten.

## Kontext

B-1298/AC-08. Laufzeit `models/vision/llama/`, Modelle `models/vision/`.

## Erlaubte Dateien

- `docs/decisions/005/probe-lokale-modelle.md`

## Nicht-Ziele

Anbindung im Studio (LM2.3); Modelle herunterladen.

## Schritte

1. Je Modell mindestens 8 Prompts (3 mit Vorbild) mit JSON-Schema laufen lassen.
2. Ergebnis (gültig, richtig, Dauer) notieren.

## Fertig, wenn

- [ ] AC-02: Tabelle mit Ergebnissen in der Probe-Datei.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:dev` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

- AC-02 geprüft: `docs/decisions/005/probe-lokale-modelle.md`, je Modell 8 Aufträge (3 mit Vorbild). Qwen3.5-4B: 6 richtig, 2 mit Zusatzänderungen, 5–9 s; Qwen2.5-VL schwach; gemma-4 stürzt ab.
- Das Probeskript war Wegwerfcode in `.work/` und ist gelöscht.
