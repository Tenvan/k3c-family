# B-1388 · Dreifache Ausdauer und 100 Gold zum Start

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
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

Ralf am 2026-12-24: „Die Ausdauer vom Standardwert, die ist viel zu gering. Die verdreifachen wir.“ und „Den Geldsack erhöhen wir als Startwert auf 100 Gold.“ Heute: Ausdauer 100 (`data/mounts.json`), Startgold 14, der Beutel fasst 30 (`data/economy.json`).

## Ziel

Der König reitet lange im Galopp und startet mit vollem Beutel.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC und Fernseher.

## Anforderungen

- Ausdauer 300 statt 100, das Sengoku-Pferd behält seinen Vorsprung (390 statt 130). Verbrauch, Aufladung und Wiedereinstieg bleiben.
- Startgold 100, der Beutel fasst mindestens 100, sonst ginge das Startgold nicht hinein.
- Der gemalte Beutel und die Zahl zeigen dreistellige Beträge sauber.

## Nicht-Ziele

Andere Preise oder Werte, Balancing-Läufe.

## Regeln und Einschränkungen

Werteänderung, von Ralf angesagt. Eingefrorene Vergleichsdaten bleiben gleich.

- **Bereich:** `data/mounts.json`, `data/economy.json`, `docs/rules/monarch.md`, `docs/rules/wirtschaft.md`, `rust/crates/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Größe:** M
- **Sperre:** –

## Beispiele

Voller Galopp hält 12 statt 4 Sekunden.

## Ausnahme- und Fehlerfälle

Zu zweit startet jeder Monarch mit 100 Gold.

## Akzeptanzkriterien

- **AC-01** Test: Voller Galopp hält dreimal so lange wie bisher.
- **AC-02** Test: Jeder Monarch startet mit 100 Gold, der Beutel fasst sie.
- **AC-03** Alle eingefrorenen Vergleichsdaten bleiben unverändert und grün.

## Offene Fragen

keine

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
