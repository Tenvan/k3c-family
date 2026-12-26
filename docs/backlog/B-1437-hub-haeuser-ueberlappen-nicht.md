# B-1437 · Der Hub wächst mit: Häuser verteilen sich frei nach Platz und Mauern

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW17
- **Projekt:** NAC
- **Erstellt:** 2026-12-25
- **Spec:** freigegeben
- **Revision:** 2
- **Freigabe:** 2026-12-26 🧑 im Gespräch
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Im Spiel überdecken sich gebaute Häuser im Hub, am deutlichsten Kaserne und Schmiede. Heute hat jedes Haus einen festen Abstand zur Burg (`data/hub.json`), der weder die Breite der gemalten Häuser noch die Mauern kennt. Nur das Lager sucht seinen Platz nach den gebauten Mauern (B-1391, `k3c-sim/src/island/storage_place.rs`). Ein erster Umbau mit festen, breiteren Plätzen liegt auf dem Branch `sprint/nw17` und wird nicht übernommen; seine gemessenen Breiten bleiben brauchbar.

## Ziel

Der Hub wächst mit seinen Stufen und Mauern, und jedes Haus ist ganz zu sehen. Wo und wann man Mauern baut, wird zur Entscheidung: Sie bestimmt, welche Häuser Platz finden.

## Beteiligte und Zielgruppen

Beide Spieler am PC und Fernseher.

## Anforderungen

- Mauer- und Turm-Plätze liegen fest in der Welt, wandern nie und werden wie bisher gekauft.
- Häuser haben keinen Bauplatz und keinen festen Abstand. Ihr Ort folgt in jedem Augenblick allein aus Level, Welt, Hub-Stufe und gebauten Mauern und Türmen. **Sie wandern mit jedem Hub- und Mauerausbau** (🧑 2026-12-26).
- Sie füllen je Seite die freien Lücken von der Burg nach außen, in der Reihenfolge ihrer Hub-Stufe, höchstens bis zur äußersten gebauten Mauer. Ohne gebaute Mauer zählt der innerste Mauer-Platz als Grenze. Das Lager steht als letztes Haus vor der äußersten Mauer (B-1391).
- Eine Lücke passt, wenn das gemalte Haus der Welt samt kleiner Lücke (Startwert 0,5 Units) hineingeht und der Zahlabstand stimmt. Hindernisse sind gebaute Mauern und Türme, Treppen, Händler, Truhen und Camps.
- **Ein Haus ohne Platz ist nicht da** (🧑 2026-12-26). Zu viele oder zu dichte Mauern können es verhindern, das ist gewollt: Man muss überlegen, wo und wann man Mauern baut.
- Ein ungebauter Mauer- oder Turm-Platz hält kein Haus auf und bleibt bezahlbar. Beginnt dort der Bau, weicht das Haus.
- Der Cheat für den vollen Ausbau (`dev_build_all`) lässt Mauern und Türme weg, die einem Haus der Stufe den Platz nähmen.
- Level-Generator, Simulation und Zeichnung nutzen dieselben Orte.

## Nicht-Ziele

Größere Häuser (Entscheidung bei Ralf, 35 oder 60 Prozent), andere Preise, neue Gebäude, andere Verteilung der Mauer-Plätze.

## Regeln und Einschränkungen

Nur mit `native_rules`. Der Ort steht nicht im Spielstand. Ersetzt für Häuser die festen Bauplätze (Q43, 2026-10-04); `docs/rules/materialien-gebaeude.md` § 3 zieht nach.

- **Bereich:** `data/{hub,sizes}.json`, `rust/crates/k3c-data/src/**`, `rust/crates/k3c-level/src/**`, `rust/crates/k3c-sim/src/{world,hub,island,dev,state}/**`, `rust/crates/k3c-game/src/props/**`, `docs/rules/materialien-gebaeude.md`, `testdata/rust/e2e/flow.json`
- **Abhängig von:** B-1391
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

- Hub-Stufe 1: Werkstatt und Bogner stehen dicht links der Burg.
- Hub-Stufe 3, rechts passt die Schmiede nicht mehr vor die erste Mauer: Sie erscheint, sobald weiter außen eine zweite Mauer steht.
- Der Spieler baut eine Mauer dort, wo die Taverne steht: Die Taverne rückt in die nächste passende Lücke.
- Drei Mauern dicht hintereinander: Dazwischen passt kein Haus.

## Ausnahme- und Fehlerfälle

- Fällt die äußerste Mauer, bleiben die Häuser bis zum nächsten Morgen stehen. Ist sie dann nicht wieder gebaut, rücken sie zusammen oder verschwinden. So springt nichts mitten im Kampf.
- Bezahlt oder arbeitet gerade jemand an einem Haus, wandert es erst danach.
- Regale und Vorräte eines Hauses wandern mit. Verschwindet es, bleiben sie erhalten, bis es wieder Platz hat.
- Bäume und Felsen auf dem neuen Ort verschwinden mit dem Umzug.

## Akzeptanzkriterien

- **AC-01** Test: In allen vier Welten, jeder Tiefe und auf jeder Hub-Stufe überdeckt kein gemaltes Haus ein anderes, einen gebauten Turm oder eine gebaute Mauer; geprüft über mindestens 50 Seeds.
- **AC-02** Test: Mit Hub-Ausbau und neuer Mauer wandern die Häuser in ihre neuen Lücken; Regale und Vorräte bleiben gleich.
- **AC-03** Test: Fällt nachts die äußerste Mauer, bewegt sich bis zum Morgen kein Haus.
- **AC-04** Von den eingefrorenen Vergleichsdaten ändert sich nur `flow.json`, nach Ralfs Ja neu aufgenommen; alle anderen bleiben gleich und grün.
- **AC-05** Beobachtung: Ralf erkennt jedes Haus, und der Hub wächst sichtbar mit.
- **AC-06** Test: Zu dicht gebaute Mauern verhindern ein Haus, eine weitere Mauer außen gibt ihm wieder Platz.
- **AC-07** Test: Nach dem Cheat für den vollen Ausbau steht auf den Stufen 1 bis 5 jedes Haus der Stufe, in allen vier Welten und über mindestens 50 Seeds. Standen vorher schon zu viele Mauern, stürzt nichts ab, und fehlende Häuser stehen im Log.

## Offene Fragen

keine. `testdata/rust/e2e/flow.json` darf neu aufgenommen werden (🧑 2026-12-26).

## Notizen

2026-12-26, Vorgaben von Ralf: Mauer-Plätze liegen in der Welt; Häuser verteilen sich nach Platz und gebauten Mauern und wandern mit, wie in K2C; ohne Platz sind sie nicht da; der Cheat für den vollen Ausbau berücksichtigt das. Dass Häuser ohne Kauf entstehen, regelt B-1448. Der Branch `sprint/nw17` (feste, breitere Plätze) wird nicht übernommen, nur seine gemessenen Breiten.
