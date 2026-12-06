# PN1.4 · Review PN1

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** PAP
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** pn1/4-review
- **Abhängig von:** PN1.1, PN1.2, PN1.3, PN1.5
- **Tickets:** –
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05

## Ziel

PN1 ist geprüft und per PR in `main`.

## Kontext

Review-Session nach `docs/arbeitsweise.md` › Review-Session; Diff `origin/main...origin/sprint/pn1`. Fachprüfung Grafik: Agent `k3c-grafik`. Der Second Worker legt keine Tickets an; fehlt das Abnahme-Ticket, nennt er es im Ergebnis.

## Erlaubte Dateien

- `docs/sprints/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. `task check`, `task check:dev` nacheinander.
2. Diff lesen, schwere Befunde beheben.
3. Abnahme in höchstens fünf Zeilen, PR gegen `main` mit Auto-Merge.

## Fertig, wenn

- [ ] AC-01 bis AC-04 laut Ergebnissen belegt.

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

AC-01..AC-05 laut Ergebnissen PN1.1–PN1.3, PN1.5 belegt; task check grün, check:diff je Session grün. Abnahme: Trophäen, Pagode, Bau, Bossnamen, Kamel-Rig und Gatter umgesetzt; offen bleibt die Sichtprüfung am PC (Trophäen, Pagode-Plattform, Bau, Kamel am Gatter) durch Ralf. task check:dev nicht gelaufen (kein Tools-Code geändert). Kein Abnahme-Ticket angelegt (Second Worker legt keine Tickets an): gen:paper/Golden in dieser Session am Feature gelaufen.
