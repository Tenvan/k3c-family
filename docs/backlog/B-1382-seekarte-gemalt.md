# B-1382 · Die Seekarte ist gemalt und füllt das Bild

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW8
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** 2026-12-24 🧑 Ansage und Dialog in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Seekarte und Schiffsfahrt sind noch Papierschnitt in einem kleinen Kasten. Ralf hat am 2026-12-24 Entwurf A „Lebendes Meer“ gewählt und dazu gesagt: „Die Karten horizontal scrollen bei Inselauswahl und Fahrt, damit auch mehr Inseln passen. Die sollen nicht limitiert werden.“

## Ziel

Die Karte ist ein Höhepunkt der Reise und passt zum gemalten Look.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Gemalte Karte über die ganze Bildhälfte, auf der Fahrt im Vollbild.
- Die Karte scrollt waagerecht: Bei der Auswahl gleitet sie zur Insel unter dem Zeiger, auf der Fahrt folgt sie dem Schiff. Am Rand ist zu sehen, ob dort noch Inseln liegen.
- Die Zahl der Inseln ist nicht begrenzt, ihre Größe hängt nicht von der Zahl ab.
- Jeder Spieler scrollt in seiner Bildhälfte für sich.
- Inseln je Welt mit den Zuständen abgeschlossen, wählbar, gesperrt, unter dem Zeiger, gewählt.
- Bewegtes Wasser, Schiff mit Kielwasser, leuchtende Route.

## Nicht-Ziele

Andere Bedienung (eigenes Ticket).

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `tools/paint/assets/seachart/**`, `data/painted/**`, `data/painted-packs.json`, `rust/crates/k3c-game/src/{hud,art}/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Eine Welt mit 20 Inseln: Beim Öffnen liegt das Schiff im Bild, mit Rechts gleitet die Karte weiter zur nächsten wählbaren Insel.

## Ausnahme- und Fehlerfälle

Passen alle Inseln ins Bild, steht die Karte still und mittig. An beiden Enden hält sie an. Fehlen die gemalten Blätter, bleibt eine schlichte Karte aus Flächen bedienbar.

## Akzeptanzkriterien

- **AC-01** Test: Mit 1, 5, 12, 40 und 200 Inseln ist in beiden Bildformaten jede Insel ganz ins Bild zu holen, und keine zwei überdecken sich.
- **AC-02** Beobachtung: Ralf findet die Karte beeindruckend.
- **AC-03** Test: Die Karte folgt dem Zeiger und auf der Fahrt dem Schiff, auch nach links, und hält an beiden Enden an.
- **AC-04** Test: Zu zweit scrollt jede Bildhälfte unabhängig.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
