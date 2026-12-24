# B-1386 · Die Menüklänge sind weich und warm

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW9
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24 beim Anspielen: „Die Menü-Sounds sind noch die alten. Die klingen mir zu hart. Zu 8-Bit-mäßig.“

## Ziel

Das Menü klingt wie die gemalte Welt aussieht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Zeiger, Bestätigen, Zurück, Abgelehnt und Wert ändern neu erzeugt, mit weichem Einsatz und natürlichem Ausklang.
- Der Zeiger hat mehrere Fassungen, damit schnelles Blättern nicht rattert.
- Andere häufige alte Klänge, die herausfallen, ebenso.

## Nicht-Ziele

Neue Musik.

## Regeln und Einschränkungen

`docs/rules/klang.md`, selbst erzeugt.

- **Bereich:** `tools/soundpaint/**`, `data/sounds.json`, `public/audio/**`, `rust/crates/k3c-game/src/audio/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

–

## Ausnahme- und Fehlerfälle

–

## Akzeptanzkriterien

- **AC-01** Test: Jede Menü-Aktion hat einen neuen Klang, der Einsatz ist weich und der Pegel liegt unter der Musik.
- **AC-02** Beobachtung: Ralf findet die Menüklänge schön.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
