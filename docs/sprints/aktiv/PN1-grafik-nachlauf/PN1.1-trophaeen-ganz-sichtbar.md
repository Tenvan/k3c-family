# PN1.1 · Trophäen sind ganz zu sehen

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** PAP
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** pn1/1-trophaeen-ganz-sichtbar
- **Abhängig von:** –
- **Tickets:** B-1317
- **Kriterien:** AC-01

## Ziel

Die vier Trophäen sind auf Seekarte und in der Spielstand-Vorschau ganz zu sehen.

## Kontext

Specs `public/grafik/objekte/trophaee-{standard,nil,britannien,sengoku}.paper.json` zeichnen unter y=0 hinaus (Rahmen [-16,-32,32,32]); sichtbar bleiben nil 14/32, sengoku 20/32, britannien 22/32, standard 26/32 (B-1317). Assets nur über MCP `assets_*` (`k3c-studio`), Vertrag `docs/standards/paper-mcp.md`.

## Erlaubte Dateien

- `public/grafik/objekte/trophaee-*.paper.json`
- `public/grafik/objekte/golden.json`
- `public/grafik/objekte/index.paper.json`

## Nicht-Ziele

Neue Trophäen, Änderungen an Seekarte oder Vorschau-Code.

## Schritte

1. `assets_preview` je Trophäe, Schnittkante ansehen.
2. Teile mit `assets_set` in den Rahmen heben oder skalieren, größer lesbar halten.
3. `task gen:paper` und Grafik-Golden (gewollte Änderung im Commit begründen).

## Fertig, wenn

- [ ] AC-01: `assets_preview` je Trophäe zeigt keine Schnittkante.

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

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
