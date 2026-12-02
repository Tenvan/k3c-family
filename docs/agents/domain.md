# Domain Docs

Wie die Engineering-Skills die Fachdokumentation von K3C nutzen. Layout: **single-context**, aber mit eigenen Pfaden.

## Vor dem Erkunden lesen

- **`docs/glossar.md`**: das Glossar (ersetzt `GLOSSARY.md`). Verbindliche Begriffe; ein neuer Begriff wird dort zuerst eingetragen.
- **`docs/decisions/`**: Architektur-Entscheidungen (ersetzt `docs/adr/`), nummeriert `NNN-<slug>.md`. Die lesen, die den
  Arbeitsbereich berühren; den Status (angenommen, Entwurf, überholt durch …) beachten.
- **`docs/rules/`**: Spielregeln. Bei Widerspruch zum Glossar gilt das Regelwerk.

Kein `GLOSSARY.md`, kein `GLOSSARY-MAP.md`, kein `docs/adr/` anlegen; neue Begriffe und Entscheidungen gehören in die Dateien oben.

## Struktur

```
/
├── docs/glossar.md
├── docs/decisions/
│   ├── 011-spiel-und-sim-in-rust.md
│   └── 014-rust-backend-fuer-werkzeuge.md
├── docs/rules/
└── rust/ , tools/ , data/
```

## Vokabular des Glossars benutzen

Benennt die Ausgabe ein Fachkonzept (Ticket-Titel, Refactoring-Vorschlag, Hypothese, Testname), dann mit dem Begriff aus
`docs/glossar.md`, ohne Synonyme. Fehlt der Begriff, ist das ein Signal: entweder erfundene Sprache (überdenken) oder eine echte
Lücke (für `/domain-modeling` notieren und zuerst ins Glossar eintragen).

## Widersprüche zu Entscheidungen melden

Widerspricht die Ausgabe einer Entscheidung, das offen sagen statt sie still zu übergehen:

> _Widerspricht Entscheidung 013 (neue Mechaniken nur in Rust), aber neu zu öffnen, weil …_
