# B-1339 · Das Spiel beginnt mit einem Startfilm und geht nahtlos ins Menü über

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** GM4
- **Projekt:** GML
- **Erstellt:** 2026-12-23
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-23
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Nach dem Start erscheint ein Menü auf blauem Papier. Ralf will eine Szene, die von selbst abläuft und die Verbesserungen vom Start an zeigt.

## Ziel

Nach dem Start läuft etwa eine Minute Film in der echten Spielwelt, vom Morgenritt über Lager, Burg, Abend, Portal und Kampf bis zum nächsten Morgen. Die letzte Einstellung wird ohne Schnitt zur Landschaft hinter dem Menü.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC.

## Anforderungen

- Eigene Insel im Speicher, ohne Spielstand, Sitzung oder Datei; die Regeln der Simulation bleiben unverändert.
- Jede Taste und jeder Knopf bricht ab und führt mit kurzer Blende zum Menü.
- Abschaltbar in den Optionen (Startfilm), Schalter `--film an|aus|kulisse` für Aufnahmen.
- Anzeige, Preise und Entwickler-Zeichen erscheinen im Film nicht.
- Nach einem beendeten Spiel steht die Landschaft wieder hinter dem Menü, der Film läuft nicht noch einmal.

## Nicht-Ziele

Vertonung mit Sprache, Filme anderer Welten.

## Regeln und Einschränkungen

Entscheidung 015. Gemalte Grafik nötig; ohne sie bleibt das Menü auf Papier.

- **Bereich:** `rust/crates/k3c-game/src/game/**`, `rust/crates/k3c-game/src/view/**`, `rust/crates/k3c-game/tests/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** –

## Beispiele

Start, nach zehn Sekunden Leertaste: kurze Blende, das Hauptmenü steht vor der Burg am Morgen.

## Ausnahme- und Fehlerfälle

Die Insel lässt sich nicht bauen: Meldung im Log, Menü ohne Landschaft. Start mit `--seed`, `--load` oder Messung: kein Film.

## Akzeptanzkriterien

- **AC-01** Test: Der Film dauert 50 bis 75 Sekunden und geht ohne Schwarz in die Kulisse über.
- **AC-02** Test: Eine Taste führt zur Kulisse, der Rest des Films entfällt.
- **AC-03** Test: Der König steht in jeder Einstellung außer am Portal im Bild und behält seine Krone, die Kamera bleibt in der Stufe.
- **AC-04** Test: Der Schalter in den Optionen bleibt gespeichert, `--film` wird geprüft.
- **AC-05** Beobachtung: Bilder und Film stehen in der Vorschau.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
