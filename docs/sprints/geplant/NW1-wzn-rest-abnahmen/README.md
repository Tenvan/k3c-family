# NW1 · DEV · Abnahmen und Rest aus WZN

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** DEV
- **Reife:** Entwurf
- **Tickets:** –
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude

## Ausgangslage

WZN wurde am 2026-12-05 auf Beschluss 🧑 („Rest verschieben“) geschlossen. Seine offenen Abnahmen und Tickets aus WN1 bis WN5 liegen hier. Die automatischen Läufe sind nachgeholt (B-1316).

## Ziel

Die übernommenen Punkte sind abgenommen, erledigt oder mit Grund verworfen. Keine Abnahme gilt durch die Verschiebung als erteilt.

## Beteiligte und Zielgruppen

🧑 nimmt am PC und am TV ab; Claude bereitet die Abnahmen vor und schließt Tickets nach der Rückmeldung von 🧑.

## Anforderungen

Alle Tickets des Sprints (`plan_list sprint NW1`) › Akzeptanzkriterien, darunter die verschobenen Abnahmen B-1202 (ECO1), B-1203 (FG1), B-1231 (WL1), B-1288 (SND), B-1290 (WIR) sowie die Sichtprüfungen B-1289 und B-1320.

Geplante Sessions:
- NW1.1 Abnahme-Liste: je Ticket eine Zeile „was 🧑 am PC oder TV prüft, in welchem Spielstand, welches Ergebnis erwartet“, abgelegt im Sprint (keine neue Datei außerhalb der Planung).
- NW1.2 Nach der Rückmeldung von 🧑: Tickets schließen oder mit Befund als neues Ticket in den passenden Sprint legen (nie ohne die Entscheidung von 🧑).
- NW1.3 Die Läufe der Abnahme-Tickets (Sim, Balance, Gen, Race) erst nach Widerruf der Sperre vom 2026-11-11; bis dahin bleiben sie offen (Gen als `check_run task:test` ist erlaubt).
- NW1.4 Review.

## Nicht-Ziele

Abnahmen ohne 🧑, Sim und Balance vor dem Widerruf der Sperre, neue Funktionen.

## Regeln und Einschränkungen

Abnahmen und Freigaben gelten nur durch 🧑; die Verschiebung ersetzt keine Abnahme. Sim und Balance bleiben bis zum Widerruf gesperrt.

- **Bereich:** `docs/backlog/**`, `docs/sprints/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme (alle Tickets), Entscheidung (Sperre Sim und Balance)
- **Sperre:** –

## Beispiele

🧑 startet das Spiel aus `dist/k3c-game`, spielt Sengoku bis in die Dämmerung und meldet: „Namen lesbar, Banner stört nicht“ → B-1320 wird geschlossen.

## Ausnahme- und Fehlerfälle

Eine Abnahme fällt negativ aus → neues Ticket mit dem Befund im passenden Sprint, das alte Ticket bleibt bis zur Behebung offen.

## Akzeptanzkriterien

- **AC-01** Jedes übernommene Ticket ist von 🧑 abgenommen und erledigt oder mit Grund verworfen.
- **AC-02** Die Abnahme-Liste (NW1.1) nennt je Ticket Prüfweg und Erwartung.

## Offene Fragen

Wann wird die Sperre für Sim und Balance widerrufen? Entscheidet 🧑; bis dahin bleiben B-1231, B-1288 und B-1290 offen.

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
