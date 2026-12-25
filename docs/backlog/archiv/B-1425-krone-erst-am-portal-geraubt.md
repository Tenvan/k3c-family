# B-1425 · Die Krone ist erst am Portal geraubt, nicht am Bau des Endbosses

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW8
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Befund aus dem Langlauf-Test zu NW8.5, am Code bestätigt: Beschworene Gegner eines Endbosses haben den Bau als Heimat (`boss/mod.rs › summon` setzt `home_x`). `enemies/mod.rs › leave_through_portal` wertet jedes Erreichen der Heimat als Portal. Ein Goblin nimmt die Krone neben dem Bau auf, und nach anderthalb Sekunden ist das Spiel verloren. Seit jede Ebene einen Endboss hat (B-1419), trifft das schon den Wald. Die Regel (`docs/rules/kampf.md` §§ 5, 6) verlangt, dass der Gegner die Krone ins Portal trägt.

## Ziel

Wer am Bau eines Endbosses die Krone verliert, kann den Dieb noch einholen.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Beschworene Gegner fliehen mit Krone, Gold oder Ausrüstung zum nächsten Portal der Ebene.
- Kronenraub zählt nur an einem stehenden Portal.
- Ohne Portal lassen sie alles fallen, wie es die Regel verlangt.

## Nicht-Ziele

Andere Werte, Verhalten des Bosses.

## Regeln und Einschränkungen

Fehler gegen die bestehende Regel, keine neue Regel. Gilt nur mit `native_rules`.

- **Bereich:** `rust/crates/k3c-sim/src/{boss,enemies,crown,portal}/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Der Bau liegt bei 750, das nächste Portal bei 575: Der Goblin muss 175 Units weit laufen, der König reitet hinterher.

## Ausnahme- und Fehlerfälle

Das Zielportal wird unterwegs zerstört: Der Dieb läuft zum nächsten, ohne Portal fällt die Beute.

## Akzeptanzkriterien

- **AC-01** Test: Ein beschworener Gegner mit Krone am Bau beendet das Spiel nicht, erst am nächsten Portal.
- **AC-02** Test: Ohne Portal fällt die Krone am Ort des Diebs.
- **AC-03** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
