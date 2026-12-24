# B-1390 · Waldrand und Sonnenstrahlen gehen fließend in die Landschaft über

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW9
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 Ansage beim Anspielen
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Am Waldrand endet der dunstige Waldgrund als fleckige Kante vor Himmel und Bergen, die Strahlen brechen dort ab (Aufnahmen 2026-12-24, 11:17:40, 11:17:56 und 11:18:51).

## Ziel

Der Wald öffnet sich weich ins Licht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Der Waldgrund läuft über mehrere Units weich aus, ohne erkennbare Kante oder Wolkenform.
- Strahlen verlieren zum Rand hin Kraft, statt abzureißen, und passen dort zum Sonnenstand über der Landschaft.
- Gilt für beide Seiten, für Lichtungen und für jede Tageszeit; auch im Spiegelbild des Flusses.

## Nicht-Ziele

Neue Bäume oder Hintergründe.

## Regeln und Einschränkungen

Entscheidung 015. Kein messbar schlechterer schlechtester Frame.

- **Bereich:** `rust/crates/k3c-game/src/world/**`, `rust/crates/k3c-game/src/render/**`, `tools/paint/assets/**`, `data/painted/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

–

## Ausnahme- und Fehlerfälle

Schmale Lichtung: Beide Übergänge treffen sich, ohne die Lichtung zuzudecken.

## Akzeptanzkriterien

- **AC-01** Test: Die Deckkraft des Waldgrunds ändert sich am Rand stetig, ohne Sprung.
- **AC-02** Beobachtung: Ralf findet den Übergang fließend.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
