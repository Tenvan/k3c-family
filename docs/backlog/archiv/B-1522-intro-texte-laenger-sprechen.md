# B-1522 · Die gesprochenen Intro-Texte klingen abgehackt, sie sollen länger werden

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-28
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude (Stimme und Texte 🧑 im Dialog)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die gesprochenen Sätze im Intro sind sehr kurz und wirken abgehackt (Abnahme 2026-12-28, Zuruf).

## Ziel

Die Intro-Texte sind längere, flüssig erzählte Sätze, mit derselben Stimme neu gesprochen.

## Beteiligte und Zielgruppen

Spieler am PC. 🧑 hat die Stimme gewählt und nimmt ab.

## Anforderungen

- Alle zehn Sätze sind neu geschrieben, zusammenhängend erzählt und neu gesprochen, deutsch und englisch.
- Es klingt die Sprache, die in den Optionen gewählt ist.
- Die Einstellungen sind lang genug für den Ton beider Sprachen.
- Die Töne lassen sich mit einem Skript im Repo neu erzeugen, ohne Kosten und ohne Konto.

## Nicht-Ziele

Intros der anderen Welten (B-1572).

## Regeln und Einschränkungen

Nur Anzeige und Ton, keine Spielregeln. Töne und Stimme liegen fertig im Repo, das Spiel braucht kein Sprachprogramm.

- **Bereich:** `rust/crates/k3c-game/src/game/film/**`, `rust/crates/k3c-game/src/audio/voice.rs`, `public/audio/stimme/**`, `tools/tts/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** S
- **Sperre:** –

## Beispiele

„Ein Wald. Ein Fluss. Eine Krone.“ → „Tief im Wald, wo der Fluss am leisesten fließt, reitet ein König und sucht eine neue Heimat.“

## Ausnahme- und Fehlerfälle

Fehlt eine Tondatei → der Text steht trotzdem im Bild.

## Akzeptanzkriterien

- **AC-01** Die Texte sind überarbeitet und neu vertont; 🧑 hört sie ab.
- **AC-02** Mit Sprache Englisch spricht das Intro englisch, mit Deutsch deutsch (Test).

## Offene Fragen

keine

## Notizen

Zuruf während der Abnahme am 2026-12-28. Zu beachten: Die Szenen müssen lang genug für die Sätze sein.

🧑 2026-12-30: Piper überzeugt klanglich nicht, nur freie Lösungen ohne Kosten. Nach Hörproben gewählt: Märchenerzähler (Qwen3-TTS 1.7B, Apache 2.0, lokal). Texte dürfen neu geschrieben werden.

🧑 2026-12-30 (Sprachanruf): Die Vertonung gibt es auch auf Englisch.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Von 🧑 abgenommen (31.12.2026, Abnahmeliste).
