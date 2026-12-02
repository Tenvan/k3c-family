# B-1300 · Ein lokales Bildmodell liefert Vorlagen zum Überarbeiten von Assets

- **Domäne:** DEV
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** ?
- **Status:** verworfen
- **Sprint:** LM4
- **Projekt:** LOK
- **Erstellt:** 2026-11-29
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ein Textmodell ändert Specs nur nach Worten; eine bildliche Vorlage fehlt.

## Ziel

Ein lokales Bildmodell malt zum Prompt Ideenbilder, an denen sich das Textmodell beim Überarbeiten orientiert.

## Beteiligte und Zielgruppen

🧑 als Designer.

## Anforderungen

Mehrere Vorlagen erzeugen, eine wählen, die Spec daran ausrichten. Vorlagen werden nie Spielgrafik.

## Nicht-Ziele

Spielgrafik mit einem Bildmodell malen (Entscheidung 005).

## Regeln und Einschränkungen

- Braucht einen eigenen Nachtrag zu Entscheidung 005 („Kein Bildmodell“) und eine neue Laufzeit (etwa stable-diffusion.cpp mit Vulkan, ungeprüft) samt Modell.

- **Bereich:** `rust/tools/crates/k3c-studio/**`, `tools/k3c-studio/frontend/**`
- **Abhängig von:** B-1298
- **Braucht 🧑:** Entscheidung, Freigabe
- **Größe:** L
- **Sperre:** –

## Beispiele

Prompt „Priesterin in Rüstung“ → drei Ideenbilder, eines dient als Vorlage.

## Ausnahme- und Fehlerfälle

nicht relevant: noch nicht ausgearbeitet.

## Akzeptanzkriterien

- **AC-01** Eine Probe zeigt auf der RX 6700 XT Dauer je Vorlage und ob aus ihr eine brauchbare Spec-Änderung entsteht; 🧑 entscheidet danach über den Bau.

## Offene Fragen

Laufzeit, Modell, Lizenz und Platzbedarf (🧑).

## Notizen

2026-12-02: verworfen mit Sprint LM4 beim Abschluss von Projekt LOK (🧑 im Chat).
