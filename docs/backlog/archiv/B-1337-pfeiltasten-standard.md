# B-1337 · Tastatur steuert ab Werk mit Pfeiltasten, beiden Shift-Tasten und Leertaste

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

Ab Werk steuert die Tastatur mit A und D. Ralf will die Pfeiltasten zurück, weil sie leichter zu bedienen sind.

## Ziel

Ohne Einstellung reitet man mit den Pfeiltasten, galoppiert mit einer der beiden Shift-Tasten und löst mit der Leertaste die Aktion aus.

## Beteiligte und Zielgruppen

Spieler an der Tastatur.

## Anforderungen

- Standardprofil von Spieler 1 ist `pfeile`.
- Profil `pfeile`: Galopp auf beiden Shift-Tasten, Aktion und Bestätigen zuerst auf der Leertaste, Enter gilt weiter.

## Nicht-Ziele

Profil `wasd` entfernen; Gamepad.

## Regeln und Einschränkungen

Entscheidung 015. Datei höchstens 400, Funktion höchstens 60 Zeilen. Keine neue Abhängigkeit, kein `unsafe`.

- **Bereich:** `rust/crates/k3c-game/src/{input,view,hud,menu,local}/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Neues Spiel, keine Einstellung: Pfeil rechts und linke Shift-Taste gleich Galopp nach rechts.

## Ausnahme- und Fehlerfälle

Gespeicherte Einstellung `wasd` bleibt gültig.

## Akzeptanzkriterien

- **AC-01** Test: Standard ist `pfeile`, beide Shift-Tasten galoppieren, die Leertaste löst die Aktion aus, Tasten-Hinweise zeigen es.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
