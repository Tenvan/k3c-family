# GM2.2 · König, Volk, Bauten und Dinge gemalt im Spiel

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm2/2-figuren-und-bauten
- **Abhängig von:** GM2.1
- **Tickets:** B-1336
- **Kriterien:** AC-10, AC-11, AC-12

## Ziel

Gemalte Blätter ersetzen in der Oberwelt Figuren, Bauten und Dinge, mit Licht der Szene.

## Kontext

Baut auf GM2.1 auf; Blätter liefern die Maler unter `tools/paint/assets/{king,folk,stronghold,houses,things}`.

## Erlaubte Dateien

- `tools/paint/assets/**`
- `rust/crates/k3c-game/src/actors/**`, `rust/crates/k3c-game/src/props/**`, `rust/crates/k3c-game/src/art/**`, `rust/crates/k3c-game/src/world/**`
- `tools/preview/codes.json`

## Nicht-Ziele

Gegner und Zauber.

## Schritte

1. Figuren: Blatt statt Rig, Gangart nach Strecke, Krone, Last, Schatten.
2. Bauten und Dinge: Blatt statt Papierbild, Fensterlicht, Feuer, bündige Mauer.
3. Neue Motive statt Rechtecken (Bauschild, Händlerstand, Münzplatz).
4. Film und Bilder in die Vorschau.

## Fertig, wenn

- [x] AC-10, AC-11: Tests in `actors` und `props` grün.
- [x] AC-12: Film und Bild in der Vorschau.

## Prüfen

`task check:diff` einmal vor dem Commit.

## Ergebnis

- AC-10 geprüft: `actors/painted_tests.rs` (Gangart nach Tempo, Bild nach Strecke, Schläge nach Zeit mit Einstieg vor dem Treffer).
- AC-11 geprüft: Tests in `props/` (Fenster, Mauerkacheln, Papierbild ohne Blatt).
- AC-12 geprüft: Vorschau S127 (König im Abendwald) und S128 (Lager am Abend).
- Gemalt sind König zu Pferd (21 Bewegungen), Volk, Burg in fünf Stufen, 17 Häuser und Gegenstände des Waldes.
- Offen für einen späteren Sprint: Königsgesten sind gemalt, aber noch nicht mit den Skills verdrahtet; Normalen von Blau und Weinrot könnten geteilt werden (etwa 50 MB).
