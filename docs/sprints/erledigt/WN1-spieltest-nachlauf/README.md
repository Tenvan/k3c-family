# WN1 · CLI, DEV · Spieltest-Nachlauf aus WZ64–WZ66

- **Status:** erledigt
- **Projekt:** WZN
- **Domäne:** CLI, DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** 97c8e0e97
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-05

## Ausgangslage

WZ64–WZ66 sind geschlossen. Bestandsaufnahme 2026-12-05: Der Großteil der Tickets ist im Code umgesetzt und wartet nur auf Ralfs Abnahme; offen sind B-1221/AC-03, B-1223/AC-02 und AC-03 und B-1242.

## Ziel

Die Lücken der Spieltest-Aufnahme sind geschlossen, erledigte Tickets sind geschlossen, die Abnahmen von Ralf sind benannt. Am Ende sichtbar: Marker-Rückmeldung im Menü und Messung mit laufendem Spieltest.

## Beteiligte und Zielgruppen

Ralf (🧑) für Abnahmen am Gerät; Claude setzt um.

## Anforderungen

`B-1221 › Anforderungen`, `B-1223 › Anforderungen`, `B-1242 › Anforderungen`.

## Nicht-Ziele

Sim-, Balance- und Gen-Läufe (B-742, Sperre 2026-11-11). Neue Spieltest-Funktionen.

## Regeln und Einschränkungen

- **Bereich:** `rust/crates/k3c-game/src/playtest/**`, `rust/crates/k3c-game/src/game/**`, `rust/crates/k3c-game/src/hud/**`, `rust/tools/crates/k3c-workbench/src/playtest/**`, `requirements.md`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

`--playtest` zusammen mit `--measure-frames` läuft und misst.

## Ausnahme- und Fehlerfälle

Whisper-Modell fehlt → Test wird übersprungen und meldet das.

## Akzeptanzkriterien

- **AC-01** `--playtest` lässt sich mit der Frame-Messung kombinieren; Vergleich mit und ohne steht im Ergebnis (`B-1221/AC-03`).
- **AC-02** Marker im Menü zeigen Rückmeldung und tragen den Ort (`B-1242/AC-01`, `AC-02`).
- **AC-03** Whisper-Test mit deutschem Test-WAV (ohne Modell übersprungen) und gemessene Dauer für 10 min Sprache (`B-1223/AC-02`, `AC-03`).
- **AC-04** Jedes übernommene Ticket ist erledigt, verworfen (mit Grund) oder wartet nur noch auf eine Abnahme von Ralf.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| WN1.1 | `WN1.1-messung-und-menue-marker.md` | Umsetzung | autonom | fertig |
| WN1.2 | `WN1.2-whisper-test.md` | Umsetzung | autonom | fertig |
| WN1.3 | `WN1.3-review.md` | Review | autonom | fertig |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

2026-12-05: AC-01–AC-04 belegt (Ergebnisse WN1.1, WN1.2); `task check` und `check:dev` grün; Review durch getrennten Agenten, ein Befund (Vollbild beim Messen) behoben.
Offen nur Abnahmen 🧑: B-1220, B-1222, B-1224, B-1225, B-1233–B-1242; der Sprint bleibt deshalb aktiv. Neu und erledigt: B-1315. Gen/Sim: B-1316 (Projekt). Version: keine.
