# B-1305 · Der Renderer scheitert unter Last sporadisch mit EPERM beim Umbenennen

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** LM6
- **Projekt:** LOK
- **Erstellt:** 2026-11-29
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** Klasse A, Claude, 2026-11-29
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

`tools/paper` meldet unter Last sporadisch `EPERM: operation not permitted, rename '….<id>.tmp-<pid>' -> '…<id>'`. Beim Abschluss von LM1 bis LM5 mehrfach in `task check`, `check:dev` und `check:diff` rot; wiederholt oder seriell grün. Auch `git add` in Test-Repos scheitert vereinzelt mit „Permission denied“. Ursache vermutet: Virenscanner hält frische Dateien offen.

## Ziel

Ein Renderlauf scheitert nicht an einer kurzzeitig gesperrten Datei.

## Beteiligte und Zielgruppen

🧑 und Agenten bei Prüfläufen und beim Speichern im Studio.

## Anforderungen

1. Das Umbenennen im Renderer wiederholt bei `EPERM`/`EBUSY` kurz, bevor es scheitert.

## Nicht-Ziele

Virenscanner-Einstellungen ändern.

## Regeln und Einschränkungen

Atomares Ersetzen bleibt.

- **Bereich:** `tools/paper/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

Rename scheitert zweimal mit `EPERM`, gelingt beim dritten Versuch → Lauf grün.

## Ausnahme- und Fehlerfälle

Bleibt die Sperre, scheitert der Lauf mit der bisherigen Meldung, ohne halbe Ausgabe.

## Akzeptanzkriterien

- **AC-01** Ein Test belegt Wiederholen und endgültiges Scheitern.

## Offene Fragen

keine

## Notizen

Das gleiche Problem kann beim „Übernehmen“ im Studio auftreten (vermutet).
