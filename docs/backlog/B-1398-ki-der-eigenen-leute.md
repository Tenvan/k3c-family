# B-1398 · KI der eigenen Leute prüfen und verbessern

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW10
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „NW10 auch freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 2026-12-24: „Die Kampftaktiken, also die KI der eigenen Leute, sollten wir als eigenes Ticket aufnehmen, dass du mal analysierst, wie ist die aktuelle KI, und Verbesserungen vornimmst. Vorschläge erstmal gibst, was besser gemacht werden könnte, damit ein besseres Spielerlebnis bei rauskommt.“ Anlass: Soldaten liefen beim Bosskampf an Gegnern vorbei (B-1397) und standen übereinander (B-1396).

## Ziel

Die eigenen Leute handeln nachvollziehbar und fühlen sich an wie Verbündete.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

Entscheidung 🧑 2026-12-24 (Dialog): alle Vorschläge, Banner und Horn nebeneinander, freie Kämpfer gehen von selbst in die Tiefe. Einzelheiten und Codestellen stehen in den Notizen.

- „Mir nach!“: Am Tor nimmt ein Monarch ein Banner, bis zu fünf Krieger und fünf Schützen folgen ihm bis zum Boss. Jeder Monarch kann sein eigenes führen. Schild und Horn bleiben daneben.
- „Gegenfeuer!“: Schützen treten gegen Schützen vor der Mauer kurz vor, schießen und gehen zurück.
- „In Deckung!“: Truppen weichen angekündigten Flächenschlägen aus.
- „Haltet den Dieb!“: Träger von Krone, Gold oder Waffe werden zuerst beschossen, Schützen verteilen ihre Pfeile.
- „Wache daheim“: Beim Bosskampf bleiben Turmschützen und je Seite einige Krieger auf Posten.
- „Zum Rückzug blasen“: Ein zweites Signal am Horn holt ausgerückte Gruppen zurück (ändert `kampf.md` § 3.1).
- „Zum Heilplatz“: In Ruhe gehen Verletzte von selbst zum Heilplatz.
- „Kluge Handwerker“: Arbeit nach Nähe zum Handwerker, nachts kein Neubau in der Welle.
- „Wachen für die Tiefe“: Freie Kämpfer gehen über die Treppe in Ebenen, in denen gearbeitet wird; oben bleibt eine Mindestwache.

## Nicht-Ziele

Gegner-KI, Balancing-Läufe.

## Regeln und Einschränkungen

Neue Regeln gelten nur mit `native_rules`; Zufall nur über `k3c-rng`; keine Simulationsläufe, solange sie gesperrt sind.

- **Bereich:** `rust/crates/k3c-sim/src/{unit,combat,island}/**`, `docs/rules/kampf.md`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Mögliche Punkte für die Prüfung: Rückzug bei wenig Leben, Schützen hinter Kriegern, gemeinsames Ziel statt verteilter Schläge, Schutz des Monarchen.

## Ausnahme- und Fehlerfälle

Wählt Ralf nichts aus, endet das Ticket mit der Analyse.

## Akzeptanzkriterien

- **AC-01** Beobachtung: Ralf hat ausgewählt (erfüllt 2026-12-24).
- **AC-02** Test: Jeder Punkt der Anforderungen ist umgesetzt und mit einem Test belegt, wo möglich mit zwei Monarchen.
- **AC-03** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün; der Ablauf-Test darf über seinen Schreibweg mit Nachweis neu aufgenommen werden.
- **AC-04** Beobachtung: Ralf spielt einen Bosskampf mit Banner und eine Nacht mit Goblin-Schützen.

## Offene Fragen

keine

## Notizen

Analyse 2026-12-24 (nur Code gelesen und gerechnet, keine Partie). Vorschläge nach Wirkung, Ralf wählt im Dialog:

1. „Mir nach!“ (mittel bis groß): Der Monarch nimmt am Tor ein Banner, bis zu fünf Krieger und fünf Schützen folgen ihm bis zum Boss. Das Folgen ist programmiert (`combat.mode` `general`), aber in keiner Welt an. Offen: ergänzt oder ersetzt es Schild und Horn?
2. „Gegenfeuer!“ (klein bis mittel): Goblin-Schützen stehen rund 10,7 Units vor der Mauer, eigene Schützen reichen 8 bis 10. Schützen treten kurz vor und danach zurück. Zusammen mit B-1396.
3. „Wachen für die Tiefe“ (mittel): Freie Kämpfer gehen dorthin, wo gearbeitet wird. Der Fehler dahinter ist B-1424.
4. „In Deckung!“ (mittel): Truppen weichen angekündigten Flächenschlägen aus (`Enemy::windup` liest heute niemand).
5. „Haltet den Dieb!“ (klein bis mittel): Wer Krone, Gold oder Waffe trägt, wird zuerst beschossen; Schützen verteilen ihre Pfeile.
6. „Eine Wache bleibt daheim“ (klein): Beim Bosskampf bleiben Turmschützen und je Seite einige Krieger auf Posten.
7. „Zum Rückzug blasen“ (klein bis mittel, Regeländerung zu `kampf.md` § 3.1): Ein zweites Signal holt die Gruppe zurück.
8. „Verwundete zum Heilplatz“ (mittel): In Ruhe gehen Verletzte zum Heilplatz.
9. „Handwerker mit Verstand“ (klein): Arbeit nach Nähe zum Handwerker statt zur Burg (`find_job`), nachts keine Neubauten in der Welle (`build_job`, `leave_on_danger`).
