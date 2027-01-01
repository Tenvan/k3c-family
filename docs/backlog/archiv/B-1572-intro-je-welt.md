# B-1572 · Jede Welt hat ihr eigenes Intro beim Start eines neuen Spiels

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** live
- **Status:** erledigt
- **Sprint:** TI4
- **Projekt:** TIE
- **Erstellt:** 2026-12-30
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 🧑 Auftrag im Chat
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Es gibt ein einziges Intro (`rust/crates/k3c-game/src/game/film/`), es spielt im Königswald und läuft beim Programmstart. Ägypten, Sengoku und Britannien haben keins.

## Ziel

Wer ein neues Spiel beginnt, sieht das Intro der gewählten Welt, mit eigener Geschichte, eigenen Bildern und der Stimme des Märchenerzählers.

## Beteiligte und Zielgruppen

Spieler am PC, ein oder zwei gleichzeitig. 🧑 nimmt ab.

## Anforderungen

- Je ein Intro für Königswald, Ägypten, Sengoku und Britannien, mit Schauplatz, Tageszeit, Gegnern und Musik der Welt.
- Es läuft beim Start eines neuen Spiels, nicht beim Laden eines Spielstands.
- Beide Spieler können es mit den bekannten Tasten überspringen.
- Texte und Stimme deutsch und englisch, nach der Sprache in den Optionen.

## Nicht-Ziele

Neue Gebäude (B-1418), Filme bei der Ankunft auf weiteren Inseln.

## Regeln und Einschränkungen

Nur Anzeige und Ton, keine Spielregeln. Töne und Stimme liegen fertig im Repo, das Spiel braucht kein Sprachprogramm.

- **Bereich:** `rust/crates/k3c-game/src/game/film/**`, `rust/crates/k3c-game/src/audio/voice.rs`, `public/audio/stimme/**`
- **Abhängig von:** B-1417, B-1522
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Neues Spiel in Ägypten → das Intro am Nil läuft, danach beginnt das Spiel. Spielstand in Ägypten laden → kein Intro.

## Ausnahme- und Fehlerfälle

Intro in den Optionen aus → das Spiel beginnt sofort. Fehlt eine Tondatei → der Text steht trotzdem im Bild. Welt ohne eigenes Intro → keins, nie das einer fremden Welt.

## Akzeptanzkriterien

- **AC-01** Ein neues Spiel in jeder der vier Welten zeigt deren eigenes Intro (Test je Welt).
- **AC-02** Beim Laden eines Spielstands läuft kein Intro (Test).
- **AC-03** Jeder gesprochene Satz passt in die Länge seiner Einstellung (Test über die Tondateien).
- **AC-04** 🧑 sieht und hört die vier Intros ab (manuell).

## Offene Fragen

keine

## Notizen

Stand 2026-12-30: Jedes neue Spiel beginnt mit dem Intro seiner Welt (Königswald, Ägypten, Sengoku, Britannien), je fünf Einstellungen und 41 bis 44 s, gesprochen auf Deutsch und Englisch, mit jeder Taste und jedem Pad zu überspringen. Beim Laden läuft keines. Review abgearbeitet: Beim Überspringen verklingt die Stimme in 0,17 s, kein Aufblitzen, kein Pause-Ton. Die Sätze laden erst mit dem Film. Sengoku beginnt vor den Reisterrassen, Britannien vor den weißen Klippen. Direkt ansehen: `k3c-game --film standard|nil|sengoku|britannien`. Offen: Abnahme durch 🧑 (Betonung, Lautstärke unter der Stimme, Einsatz des ersten Satzes).

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: nil-intro, sen-intro, bri-intro, skip-zwei). Befunde daraus werden neue Tickets.
