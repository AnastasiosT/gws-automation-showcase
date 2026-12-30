# Anmeldung Anfängertraining (Showcase)

Google Apps Script für Probetraining, Mitglieder, Schläger und Trainer eines Sportvereins.
Alle Daten in dieser Version sind Beispieldaten.

| Datei | Inhalt |
|---|---|
| `Einstellungen.js` | Trainer, Preise, Texte, Ferien, Kasse |
| `Code.js` | Logik |
| `Seite.html` | App für den Jugendleiter |
| `Trainer.html` | Ansicht für den Trainer-Link |
| `Zusatzbeitrag.html` | Tab Zusatzbeitrag, steckt in beiden Seiten |
| `Bilder.js` | Karten für Formular und Mail |

## Hochladen

```
clasp push
```

Danach im Editor unter **Bereitstellen > Bereitstellungen verwalten** bei beiden Links eine **Neue Version** wählen.
Nicht `clasp deploy` benutzen: Die beiden Links haben unterschiedliche Zugriffsrechte.
