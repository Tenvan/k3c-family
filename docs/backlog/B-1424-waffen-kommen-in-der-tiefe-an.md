# B-1424 · Schwerter und Bögen kommen auch in der Tiefe an

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW9
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Befund der KI-Analyse zu B-1398, am Code bestätigt: Ein Bürger der Tiefe geht nur nach oben, wenn dort Ausrüstung liegt. Diese Prüfung (`island/errand.rs › surface_gear`) zählt nur die Werkstatt. Mit den nativen Regeln liegen Schwerter in der Schmiede und Bögen beim Bogner, beide gibt es nur oben. Unten kommt darum fast nie eine Waffe an, es bleiben die zwei Start-Schützen. Der Test ist grün, weil er das Schwert von Hand in die Werkstatt legt.

## Ziel

Wer oben Waffen herstellt, bekommt auch in der Tiefe Krieger und Schützen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Die Prüfung zählt Hammer, Schwert und Bogen in Werkstatt, Schmiede und Bogner, wie `unit/warrior.rs › shelf_jobs`.
- Das Truppen-Limit der Insel gilt weiter.
- Es laufen nie mehr Bürger los, als Ausrüstung im Regal liegt.

## Nicht-Ziele

Kämpfer von selbst auf die Ebenen verteilen (B-1398, Vorschlag „Wachen für die Tiefe“); andere Preise.

## Regeln und Einschränkungen

Fehler gegen die bestehende Regel, keine neue Regel. Gilt nur mit `native_rules`.

- **Bereich:** `rust/crates/k3c-sim/src/island/**`, `rust/crates/k3c-sim/src/unit/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

In der Schmiede liegen zwei Schwerter, in der Höhle stehen drei Bürger: Zwei gehen hoch, nehmen je ein Schwert und kommen als Krieger zurück.

## Ausnahme- und Fehlerfälle

Das Truppen-Limit ist erreicht: Nur für Hämmer geht jemand nach oben. Holt oben jemand das letzte Schwert, kehrt der Bürger ohne um.

## Akzeptanzkriterien

- **AC-01** Test: Mit einem Schwert in der Schmiede holt ein Bürger der Tiefe es und kehrt als Krieger zurück; ebenso mit einem Bogen beim Bogner als Bogenschütze.
- **AC-02** Test: Bei vollem Truppen-Limit und bei leerem Regal bleibt er unten.
- **AC-03** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
