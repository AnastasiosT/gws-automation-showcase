/**
 * Alle Einstellungen: Trainer, Preise, Texte, Ferien, Kasse.
 * Nach Änderungen speichern bzw. "clasp push" und bei den Links eine Neue Version bereitstellen.
 */

const CONFIG = {
  verein: 'Beispielverein e.V. Tischtennis',
  signatur: 'Max Mustermann',   // Name unter allen Mails
  eigeneDomains: ['example.org'],   // Adressen des Vereins, die beim Einlesen von Formularen ignoriert werden
  betreffPraefix: 'Beispielverein: ',    // steht vor jedem Betreff
  antwortAn: 'jugendleiter@example.org',      // Antworten der Eltern landen hier
  infoAn: 'jugendleiter@example.org',         // Info bei neuer Anmeldung, '' = aus
  datenschutz: 'https://example.org/datenschutz/',
  website: 'https://example.org',
  adresse: 'Sporthalle Musterstadt, Musterstraße 1, 12345 Musterstadt',
  maps: 'https://www.google.com/maps/search/?api=1&query=Sporthalle+Musterstadt',
  probetrainings: 5,
  // Schlüssel = Wochentag (1 = Montag ... 7 = Sonntag)
  zeiten: {
    1: 'Montag, 16:00 bis 17:30 Uhr',
    2: 'Dienstag, 17:30 bis 18:30 Uhr',
    4: 'Donnerstag, 17:30 bis 18:30 Uhr',
  },
  mitbringen: [
    'Sportschuhe für die Halle',
    'Wasserflasche',
    'Handtuch',
    'Kurze Sportsachen (bitte nichts Weißes, sonst sieht man den weißen Ball schlecht)',
  ],
  schlaegerTitel: 'Bitte noch keinen Schläger kaufen!',
  schlaeger: 'Günstige Anfängerschläger und Sets aus dem Laden oder Internet sind oft keine gute Wahl zum Lernen. ' +
    'Sprecht uns vorher an: Wir beraten euch und verkaufen gute Schläger, die zu Anfängern passen.',
  puenktlich: 'Bitte seid pünktlich zum Trainingsbeginn am Treffpunkt. ' +
    'Wir müssen die Kinder dort abholen und in die Halle reinlassen. Wer zu spät kommt, steht vor verschlossener Tür.',
  anfahrt: 'Mit der S-Bahn bis Musterstadt Bahnhof, von dort ca. 10 Minuten zu Fuß.',
  // Kein Training: Schulferien Baden-Württemberg, jeweils erster und letzter Tag. Bitte ab Sommer 2028 ergänzen.
  ferien: [
    { name: 'Weihnachtsferien', von: '2026-12-23', bis: '2027-01-09',
      gruss: 'Wir wünschen euch frohe Weihnachten und einen guten Start ins neue Jahr!' },
    // Fasching legt jede Schule selbst fest. Falls ihr dann pausiert, die zwei // entfernen und Datum prüfen:
    // { name: 'Faschingsferien', von: '2027-02-08', bis: '2027-02-12' },
    { name: 'Osterferien', von: '2027-03-25', bis: '2027-04-03' },
    { name: 'Pfingstferien', von: '2027-05-18', bis: '2027-05-29' },
    { name: 'Sommerferien', von: '2027-07-29', bis: '2027-09-11' },
    { name: 'Herbstferien', von: '2027-11-02', bis: '2027-11-06' },
    { name: 'Weihnachtsferien', von: '2027-12-23', bis: '2028-01-08',
      gruss: 'Wir wünschen euch frohe Weihnachten und einen guten Start ins neue Jahr!' },
    { name: 'Osterferien', von: '2028-04-13', bis: '2028-04-22' },
    { name: 'Pfingstferien', von: '2028-06-06', bis: '2028-06-17' },
    { name: 'Sommerferien', von: '2028-07-27', bis: '2028-09-09' },
  ],
  // Feiertage außerhalb der Ferien, die auf einen Trainingstag fallen
  feiertage: ['2027-05-06', '2027-05-17', '2027-11-01', '2028-05-01', '2028-05-25', '2028-06-05'],
  // 7 Tage vor den Ferien liegt automatisch ein Gmail-Entwurf an diese Gruppen bereit (BCC)
  ferienMailAn: ['Label: Alli Jugend', 'Alle Anmeldungen'],
  // Stehen bei Ferienmails automatisch im CC und kommen in der App über "Trainer ins CC" dazu. Für alle sichtbar.
  // Zeile löschen = Person dauerhaft raus.
  ferienCc: [
    { name: 'Max Mustermann', mail: 'max@example.org' },
    { name: 'Trainerin A', mail: 'trainerin.a@example.org' },
    { name: 'Trainer B', mail: 'trainer.b@example.org' },
  ],
  // Dürfen sich in der Trainer-Ansicht anmelden (Code per E-Mail). senden: true = darf auch Infos verschicken.
  // beitrag: true = Tab "Zusatzbeitrag" sehen, bezahlt ja/nein ändern und als CSV laden (mit E-Mail-Adressen).
  // anmeldungen: false = sieht die Anmeldungen NICHT, z. B. für die Kasse.
  // hochladen: false = darf KEINE Formulare hochladen. Ohne den Eintrag dürfen es alle, die Anmeldungen sehen.
  // adressen: true = sieht zusätzlich die E-Mail-Adressen der Eltern. Ohne den Eintrag nur die Namen.
  // mitglieder: true = Tab "Mitglieder": Namen und Labels sehen und das Schläger-Formular schicken (fester Text).
  // Nach Änderungen die Trainer-Bereitstellung mit "Neue Version" aktualisieren.
  trainerLogin: [
    { name: 'Trainerin A', mail: 'trainerin.a@example.org', senden: true, mitglieder: true },
    { name: 'Trainer B', mail: 'trainer.b@example.org', senden: false, mitglieder: false },
    { name: 'Max', mail: 'max@example.org', senden: true, adressen: true, beitrag: true, mitglieder: false },
    // Kasse: Adresse eintragen und die zwei // am Zeilenanfang entfernen
    // { name: 'Kasse', mail: 'kasse@example.org', senden: false, anmeldungen: false, beitrag: true, mitglieder: false },
  ],
  // Zusatzbeitrag: wer zahlen muss (Label in Google Kontakte) und für welchen Zeitraum.
  // Neuer Zeitraum = neues Blatt, alle stehen wieder auf "nein", das alte Blatt bleibt erhalten.
  beitragLabel: 'Alli Jugend',
  beitragZeitraum: '2026/27',
  // Neue Kinder bekommen in Google Kontakte dieses Label, als Mitglied wechseln sie zu "beitragLabel".
  probeLabel: 'Probetraining',
  // Ordner in Google Drive für eingescannte Formulare
  ordnerName: 'Tischtennis Anmeldungen',
  // Beitrittserklärungen gehen aus der App auf Knopfdruck hierhin. {namen} trägst du in der App ein.
  geschaeftsstelle: {
    mail: 'geschaeftsstelle@example.org',
    betreff: 'Beitrittserklärung Tischtennis: {namen}',
    text: 'Hallo zusammen,\n\nim Anhang findet ihr die Beitrittserklärung für {namen} (Tischtennis Jugend).\n\n' +
      'Könnt ihr mir bitte kurz Bescheid geben, wenn die Anmeldung erledigt ist? Falls etwas fehlt, frage ich gerne bei der Familie nach.\n\n' +
      'Vielen Dank und sportliche Grüße\nMax Mustermann\nJugendleiter Tischtennis',
  },
  // Diese Labels kannst du in der App pro Kind an- und ausschalten
  labelAuswahl: ['Probetraining', 'Alli Jugend', 'Montagstraining', 'Mädchen_U19', 'U15-1', 'U15-2', 'U19-1', 'U19-2'],
  // NUR an diese Gruppen dürfen Trainer mit senden: true schreiben. Freie Adressen sind nie möglich.
  // Labels müssen genau so heißen wie in Google Kontakte. Neue Labels hier ergänzen, sonst sehen Trainer sie nicht.
  trainerSendenAn: [
    'Alle Anmeldungen', 'Montag', 'Dienstag', 'Donnerstag',
    'Label: Alli Jugend', 'Label: Alli Trainer', 'Label: Montagstraining', 'Label: Mädchen_U19',
    'Label: U15-1', 'Label: U15-2', 'Label: U19-1', 'Label: U19-2',
  ],
  trainerMailsProTag: 3,   // pro Person
  trainerDateienProTag: 10,   // pro Person
  trainerSchlaegerProTag: 10,   // Schläger-Mails pro Person
  trainerAbmeldenNachStunden: 720,   // so lange bleiben Trainer angemeldet: 12 = halber Tag, 168 = eine Woche, 720 = 30 Tage
  // Vorlagen in der Web-App. Alles in [eckigen Klammern] muss vor dem Senden ersetzt werden.
  vorlagen: [
    { name: 'Training fällt aus', betreff: 'Training am [Datum] fällt aus',
      text: 'Hallo zusammen,\n\nam [Datum] fällt das Training leider aus.\n\nBeim nächsten Termin geht es normal weiter.\n\nSportliche Grüße\nMax Mustermann' },
    { name: 'Halle zu', betreff: 'Halle am [Datum] geschlossen',
      text: 'Hallo zusammen,\n\ndie Halle ist am [Datum] geschlossen, deshalb findet kein Training statt.\n\nSportliche Grüße\nMax Mustermann' },
    { name: 'Ferien', ferien: true },   // Text und Daten kommen automatisch aus "ferien"
    { name: 'Schläger', betreff: 'Schläger bestellen',   // {link} = Schläger-Formular
      text: 'Hallo zusammen,\n\nbraucht euer Kind einen eigenen Schläger? Über dieses Formular könnt ihr einen bei uns bestellen: {link}\n\n' +
        'Bitte pro Kind ein Formular ausfüllen. Wenn ihr unsicher seid, welcher Schläger passt, antwortet einfach auf diese Mail.\n\nSportliche Grüße\nMax Mustermann' },
  ],
  // Schläger-Formular. Nach Änderungen hier "schlaegerEinrichten" noch einmal ausführen, der Link bleibt gleich.
  kauf: {
    angebote: [
      { name: 'Anfängerschläger (20 €)', text: 'Günstigste Variante, hält ca. 1 Jahr. Unsere Empfehlung für Neueinsteiger, auch gut für kleine Hände.' },
      { name: 'Guter Schläger (ca. 40 bis 60 €)', text: 'Sehr gute Eigenschaften und lange Lebensdauer, die Beläge lassen sich einzeln austauschen. Unsere Empfehlung für Kinder, die schon 1 Jahr dabei sind.' },
      { name: 'Optimaler Schläger (ab 60 €)', text: 'Sehr gute Spieleigenschaften. Wir stellen ihn individuell für dein Kind zusammen, sprich uns gerne vorher an.' },
    ],
    zubehoer: ['Belagreiniger und Schwamm (ca. 7 €)'],
    hinweis: 'Alle Schläger sind fertig montiert, mit Holz und zwei Belägen. Die Preise hängen von unserem Mengenrabatt ab. Steht beim Preis ein "ca." oder "ab", nennen wir euch vor dem Bezahlen den genauen Betrag.',
    ablauf: 'Bitte gebt das Geld passend in einem Umschlag mit dem Namen des Kindes im Training ab. Wir bestellen, sobald das Geld da ist, und geben den Schläger im Training aus.',
  },
  // So viele Wochen nach dem ersten Training fragt dich eine Mail, ob das Kind angemeldet ist und einen Schläger braucht. 0 = aus
  nachfrage: {
    nachWochen: 3,
    // Dein eigener App-Link (endet auf /exec) für den Knopf in dieser Mail. Leer = die App merkt ihn sich beim Öffnen.
    appLink: '',
    // Mail an die Eltern: Anfang + gewählte Teile + Ende. {name} = Vorname, {link} = Schläger-Formular
    betreff: 'Wie geht es für {name} im Tischtennis weiter?',
    betreffSchlaeger: 'Schläger für {name}',
    anfang: 'Hallo zusammen,\n\nschön, dass {name} bei uns Tischtennis spielt!',
    mitglied: 'Wenn {name} weiter bei uns trainieren möchte, ist der nächste Schritt die Mitgliedschaft im Verein. Anmelden könnt ihr euch hier: ' +
      'https://example.org/mitglied-werden/\nBitte pro Kind ein Formular ausfüllen. Falls ihr das schon erledigt habt, gebt mir bitte kurz Bescheid.',
    schlaeger: 'Braucht {name} einen eigenen Schläger? Über dieses Formular könnt ihr einen bei uns bestellen: {link}\nBitte kauft keinen günstigen Schläger im Laden, wir beraten euch gerne.',
    ende: 'Bei Fragen antwortet einfach auf diese Mail.\n\nSportliche Grüße\nMax Mustermann',
  },
  // Entwurf nach dem letzten Probetraining, {name} wird durch den Vornamen ersetzt
  mitglied: {
    betreff: 'Wie geht es für {name} im Tischtennis weiter?',
    text: 'Hallo zusammen,\n\n{name} hat jetzt alle Probetrainings mitgemacht. Wir hoffen, es hat Spaß gemacht!\n\n' +
      'Wenn {name} weiter bei uns trainieren möchte, ist der nächste Schritt die Mitgliedschaft im Verein. ' +
      'Anmelden könnt ihr euch hier: https://example.org/mitglied-werden/\n\n' +
      'Gebt mir bitte kurz Bescheid, wie ihr euch entscheidet. Bei Fragen antwortet einfach auf diese Mail.\n\nSportliche Grüße\nMax Mustermann',
  },
};
