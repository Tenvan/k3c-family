# B-1335 · Oberwelt Wald erscheint als gemalte Welt mit berechnetem Licht

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** GM2
- **Projekt:** GML
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Das Spiel zeigt den Wald als Papierschnitt mit einer Lichtkarte. Ralf hat den gemalten Look gewählt; Lichtstrahlen sollen zum Stand von Sonne und Mond passen.

## Ziel

Die Oberwelt Wald sieht im Spiel aus wie die Vorbilder: gemalter Himmel, Berge, Wald, Ufer und Wasser, dazu live berechnetes Licht zu jeder Tageszeit.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Claude und seine Maler liefern die Blätter.

## Anforderungen

- Plattform: eine gemalte Szene je Zelle mit Himmel, Dunst, Strahlen, Punktlichtern, Spiegelung und Abschluss (Leuchten, Sättigung, Vignette); höchstens 1920 × 1080 gerechnet.
- Farbtafeln der Tageszeit in `data/painted.json`; Sonne und Mond ziehen über den Himmel.
- Bäume der Simulation bekommen Stamm und Krone nach ihrem Ort; gefällte Bäume fallen, der Wald öffnet sich weich.
- Ausschnitt der Vorbilder (`viewUnits` 13,83) mit einer und mit zwei Ansichten.
- Aufnahme ohne Fenster auf der Grafikkarte (`--shots … --gpu`); Leistungsanzeige zeigt den Grafikspeicher gegen 1024 MB.
- Ohne gemalte Blätter oder passende Grafikkarte bleibt der Papierschnitt.

## Nicht-Ziele

Andere Welten und die Tiefe; Spielregeln, Balancing, Spielstand-Format.

## Regeln und Einschränkungen

Nur Darstellung, kein Zufall aus der Simulation. Entscheidung 015. Datei höchstens 400, Funktion höchstens 60 Zeilen. Keine neue Abhängigkeit, kein `unsafe`.

- **Bereich:** `rust/crates/k3c-platform/**`, `rust/crates/k3c-data/src/{painted,look}.rs`, `data/{painted,look}.json`, `rust/crates/k3c-game/src/{world,art,game,still}/**`
- **Abhängig von:** B-1334
- **Braucht 🧑:** –
- **Größe:** L
- **Sperre:** –

## Beispiele

Steht die Sonne hinter dem Wald, fächern ihre Strahlen zwischen den Stämmen; im Freien fällt weiches Licht ins Tal.

## Ausnahme- und Fehlerfälle

Blatt fehlt oder ist kaputt: eine Meldung im Log, Papierschnitt statt dessen. Stufenwechsel: kein Blitz, das Abblenden gilt auch hier.

## Akzeptanzkriterien

- **AC-01** Test: Szene, Himmel, Ferne, Wald, Ufer, Wasser und Vordergrund entstehen in der Reihenfolge der Vorbilder; ohne Blätter bleibt der Papierschnitt.
- **AC-02** Test auf der Grafikkarte: Strahlen, Lampen und Wasser wirken, die Quelle wechselt nur im Dunkeln.
- **AC-03** Test: Gefällte Bäume kippen, die Walddichte ändert sich ohne Sprung.
- **AC-04** Messung an 45 Bildern: kein Helligkeitssprung zwischen aufeinanderfolgenden Bildern bei Stand und Ritt.
- **AC-05** Beobachtung: Spielbilder für Abend, Nacht, Morgen und Tag mit zwei Spielern stehen in der Vorschau.

## Offene Fragen

keine

## Notizen

Messung zu AC-04 am 2026-12-23 (45 Bilder in Folge, mittlerer Unterschied je Bildpunkt zum Bild davor, Werte 0 bis 255):

| Bereich | Stand, Median | Ritt, Median | Größter Wert |
|---|---|---|---|
| Himmel | 0,65 | 5,81 | knapp über dem Median |
| Wald | 0,68 | 8,70 | knapp über dem Median |

Kein einzelnes Bild fällt heraus. Offen und klein: Die Ansicht wird je Zelle neu gerechnet, Überdeckungen der Kronen zeichnen einzeln.
