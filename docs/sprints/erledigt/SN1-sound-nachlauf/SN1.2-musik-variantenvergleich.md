# SN1.2 · Musik: Variantenvergleich mit Empfehlung

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sn1/2-musik-variantenvergleich
- **Abhängig von:** –
- **Tickets:** B-936
- **Kriterien:** AC-03

## Ziel

Der Variantenvergleich der vier Musik-Wege mit Empfehlung steht im Ticket B-936; die Entscheidung bleibt bei 🧑.

## Kontext

B-936/AC-01. Bestand: zwölf Musik-Slots, elf davon Chiptune- oder 8-Bit-Kandidaten (Ausnahmen in `klang_tests.rs`). Das Verfahren der selbst erzeugten Niederlage-Musik (Python, ffmpeg) ist vorhanden.

## Erlaubte Dateien

- `docs/backlog/B-936-musik-ruhiger.md` (nur über `plan_sections`)

## Nicht-Ziele

Neue Stücke erzeugen oder laden, `data/sounds.json` ändern (erst nach der Entscheidung 🧑).

## Schritte

1. Bestand und Werkzeuge ermitteln.
2. Vergleich als Tabelle mit Empfehlung in die Notizen von B-936.

## Fertig, wenn

- [ ] AC-01 (B-936): Vergleich mit Empfehlung steht im Ticket, die Entscheidung ist als offene Frage an 🧑 benannt.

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

AC-01 (B-936) umgesetzt: Variantenvergleich der Wege 1 bis 4 mit Empfehlung (Pilot in Weg 3 für Menü, Nacht und Tiefe) steht in den Notizen von B-936. Entscheidung 🧑 offen (Weg und Zustimmung zu einer neuen Abhängigkeit bei Weg 4); AC-02 und AC-03 folgen danach.
