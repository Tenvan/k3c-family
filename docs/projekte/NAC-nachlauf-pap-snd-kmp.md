# NAC · Nachlauf: offene Punkte aus PAP, SND und KMP

- **Status:** aktiv
- **Rang:** 1
- **Ziel-Tickets:** –

## Ziel

Befunde vom Anspielen der gemalten Welt beheben, die Werkzeuge auf Vorschau und Gespräch mit Claude verkleinern und den gültigen Rest aus PAP, SND, KMP, WIR und der Rust-Portierung abschließen. Erledigt, wenn NW3 bis NW16 erledigt sind.

## Sprints

In Abarbeitungs-Reihenfolge; der erste nicht erledigte Sprint ist der nächste. Jeder Sprint nennt das Projekt im Feld `Projekt`.

| Sprint | Thema | Status |
|---|---|---|
| PN1 | Grafik-Nachlauf aus PAP | erledigt |
| KN1 | Kampf-Nachlauf aus KMP | erledigt |
| DN1 | Flackernde Werkzeug-Tests | erledigt |
| SN1 | Sound-Nachlauf aus SND | erledigt |
| WK1 | Handwerker und Ausrüstung: Gürtel, Bürger, Kombinationen, Reparatur | erledigt |
| WK2 | Spielwünsche aus dem Spieltest: Bürger und Handwerker | erledigt |
| WK3 | Tiefe Ebenen: Verteidigung unten, Ausrüstung von oben, freie Erzadern | erledigt |
| WK4 | Welt-Feinheiten: Wald mit Lichtungen, teures Schiff, Ausbau am Hub | erledigt |
| AU1 | Ausdauer fürs Reittier: Sprint verbraucht, Pause lädt auf | erledigt |
| WK5 | Wirtschafts-Grafik: Siegel, Mauern, Grundfiguren und Texte | erledigt |
| WK6 | Anzeige und Werkzeuge: Siegel-Anzeige, Icons, Gamepad, Welten im Paket, Spielstart-Dienste | erledigt |
| WL2 | Welt-Art im Welten-Editor: Ableger oder komplett neu | erledigt |
| NW1 | Abnahmen und Rest aus WZN | erledigt |
| NW2 | Restbestand sichten: offene Tickets aus abgeschlossenen Sprints | erledigt |
| NW7 | Flächenschläge kündigen sich an, Lava in jeder Partie | erledigt |
| NW8 | Seekarte, Endboss-Gebiete, Abstieg über Treppen, letzte alte Grafik | erledigt |
| NW9 | Befunde vom Anspielen: Ausdauer, Startgold, Radar, Waldrand, Klang | erledigt |
| NW10 | KI der eigenen Leute: Analyse, Vorschläge, Verbesserungen | erledigt |
| NW3 | Info-Schilder, Häuser im Hub mit Abstand, letzte ruhige Musikstücke | erledigt |
| NW4 | Cheats nur im Spielbild: neuer Look, F4-Fenster entfernen | erledigt |
| NW11 | Vorschau zeigt Welten und Gebäude mit Codes, nur zum Ansehen | erledigt |
| NW12 | Studio entfernen: Fenster, MCP-Server und Verweise | erledigt |
| NW5 | Spiel-Schulden aus der Portierung: Zwischenbilder, Importregel, Fenster, Maus, Symbol, Geschichte, F12 | erledigt |
| NW6 | Werkzeug- und Daten-Schulden: Planung, Abbruch je Lauf, Welt-Schalter, stillgelegte Tests, Speicher der Workbench | erledigt |
| NW13 | Weitergabe: Präsentationsseite und Paket | geplant |
| NW14 | Alte Grafik komplett abbauen: schneller laden, kleineres Paket | erledigt |
| NW15 | Spielstand und kleine Regel-Fehler: Abgebautes, Krone, Blutmond, Niederlage | erledigt |
| NW16 | Hinweise an Horn, Turm, Mauer und Schiff | erledigt |
| NW17 | Der Hub wächst mit, Häuser stehen frei | erledigt |
| NW18 | Abnahmetest 26.12.: Volk, Werkzeuge, Banner und Bäume | erledigt |
| NW19 | Abnahmetest 26.12.: Bedienung, Hinweise und Intro | erledigt |
| NW20 | Projektstatus folgt der Arbeit | erledigt |
| NW21 | Eine frische Insel beginnt klein | erledigt |
| NW22 | Münzwurf, Intro als Spielszene, Werkzeug in der Hand | erledigt |
| NW23 | Vorschau baut sich auf jedem Rechner selbst aus dem Repo | erledigt |

## Nicht-Ziele

Neue Welten und Ebenen (TIE), Balancing und Simulationsläufe, Nachholen von Abnahmen der Papierschnitt-Zeit.

## Notizen

2026-12-25: Aufteilung 🧑: Entscheidungen zu Grafik und Klang nur am Hauptrechner (First Worker). Der Second Worker arbeitet NW10, NW6, NW15, NW16 und NW5 ab (`Lane: zweit`), Reihenfolge in `docs/uebergabe/README.md`. Neu sind NW15 (Spielstand) und NW16 (Hinweise).

2026-12-24: Aufgeräumt nach dem Umstieg auf den gemalten Look (Entscheidung 015). Alle alten Tickets am Code geprüft; Überholtes ist verworfen, jeweils mit Grund in den Notizen des Tickets. Entscheidungen 🧑 (Sitzung und Dialog): Auf die alten Abnahmen verzichtet Ralf, keine gilt als bestanden. Das Studio entfällt ganz, die Vorschau zeigt Welten und Gebäude nur zum Ansehen mit Codes. Anpassungen am Spiel nur im Gespräch mit Claude, Läufe über task. Cheats nur im Spielbild, das F4-Fenster und Reste der Dungeon-Master-Seite entfallen. `winresource` ist als Bau-Abhängigkeit freigegeben.

Reihenfolge: NW7 bis NW10 (Anspielen) · NW3 Hinweise · NW4 Cheats · NW11 Vorschau · NW12 Studio raus · NW5 und NW6 Schulden · NW13 Weitergabe. NW12 nie vor NW11.

2026-12-24, danach: Auch die Sammel-Sprints AB1 und BAL11 sind aufgeräumt. Entschieden 🧑 (Dialog): Gebaute alte Funktionen gelten als erledigt ohne Abnahme; die Krone liegt nach dem Laden am Boden (B-1008); das Rechenmodell fürs Balancing bleibt verkleinert und wartet auf die Aufhebung der Sperre (B-1174, BAL11).

2026-12-06: WK1 (29 Tickets) wurde nach Thema in WK1, WK3, WK4, WK5 und WK6 geteilt.
