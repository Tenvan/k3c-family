# TI9 · PAP · Wesen der Kristallhöhle

- **Status:** geplant
- **Projekt:** TIE
- **Domäne:** PAP
- **Reife:** Entwurf
- **Tickets:** B-1360, B-1361
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –

## Ausgangslage

Die Wesen der Kristallhöhle sind Papierschnitt.

## Ziel

Kristallspinne, Splitterling, Kristallwächter, Splitter-Titan und Kristallherz-Wächter laufen gemalt. Am Ende sichtbar: in der Vorschau stehen sie neben dem König.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

B-1360, B-1361 › Anforderungen.

## Nicht-Ziele

Werte, Verhalten, Landschaft.

## Regeln und Einschränkungen

Darf schon vor TI1 beginnen, weil nur ein neuer Ordner unter `tools/paint/assets` entsteht (`registry.ts` findet ihn selbst). Die Review-Session braucht TI1: Größen (`data/sizes.json`, nur eigene Zeilen, zuletzt nach `git merge origin/main`), `treffer` im Manifest und das Ebenenpaket kommen von dort, und vorher würde jedes neue Blatt beim Start geladen. Änderungen an `tools/paint/core` oder `assets/shared` sind nicht erlaubt (sie malen alles neu).

- **Bereich:** `tools/paint/assets/foes-crystal/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

Ein neues Blatt erscheint im Spiel allein durch den gleichen Namen.

## Ausnahme- und Fehlerfälle

Blatt fehlt: der Ersatz.

## Akzeptanzkriterien

- **AC-01** Jeder der drei Gegner hat alle Bewegungen. (B-1360/AC-01)
- **AC-02** Die drei Gegner brauchen zusammen höchstens 60 MiB, kein Blatt mehr als 16 MiB. (B-1360/AC-02)
- **AC-03** Die Größe steigt von klein zu stärker. (B-1360/AC-03)
- **AC-04** Der Treffermoment steht im Manifest. (B-1360/AC-04)
- **AC-05** Der Umriss ist vor hellem und dunklem Grund erkennbar, die Gegner stehen in der Vorschau. (B-1360/AC-05)
- **AC-06** Miniboss samt Fähigkeit und Endboss samt `ruf` haben alle Bewegungen. (B-1361/AC-01)
- **AC-07** Miniboss höchstens 25 MiB, Endboss höchstens 35 MiB, kein Blatt mehr als 16 MiB. (B-1361/AC-02)
- **AC-08** Der Boss überragt die Gegner und den König; der Treffermoment steht im Manifest. (B-1361/AC-03)
- **AC-09** Beide Bosse stehen in der Vorschau neben dem König. (B-1361/AC-04)

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Session-Dateien folgen vor dem Aktivieren:

- TI9.1 · PAP · Kristallspinne, alle Bewegungen (B-1360; AC-01 bis AC-05 anteilig)
- TI9.2 · PAP · Splitterling (B-1360; anteilig)
- TI9.3 · PAP · Kristallwächter, Budget und Größen der Gegner (B-1360; AC-01 bis AC-05)
- TI9.4 · PAP · Miniboss Splitter-Titan (B-1361; AC-06 bis AC-09 anteilig)
- TI9.5 · PAP · Endboss Kristallherz-Wächter mit Beschwören (B-1361; AC-06 bis AC-09)
- TI9.6 · Review (alle)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
