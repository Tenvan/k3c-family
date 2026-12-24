# B-1320 · Das Spiel zeigt die Gegner-Namen der Welt nirgends an

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** ?
- **Status:** verworfen
- **Sprint:** AB1
- **Projekt:** NAC
- **Erstellt:** 2026-12-05
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

WN2.3 setzt Gegner-Namen je Welt (`enemies.<art>.name`, z. B. Ninja). Das Spiel zeigt Namen normaler Gegner nirgends an, nur Boss-Namen aus `bosses.json` (Befund WN2.5, B-994/AC-03).

## Ziel

Spieler lesen in einer Welt den Gegner-Namen der Welt.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

Der Gegner-Name der Welt erscheint in der Wellen-/Event-Ankündigung im HUD (beide Spielerhälften).

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

HUD zeichnet nur; Name kommt aus `enemies.<art>.name` der Welt.

- **Bereich:** `rust/crates/k3c-game/src/hud/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Test: Der angezeigte Gegner-Name kommt aus dem Wertesatz der Welt (Ort der Anzeige, z. B. Event-Ankündigung oder Hinweis).
- **AC-02** Sichtprüfung 🧑 am PC.

## Offene Fragen

keine (Ort: Ankündigung der Welle, autonom entschieden, Claude 2026-12-08; im Nachgang melden).

## Notizen

Code und Test stammen aus KN1 (#936, `hud/foes.rs`); in NW1.4 (2026-12-08, autonom) gegengeprüft. Ort der Anzeige: Dämmerungs-Warnung unter den Events. Offen nur AC-02 (Sichtprüfung 🧑 am PC).

2026-12-24, NAC aufgeräumt: Code und Test bestehen (`hud/foes.rs`, auch in der knappen Anzeige). Ralf verzichtet auf die alten Abnahmen (🧑 2026-12-24, Dialog). Keine Abnahme gilt als bestanden; Auffälliges beim Anspielen wird ein neues Ticket.
