# B-1430 · Der Eiswall knistert vor Kälte, Münzen klimpern wie echtes Gold

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** TI2
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude (Auswahl 🧑 im Dialog)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24 im Dialog: „Eiswall könnte sich mehr nach Kälte Knistern anhören, die Münze Geräusche sollten sich nach echtem Goldmünzen klimpern anhören. Auch beim bezahlen und den Landstreichern.“ Heute: K222 (Eiswall), K426 bis K430 (Münzen).

## Ziel

Eis klingt kalt, Gold klingt nach Gold.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Eiswall: knackende Risse und feines Knistern, kein Glockenspiel.
- Münzen: aufheben, geben, bezahlen und Landstreicher anwerben klingen nach Goldmünzen, mit mehreren Fassungen gegen Eintönigkeit.
- Erst in der Vorschau, nach Ralfs Ja ins Spiel.

## Nicht-Ziele

Neue Musik, andere Zauber.

## Regeln und Einschränkungen

Selbst erzeugt, keine fremden Aufnahmen. Lautheit im Rahmen der übrigen Klänge.

- **Bereich:** `tools/soundpaint/**`, `data/sounds.json`, `public/audio/**`, `rust/crates/k3c-game/src/audio/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Ein Landstreicher fängt die Münze: Man hört sie fliegen, fangen und leise klimpern.

## Ausnahme- und Fehlerfälle

Viele Münzen auf einmal: höchstens so viele Stimmen wie heute, kein Übersteuern.

## Akzeptanzkriterien

- **AC-01** 🧑 Ralf gefallen die neuen Fassungen in der Vorschau.
- **AC-02** Test: Jede Münz-Aktion löst ihren eigenen Klang aus, Lautheit und Spitze liegen im Rahmen.

## Offene Fragen

keine

## Notizen

Entwürfe vom 2026-12-25, nur gemessen, Ralf hört sie noch:

- Eiswall: K222 Fassung 3 (feines Knistern, Vorschlag) oder K638 Fassung 2 (grobe Schollen). Quellen `.work/klangproben/eiswall/{eis,fassungen}.ts`, Startwert `zauber-iceWall/1`, Dauer 2 bzw. 1,9 s.
- Goldmünzen: K649 Vergleich, Aufheben K427 bis K429, K641, K642, Geben K430, Bezahlen Münze für Münze K643 bis K645, auf einen Schlag K646, Anwerben K647, Handvoll K648, mehrere auf einmal K653, Beutel voll K654, abgelehnt K655. Quellen `.work/klangproben/gold/`; Startwerte und die Funktion `setze` aus `stuecke2.ts` mitnehmen, sonst löschen sich Höhen in der Monosumme aus.
- Zuordnung: `coinGive` mit `to=recruit` spielt Anwerben, `to=site` die Einzelmünzen, sonst Geben. `mountBought` und `hermitPaid` spielen K646, Truhe und Verkauf beim Händler K648, Ablehnung am Schiff K655. Mehrere `coinPickup` im selben Takt werden einmal K653.
- Stumm sind heute: Einwurf und Rückgabe am Schiff (`cargo/step.rs`), voller Beutel, fallen gelassene Münze, Rückgabe angezahlter Münzen. Dafür fehlt je ein Ereignis der Simulation (nur mit nativen Regeln).
- Das Spiel spielt bisher immer Fassung 1 eines Klangs; das Reihum-Abspielen aus B-1386 kommt zuerst.
- `tools/soundpaint/soundpaint.test.ts` braucht eigene Grenzen für Münzen (Schwerpunkt 3500 bis 5000 Hz, höchstens 50 % über 5 kHz), `docs/rules/klang.md` eine benannte Ausnahme für Münzen und Eis.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: eiswall, klangwahl). Befunde daraus werden neue Tickets.
