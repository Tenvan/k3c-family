# B-1255 · Nach dem Rufen geht keiner Bäume fällen, obwohl Hämmer und Handwerker da sind

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** WK1
- **Projekt:** NAC
- **Erstellt:** 2026-11-22
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Aus dem Spieltest 2026-11-22-11, Befund f20 (Zeitpunkt 1795365502399 ms Unix).

> Ich habe nämlich jetzt hier gebarkert und es kommt keiner. Es kommt keiner zum Bäume fällen.

- **Spielkontext:** Insel 1 Stufe 0, Welt standard, Tag, Tag 2, Ruckler Marker #42–44

## Ziel

Nach dem Rufen (Bellen, Taste Rufen) fällt ein vorhandener Handwerker mit Werkzeug die markierten Bäume. Der Spielerfund („ich habe gebarkert und es kommt keiner zum Bäume fällen“) verschwindet.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Die Ursache wird zuerst mit einem Test belegt, der den Fehler vorführt (Standard-Welt, Insel 1 Stufe 0, Hämmer und Handwerker vorhanden, ein Baum markiert, Ruf ausgelöst).
- Der Handwerker nimmt die Arbeit „Baum fällen“ an, geht zum Baum und fällt ihn; danach wird die Arbeit abgehakt.
- Gilt mit zwei Spielern: der Ruf des einen Spielers weist Arbeit nur Handwerkern der eigenen Insel zu.
- Die Pfade der Go-Zeit (`engine/sim`) gelten als `rust/crates/k3c-sim/src/unit/**` und `.../economy/**`.

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Entscheidung 013 (Logik und Test in `k3c-sim`), deterministisch. Verhängt keine neue Regel, sondern repariert die bestehende.

- **Bereich:** `rust/crates/k3c-sim/src/unit/**`, `rust/crates/k3c-sim/src/economy/**`, `rust/crates/k3c-sim/src/state/**`, `testdata/rust/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Standard, Tag 2: Ruf bei einem markierten Baum und einem Handwerker → nach höchstens 10 s Spielzeit beginnt er zu fällen.

## Ausnahme- und Fehlerfälle

Kein Handwerker oder kein Werkzeug → keine Arbeit, ein Hinweis in der Anzeige, kein Fehler. Baum nicht erreichbar → Arbeit bleibt offen und wird nicht doppelt vergeben.

## Akzeptanzkriterien

- **AC-01** Ein Test führt den Fehler vor und wird mit der Korrektur grün: Ruf, Handwerker, markierter Baum → Baum fällt.
- **AC-02** Zwei Spieler: Ruf je Insel getrennt, keine fremde Arbeit zugewiesen (Test).
- **AC-03** `task check:diff` grün; 🧑 sieht am PC, dass nach dem Rufen Bäume fallen.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
- Spieltest 2026-11-22-12, Befund f1: „Die Bauern laufen immer noch rum, tun nichts.“ (Insel 1 Stufe 0, Welt standard, Tag, Tag 2, Spieltest nur mit Tastatur)
