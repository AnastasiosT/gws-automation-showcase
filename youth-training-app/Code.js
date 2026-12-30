/**
 * Anmeldung Anfängertraining für einen Sportverein (Showcase-Version mit Beispieldaten)
 *
 * Einstellungen.js     Trainer, Preise, Texte, Ferien, Kasse
 * Code.js              die ganze Logik (diese Datei)
 * Seite.html           deine App
 * Trainer.html         Ansicht für den Trainer-Link
 * Zusatzbeitrag.html   Tab Zusatzbeitrag, steckt in beiden Seiten
 * Bilder.js            die beiden Karten
 *
 * Neu aufsetzen: Funktion "einrichten" ausführen. Links zu Formular und Tabelle stehen im Ausführungsprotokoll.
 */

// Fragetitel. Danach sucht das Script die Spalten, also hier und im Formular immer gleich halten.
const F = {
  vorname: 'Vorname',
  nachname: 'Nachname',
  geburt: 'Geburtsdatum',
  erfahrung: 'Vorerfahrung im Tischtennis',
  tage: 'An welchen Tagen möchtest du kommen?',
  start: 'Dein erstes Probetraining',
  mail: 'E-Mail-Adresse',
  handy: 'Handynummer eines Elternteils',
  ok: 'Einverständnis',
};

function einrichten() {
  schutz_();
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('formId')) {
    throw new Error('Formular gibt es schon. Für ein neues zuerst "zuruecksetzen" ausführen.');
  }
  const c = CONFIG;
  const form = FormApp.create('Anmeldung Anfängertraining: ' + c.verein);
  form.setDescription(
    'Schön, dass du Tischtennis ausprobieren möchtest! Du kannst bis zu ' + c.probetrainings +
    ' Mal zum Probetraining kommen. Bitte pro Kind ein Formular ausfüllen.\n\n' +
    'TRAININGSZEITEN\n' + liste_(Object.values(c.zeiten)) + '\n\n' +
    'MITBRINGEN\n' + liste_(c.mitbringen));

  form.addTextItem().setTitle(F.vorname).setRequired(true);
  form.addTextItem().setTitle(F.nachname).setRequired(true);
  form.addDateItem().setTitle(F.geburt).setIncludesYear(true).setRequired(true);
  form.addMultipleChoiceItem().setTitle(F.erfahrung).setRequired(true).setChoiceValues([
    'Keine, ich fange ganz neu an',
    'Freizeit (Schulhof, Keller, Freibad)',
    'Schul-AG oder Schnupperkurs',
    'Schon im Verein gespielt',
  ]);
  form.addCheckboxItem().setTitle(F.tage).setRequired(true).setChoiceValues(Object.values(c.zeiten));
  startFrage_(form);
  form.addTextItem().setTitle(F.mail).setHelpText('Hierhin schicken wir die Bestätigung mit Treffpunkt und Packliste.')
    .setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextIsEmail()
      .setHelpText('Bitte eine gültige E-Mail-Adresse eingeben.').build());
  form.addTextItem().setTitle(F.handy).setHelpText('Freiwillig, für kurzfristige Absagen oder falls etwas ist.');

  form.addSectionHeaderItem().setTitle('Treffpunkt und Anfahrt')
    .setHelpText(c.adresse + '\n' + c.maps + '\n\n' + c.anfahrt + '\n\nWICHTIG: ' + c.puenktlich);
  form.addImageItem().setTitle('Fußweg vom Bahnhof zum Treffpunkt').setImage(bild_('karte1')).setWidth(600);
  form.addImageItem().setTitle('Treffpunkt im Detail').setImage(bild_('karte2')).setWidth(700);

  form.addCheckboxItem().setTitle(F.ok).setRequired(true)
    .setHelpText('Datenschutzhinweise: ' + c.datenschutz)
    .setChoiceValues(['Ich bin volljährig bzw. erziehungsberechtigt und einverstanden, dass die Angaben zur ' +
      'Organisation des Probetrainings gespeichert und per E-Mail genutzt werden. Das kann ich jederzeit widerrufen.']);

  schlaegerHinweis_(form);

  form.setConfirmationMessage('Danke für die Anmeldung! Die Bestätigung mit Treffpunkt und Packliste kommt gleich ' +
    'per E-Mail. Falls nicht, bitte im Spam-Ordner nachsehen.');

  const ss = SpreadsheetApp.create('Anfängertraining Anmeldungen');
  ss.setSpreadsheetLocale('de_DE');
  ss.setSpreadsheetTimeZone('Europe/Berlin');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  form.setPublished(true);
  ScriptApp.newTrigger('beiAnmeldung').forSpreadsheet(ss).onFormSubmit().create();
  props.setProperty('formId', form.getId());
  infoTab_(ss);
  taeglichStarten_();

  console.log('Formular (für die Website): ' + form.getPublishedUrl());
  console.log('Formular bearbeiten:        ' + form.getEditUrl());
  console.log('Tabelle mit Anmeldungen:    ' + ss.getUrl());
}

/** Nur nötig, wenn das Formular schon existiert: ergänzt dort den Schläger-Hinweis. */
function schlaegerHinweisErgaenzen() {
  schutz_();
  const id = PropertiesService.getScriptProperties().getProperty('formId');
  if (!id) throw new Error('Noch kein Formular da. Bitte "einrichten" ausführen, der Hinweis ist dort schon dabei.');
  schlaegerHinweis_(FormApp.openById(id));
  console.log('Fertig, der Hinweis steht jetzt oben im Formular.');
}

/** Nur nötig, wenn das Formular schon existiert: übernimmt geänderte Texte. Kann beliebig oft laufen. */
function formularTexteAktualisieren() {
  schutz_();
  const id = PropertiesService.getScriptProperties().getProperty('formId');
  if (!id) throw new Error('Noch kein Formular da. Bitte "einrichten" ausführen, die Texte sind dort schon aktuell.');
  const form = FormApp.openById(id);
  const frage = form.getItems(FormApp.ItemType.TEXT).find(i => i.getTitle().startsWith(F.mail));
  if (!frage) throw new Error('Die Frage "' + F.mail + '" wurde im Formular nicht gefunden.');
  frage.setTitle(F.mail);
  form.setDescription(form.getDescription().replace(
    'Bitte pro Person ein Formular ausfüllen, bei Kindern durch die Eltern.', 'Bitte pro Kind ein Formular ausfüllen.'));
  console.log('Fertig, die Texte im Formular sind aktuell.');
}

// ---------- Ferien: Termine im Formular und Entwurf für die Ferienmail ----------

const START_ALT = 'Datum des ersten Probetrainings';   // früheres, freies Datumsfeld

function istDatum_(v) { return Object.prototype.toString.call(v) === '[object Date]'; }
function iso_(d) { return Utilities.formatDate(d, 'Europe/Berlin', 'yyyy-MM-dd'); }
function tag_(iso, plus) { return new Date(new Date(iso + 'T12:00:00Z').getTime() + (plus || 0) * 86400000); }
function wochentag_(iso) { return Utilities.formatDate(tag_(iso), 'Europe/Berlin', 'u'); }
function frei_(iso) {
  return CONFIG.ferien.some(f => f.von <= iso && iso <= f.bis) || CONFIG.feiertage.includes(iso);
}
function termin_(iso) { return CONFIG.zeiten[wochentag_(iso)].replace(',', ', ' + datum_(tag_(iso)) + ','); }

/** Die nächsten Trainingstermine nach dem Tag "ab", ohne Ferien und Feiertage. */
function termine_(anzahl, ab) {
  const start = ab || iso_(new Date());
  const liste = [];
  for (let i = 1; i <= 120 && liste.length < anzahl; i++) {
    const iso = iso_(tag_(start, i));
    if (CONFIG.zeiten[wochentag_(iso)] && !frei_(iso)) liste.push(termin_(iso));
  }
  return liste;
}

/** Legt die Auswahlliste mit den Terminen an oder aktualisiert sie. Ein altes Datumsfeld wird ersetzt. */
function startFrage_(form) {
  let frage = form.getItems(FormApp.ItemType.LIST).find(i => i.getTitle() === F.start);
  if (frage) {
    frage = frage.asListItem();
  } else {
    frage = form.addListItem().setTitle(F.start).setRequired(true)
      .setHelpText('In den Schulferien (Baden-Württemberg) und an Feiertagen ist kein Training.');
    const alt = form.getItems(FormApp.ItemType.DATE).find(i => i.getTitle() === START_ALT);
    if (alt) {
      form.moveItem(frage.getIndex(), alt.getIndex());
      form.deleteItem(alt);
    }
  }
  frage.setChoiceValues(termine_(12));
}

/** Nur nötig, wenn das Formular schon existiert: Ferien einbauen und Texte aktualisieren. Kann beliebig oft laufen. */
function ferienErgaenzen() {
  schutz_();
  formularTexteAktualisieren();
  taeglichStarten_();
  taeglich();
  console.log('Nächste Termine im Formular: ' + termine_(3).join(' | '));
}

function taeglichStarten_() {
  ScriptApp.getProjectTriggers().filter(x => x.getHandlerFunction() === 'taeglich').forEach(x => ScriptApp.deleteTrigger(x));
  ScriptApp.newTrigger('taeglich').timeBased().everyDays(1).atHour(4).create();
}

/** Läuft jede Nacht: Termine im Formular nachziehen und rechtzeitig den Ferienentwurf anlegen. */
function taeglich(e) {
  // Nur der echte Nacht-Trigger oder du selbst, nicht über den öffentlichen Link
  if (!nurIch_() && !(e && ScriptApp.getProjectTriggers().some(t => t.getUniqueId() === String(e.triggerUid)))) throw new Error('Kein Zugriff.');
  const props = PropertiesService.getScriptProperties();
  startFrage_(FormApp.openById(props.getProperty('formId')));
  // Zusatzbeitrag mit dem Kontakte-Label abgleichen. Ein Fehler hier soll den Rest nicht aufhalten.
  if (props.getProperty('beitragId')) {
    try { beitragDaten_(); } catch (err) { console.error('Zusatzbeitrag nicht abgeglichen: ' + err.message); }
  }

  try { nachfragen_(); } catch (err) { console.error('Nachfrage ging nicht: ' + err.message); }

  const heute = iso_(new Date());
  const f = CONFIG.ferien.find(x => x.bis > heute && x.von <= iso_(tag_(heute, 7)));
  if (!f || props.getProperty('ferienmail') === f.von) return;
  ferienEntwurf_(f);
}

/** Legt den Entwurf für die laufenden oder nächsten Ferien sofort neu an, z. B. nach Änderungen in CONFIG. */
function ferienEntwurfNeu() {
  schutz_();
  const f = CONFIG.ferien.find(x => x.bis > iso_(new Date()));
  if (!f) throw new Error('Keine Ferien mehr in CONFIG eingetragen.');
  ferienEntwurf_(f);
}

function ferienEntwurf_(f) {
  const erlaubt = gruppen_();
  const v = ferienVorlage_(f);
  const cc = v.cc.map(p => p.mail);
  const klein = cc.map(m => m.toLowerCase());
  const an = empfaenger_(tabelle_(), CONFIG.ferienMailAn.filter(g => erlaubt.includes(g))).an.filter(m => !klein.includes(m));
  if (!an.length) {
    console.log('Kein Entwurf angelegt: keine Empfänger gefunden.');
    return;
  }
  entwurf_(v.betreff, v.text, an, { cc });
  PropertiesService.getScriptProperties().setProperty('ferienmail', f.von);
  console.log('Gmail-Entwurf für die ' + f.name + ' angelegt: ' + an.length + ' im BCC, ' + cc.length + ' im CC.');
}

/** Fertige Mail für die laufenden oder nächsten Ferien. */
function vorlage_(v) {
  if (v.ferien) return ferienVorlage_();
  if (!v.text.includes('{link}')) return v;
  const link = schlaegerLink_();   // ohne Formular keine Vorlage
  return link ? { ...v, text: v.text.split('{link}').join(link) } : null;
}

function ferienVorlage_(f) {
  const heute = iso_(new Date());
  f = f || CONFIG.ferien.find(x => x.bis > heute);
  if (!f) return null;
  const zeitraum = datum_(tag_(f.von)) + ' bis ' + datum_(tag_(f.bis));
  const weiter = termine_(1, f.bis)[0].split(',').slice(0, 2).join(',');
  return {
    name: 'Ferien',
    cc: CONFIG.ferienCc,
    betreff: 'Kein Training in den ' + f.name + ' (' + zeitraum + ')',
    text: 'Hallo zusammen,\n\nin den ' + f.name + ' vom ' + zeitraum + ' findet kein Jugend- und Anfängertraining statt.\n\n' +
      'Weiter geht es ab ' + weiter + ', zu den gewohnten Zeiten.\n\n' +
      (f.gruss || 'Wir wünschen euch schöne Ferien!') + '\n\nSportliche Grüße\n' + CONFIG.signatur,
  };
}

/** Setzt den Hinweis ganz nach oben. Gibt es ihn schon, wird nur der Text aktualisiert. */
function schlaegerHinweis_(form) {
  const alt = form.getItems(FormApp.ItemType.SECTION_HEADER).find(i => i.getTitle() === CONFIG.schlaegerTitel);
  if (alt) {
    alt.setHelpText(CONFIG.schlaeger);
    return;
  }
  const neu = form.addSectionHeaderItem().setTitle(CONFIG.schlaegerTitel).setHelpText(CONFIG.schlaeger);
  form.moveItem(neu.getIndex(), 0);
}

/** Läuft automatisch bei jeder Anmeldung. */
function beiAnmeldung(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = e.range.getSheet();
    const zeile = e.range.getRow();
    const kopf = spalten_(sheet);
    sheet.getRange(zeile, kopf.indexOf('Probe 1') + 1, 1, CONFIG.probetrainings).insertCheckboxes();
    sheet.getRange(zeile, kopf.indexOf('Infos') + 1).insertCheckboxes().setValue(true);

    const werte = sheet.getRange(zeile, 1, 1, kopf.length).getValues()[0];
    const w = {};
    Object.keys(F).forEach(k => { w[k] = werte[kopf.indexOf(F[k])]; });
    w.start = w.start || werte[kopf.indexOf(START_ALT)];

    const status = sheet.getRange(zeile, kopf.indexOf('Mail') + 1);
    try {
      bestaetigung_(w);
      status.setValue('gesendet');
    } catch (err) {
      status.setValue('FEHLER: ' + err.message);
    }
    // Jede Anmeldung wird gleich ein Google-Kontakt. Klappt das nicht, geht es später in der App von Hand.
    let kontakt = 'Kontakt: ';
    try {
      const k = kontaktAusAnmeldung_(w);
      sheet.getRange(zeile, kopf.indexOf('Kontakt-ID') + 1).setValue(k.id);
      kontakt += (k.neu ? 'neu angelegt' : 'gab es schon') + '\n' + kontaktLink_(k.id);
    } catch (err) {
      kontakt += 'nicht angelegt (' + err.message + '). Bitte in der App nachholen.';
    }
    if (CONFIG.infoAn) {
      let doppelt = false;
      try {
        doppelt = sheet.getDataRange().getValues().some((z, n) => n > 0 && n + 1 !== zeile && z[0] &&
          gleichesKind_({ vorname: z[kopf.indexOf(F.vorname)], nachname: z[kopf.indexOf(F.nachname)], mail: z[kopf.indexOf(F.mail)] }, w));
      } catch (err) { console.log('Prüfung auf doppelte Anmeldung ging nicht: ' + err.message); }
      MailApp.sendEmail(CONFIG.infoAn, betreff_((doppelt ? 'Doppelte' : 'Neue') + ' Anmeldung Anfängertraining: ' + w.vorname + ' ' + w.nachname),
        (doppelt ? 'Achtung: Dieses Kind war schon angemeldet (gleicher Vorname, gleiche E-Mail). Die überzählige Anmeldung kannst du in der App löschen.\n\n' : '') + 'Erstes Training: ' + (istDatum_(w.start) ? datum_(w.start) : w.start) + '\nTage: ' + w.tage + '\nVorerfahrung: ' + w.erfahrung + '\n' + kontakt +
        '\n\nTabelle: ' + sheet.getParent().getUrl());
    }
  } finally {
    lock.releaseLock();
  }
}

/** Erkennt die Mailspalte auch, wenn in der Tabelle noch der alte, längere Fragetitel steht. */
function kopf_(zeile) { return zeile.map(h => String(h).startsWith(F.mail) ? F.mail : h); }

/** Legt fehlende Zusatzspalten an: Mailstatus, Häkchen pro Probetraining, Infos ja/nein, Google-Kontakt. */
function spalten_(sheet) {
  let kopf = kopf_(sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]);
  const soll = ['Mail'];
  for (let i = 1; i <= CONFIG.probetrainings; i++) soll.push('Probe ' + i);
  soll.push('Infos', 'Kontakt-ID', 'Nachfrage', 'Schläger-Mail', 'Anmelde-Mail');
  const neu = soll.filter(x => !kopf.includes(x));
  if (neu.length) {
    sheet.getRange(1, kopf.length + 1, 1, neu.length).setValues([neu]);
    sheet.setFrozenRows(1);
    kopf = kopf.concat(neu);
  }
  return kopf;
}

// ---------- Trainingsinfos per Mail, gesteuert über den Tab "Trainingsinfo" ----------

const INFO_TAB = 'Trainingsinfo';
const ALLE = 'Alle Anmeldungen';
const BCC_MAX = 45;   // Google erlaubt höchstens 50 Empfänger pro Mail

/** Nur nötig, wenn das Formular schon existiert: ergänzt den Tab "Trainingsinfo" in der Tabelle. */
function trainingsinfoErgaenzen() {
  schutz_();
  const id = PropertiesService.getScriptProperties().getProperty('formId');
  if (!id) throw new Error('Noch kein Formular da. Bitte "einrichten" ausführen, der Tab ist dort schon dabei.');
  const ss = tabelle_();
  const sheet = antworten_(ss);
  const kopf = spalten_(sheet);
  const anzahl = sheet.getLastRow() - 1;
  if (anzahl > 0) {
    // Bisherige Anmeldungen auf "Infos: ja" setzen, vorhandene Häkchen bleiben wie sie sind
    const spalte = sheet.getRange(2, kopf.indexOf('Infos') + 1, anzahl, 1);
    const werte = spalte.getValues().map(z => [z[0] !== false]);
    spalte.insertCheckboxes().setValues(werte);
  }
  infoTab_(ss);
  console.log('Fertig, der Tab "' + INFO_TAB + '" ist da: ' + ss.getUrl());
}

function infoTab_(ss) {
  if (!ss.getSheetByName(INFO_TAB)) {
    const t = ss.insertSheet(INFO_TAB);
    t.getRange('A1').setValue('Trainingsinfo verschicken').setFontWeight('bold').setFontSize(14);
    t.getRange('A3:A5').setValues([['Betreff'], ['Text'], ['An']]).setFontWeight('bold');
    t.getRange('A7:A8').setValues([['1. Test an mich'], ['2. Jetzt an alle senden']]).setFontWeight('bold');
    t.getRange('A10:A11').setValues([['Status'], ['Empfänger']]).setFontWeight('bold');
    t.getRange('A13:D13').setValues([['Verschickt am', 'Betreff', 'An', 'Anzahl']]).setFontWeight('bold');
    t.getRange('B3:B4').setNumberFormat('@').setBackground('#fff8e1').setWrap(true);
    t.getRange('B7:B8').insertCheckboxes().setHorizontalAlignment('left');
    t.getRange('B10:B11').setWrap(true);
    t.getRange('A1:D13').setVerticalAlignment('top');
    t.setColumnWidth(1, 190).setColumnWidth(2, 520).setRowHeight(4, 220);
  }
  // Auswahllisten bei jedem Lauf neu, damit neue Labels dazukommen
  const t = ss.getSheetByName(INFO_TAB);
  t.getRange('A6').setValue('Zusätzlich an (optional)').setFontWeight('bold');
  t.getRange('B5:B6').setBackground('#fff8e1').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(gruppen_(), true).setAllowInvalid(false).build());
  // Erst nach der neuen Auswahlliste setzen, sonst blockt die alte Liste den Wert
  if (['', 'Alle'].includes(t.getRange('B5').getValue())) t.getRange('B5').setValue(ALLE);
  if (!kontakteAn_()) console.log('Hinweis: Kontakte-Labels fehlen noch. Links bei "Dienste" auf + klicken, ' +
    '"People API" hinzufügen und "trainingsinfoErgaenzen" nochmal ausführen.');
  ScriptApp.getProjectTriggers().filter(x => x.getHandlerFunction() === 'beiBearbeitung')
    .forEach(x => ScriptApp.deleteTrigger(x));
  ScriptApp.newTrigger('beiBearbeitung').forSpreadsheet(ss).onEdit().create();
}

/** Läuft automatisch bei Änderungen in der Tabelle und reagiert nur auf die zwei Häkchen im Info-Tab. */
function beiBearbeitung(e) {
  const t = e.range.getSheet();
  const zelle = e.range.getA1Notation();
  if (t.getName() !== INFO_TAB || !['B7', 'B8'].includes(zelle) || e.range.getValue() !== true) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    t.getRange('B10').setValue('läuft ...');
    t.getRange('B10').setValue(infoSenden_(t, zelle === 'B7'));
  } catch (err) {
    t.getRange('B10').setValue('FEHLER: ' + err.message);
  } finally {
    e.range.setValue(false);
    lock.releaseLock();
  }
}

function infoSenden_(t, test) {
  const props = PropertiesService.getScriptProperties();
  const [betreff, text, gruppe1, gruppe2] = t.getRange('B3:B6').getValues().map(z => String(z[0]).trim());
  const gruppen = [gruppe1, gruppe2].filter(String);
  const fehler = pruefeInfo_(betreff, text, gruppen);
  if (fehler) return fehler;

  const liste = empfaenger_(t.getParent(), gruppen);
  t.getRange('B11').setValue(liste.an.join(', '));
  const stand = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    [betreff, text, gruppen.join(' + ')].join('\n'), Utilities.Charset.UTF_8));
  if (test) {
    const antwort = testen_(betreff, text, liste);
    props.setProperty('getestet', stand);
    return antwort;
  }
  if (props.getProperty('getestet') !== stand) return 'Nicht gesendet. Bitte zuerst den Test machen (auch nach jeder Änderung).';
  const erg = versenden_(t.getParent(), betreff, text, gruppen, liste.an);
  if (erg.ok) props.deleteProperty('getestet');   // verhindert doppelten Versand
  return erg.text;
}

function pruefeInfo_(betreff, text, gruppen) {
  if (!betreff || !text) return 'Bitte zuerst Betreff und Text ausfüllen.';
  const erlaubt = gruppen_();
  if (!gruppen.length || gruppen.some(g => !erlaubt.includes(g))) return 'Bitte bei "An" eine Gruppe auswählen.';
  return '';
}

/** Testmail nur an uns. Die BCC-Liste steht ausschließlich im Test, nie in der echten Mail. */
function testen_(betreff, text, liste) {
  infoMail_([], '[TEST] ' + betreff_(betreff), text + '\n\n--- Nur im Test sichtbar ---\nEmpfänger im BCC (' + liste.an.length + '):\n' +
    liste.an.join('\n') + (liste.cc && liste.cc.length ? '\n\nIm CC (für alle sichtbar):\n' + liste.cc.join('\n') : '') +
    (liste.ohne.length ? '\n\nKontakte ohne E-Mail: ' + liste.ohne.join(', ') : ''));
  return 'Test ging an ' + CONFIG.antwortAn + '. Beim echten Versand: ' + liste.an.length + ' Empfänger.' +
    (liste.ohne.length ? ' ACHTUNG, Kontakte ohne E-Mail: ' + liste.ohne.join(', ') : '');
}

function versenden_(ss, betreff, text, gruppen, an, cc = [], von) {
  const proMail = Math.min(BCC_MAX, 49 - cc.length);
  const gruppe = gruppen.join(' + ');
  if (!an.length && !cc.length) return { ok: false, text: 'Keine Empfänger für "' + gruppe + '".' };
  const frei = MailApp.getRemainingDailyQuota();
  const noetig = an.length + cc.length + Math.max(1, Math.ceil(an.length / proMail));   // pro Mail zählt auch die Kopie an uns
  if (frei < noetig) {
    return { ok: false, text: 'Nicht gesendet: Google erlaubt heute nur noch ' + frei + ' Empfänger, nötig sind ' + noetig + '.' };
  }
  const fehler = [];
  for (let i = 0; i === 0 || i < an.length; i += proMail) {   // mindestens eine Mail, auch wenn nur CC gewählt ist
    const block = an.slice(i, i + proMail);
    try { infoMail_(block, betreff_(betreff), text, i ? [] : cc, von); } catch (err) { fehler.push(...block, ...(i ? [] : cc)); }
  }
  const ok = an.length + cc.length - fehler.length;
  const t = ss.getSheetByName(INFO_TAB);
  if (t && ok) {
    // Führendes = + - @ entschärfen, sonst würde ein Betreff in der Tabelle als Formel ausgeführt
    const sicher = x => /^[=+\-@']/.test(x) ? "'" + x : x;
    try { t.appendRow([new Date(), sicher(betreff), gruppe + (von ? ' (von ' + von.name + ')' : ''), ok]); } catch (err) { console.log(err.message); }
  }
  return { ok: ok > 0, text: ok + ' von ' + (an.length + cc.length) + ' Empfängern angeschrieben: ' + an.length + ' im BCC' +
    (cc.length ? ', ' + cc.length + ' im CC.' : '.') +
    (fehler.length ? ' Fehlgeschlagen: ' + fehler.join(', ') : '') };
}

/** Setzt den einheitlichen Anfang vor den Betreff, aber nie doppelt. */
function betreff_(t) {
  const p = CONFIG.betreffPraefix;
  return String(t).trim().startsWith(p.trim()) ? String(t).trim() : p + String(t).trim();
}

/** Gestaltete Fassung der Mail: Kopf mit Vereinsname, Text, Fuß mit Kontakt. */
function mailHtml_(text, von) {
  const c = CONFIG;
  const inhalt = esc_(text)
    .replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, u => '<a href="' + u.replace(/"/g, '%22') + '" style="color:#0b5c8f">' + u + '</a>')
    .replace(/\r?\n/g, '<br>');
  return '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>' +
    '<body style="margin:0;padding:0;background:#eef3f6"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f6"><tr><td align="center" style="padding:16px 8px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#14242f">' +
    '<tr><td style="background:#083f63;color:#ffffff;padding:18px 24px;font-size:18px;font-weight:bold">' + esc_(c.verein) + '</td></tr>' +
    '<tr><td style="padding:24px;font-size:16px;line-height:1.5">' + inhalt + '</td></tr>' +
    '<tr><td style="padding:16px 24px;border-top:1px solid #cfdae1;font-size:13px;line-height:1.6;color:#566874">' +
    (von ? 'Geschrieben von ' + esc_(von.name) + '<br>' : '') +
    'Fragen? Antworte einfach auf diese Mail oder schreib an <a href="mailto:' + c.antwortAn + '" style="color:#0b5c8f">' + c.antwortAn + '</a>.<br>' +
    '<a href="' + c.website + '" style="color:#0b5c8f">' + c.website.replace('https://', '') + '</a> | ' +
    '<a href="' + c.maps + '" style="color:#0b5c8f">' + esc_(c.adresse) + '</a><br>' +
    'Du möchtest keine Trainingsinfos mehr? Antworte kurz auf diese Mail.</td></tr></table></td></tr></table></body></html>';
}

/** Genau das, was verschickt wird, für die Vorschau in der App. */
function vorschau_(d, von) {
  return {
    von: CONFIG.verein, antwort: CONFIG.antwortAn,
    betreff: betreff_(String(d.betreff || '').replace(/[\r\n]+/g, ' ')), html: mailHtml_(String(d.text || '').trim(), von),
  };
}

/** Geht an uns selbst, alle Empfänger stehen im BCC. So sieht niemand die Adressen der anderen. */
function infoMail_(bcc, betreff, text, cc = [], von) {
  MailApp.sendEmail({
    to: CONFIG.antwortAn,
    bcc: bcc.join(','),
    cc: cc.join(','),
    subject: betreff,
    body: text + '\n\n--\n' + CONFIG.verein + (von ? '\nGeschrieben von ' + von.name : '') +
      '\nDu möchtest keine Trainingsinfos mehr? Antworte einfach kurz auf diese Mail.',
    htmlBody: mailHtml_(text, von),
    name: CONFIG.verein,
    replyTo: CONFIG.antwortAn,
  });
}

/**
 * Sammelt alle Adressen der Gruppen, jede nur einmal.
 * Anmeldungen zählen nur mit Häkchen bei "Infos". Wer dort abgemeldet ist, bekommt auch über Labels nichts.
 */
function empfaenger_(ss, gruppen) {
  const zeilen = antworten_(ss).getDataRange().getValues();
  const kopf = kopf_(zeilen.shift());
  const mail = kopf.indexOf(F.mail), tage = kopf.indexOf(F.tage), infos = kopf.indexOf('Infos');
  const norm = x => String(x).trim().toLowerCase();
  const angemeldet = zeilen.filter(z => z[mail]);
  const ja = angemeldet.filter(z => z[infos] === true);
  const aktiv = new Set(ja.map(z => norm(z[mail])));
  const ab = new Set(angemeldet.filter(z => z[infos] === false).map(z => norm(z[mail])).filter(m => !aktiv.has(m)));

  const adressen = [], ohne = [], namen = {}, bloecke = [];
  const dazu = (m, name) => {
    m = norm(m);
    adressen.push(m);
    namen[m] = [...new Set((namen[m] || []).concat(name))];
    if (ab.has(m)) return;
    const leute = bloecke[bloecke.length - 1].leute;
    const da = leute.find(p => p.mail === m);
    if (!da) leute.push({ mail: m, namen: [name] });
    else if (!da.namen.includes(name)) da.namen.push(name);
  };
  gruppen.forEach(g => {
    bloecke.push({ gruppe: g, leute: [] });
    if (g.startsWith(LABEL)) {
      labelKontakte_(g.slice(LABEL.length)).forEach(k => {
        if (k.mails.length) k.mails.forEach(m => dazu(m, k.name));
        else ohne.push(k.name);
      });
    } else {
      ja.filter(z => g === ALLE || String(z[tage]).includes(g))
        .forEach(z => dazu(z[mail], z[kopf.indexOf(F.vorname)] + ' ' + z[kopf.indexOf(F.nachname)]));
    }
  });
  return { an: [...new Set(adressen)].filter(m => !ab.has(m)), ohne: [...new Set(ohne)], namen, bloecke };
}

// ---------- Labels aus Google Kontakte (braucht den Dienst "People API") ----------

const LABEL = 'Label: ';

function kontakteAn_() { return typeof People !== 'undefined'; }

function labels_() {
  if (!kontakteAn_()) return [];
  const alle = [];
  let seite;
  do {
    const a = People.ContactGroups.list(seite ? { pageSize: 200, pageToken: seite } : { pageSize: 200 });
    alle.push(...(a.contactGroups || []));
    seite = a.nextPageToken;
  } while (seite);
  return alle.filter(g => g.groupType === 'USER_CONTACT_GROUP');
}

/** Alle Kontakte eines Labels mit ALLEN hinterlegten Adressen, nicht nur der ersten. */
function labelKontakte_(name) {
  const label = labels_().find(g => g.name === name);
  if (!label) throw new Error('Label "' + name + '" nicht gefunden.');
  if (!label.memberCount) return [];
  const ids = People.ContactGroups.get(label.resourceName, { maxMembers: label.memberCount }).memberResourceNames || [];
  const kontakte = [];
  for (let i = 0; i < ids.length; i += 200) {
    const a = People.People.getBatchGet({ resourceNames: ids.slice(i, i + 200), personFields: 'names,emailAddresses' });
    (a.responses || []).forEach(x => {
      const p = x.person || {};
      kontakte.push({
        id: p.resourceName || x.requestedResourceName || '',
        vorname: p.names && p.names.length ? p.names[0].givenName || (p.names[0].familyName ? '' : p.names[0].displayName) || '' : '',
        nachname: p.names && p.names.length ? p.names[0].familyName || '' : '',
        name: p.names && p.names.length ? p.names[0].displayName : '(ohne Namen)',
        mails: (p.emailAddresses || []).map(m => m.value).filter(Boolean),
      });
    });
  }
  return kontakte;
}

function tabelle_() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('tabelleId');
  if (!id) {
    const form = props.getProperty('formId');
    if (!form) throw new Error('Noch kein Formular da. Bitte zuerst "einrichten" ausführen.');
    id = FormApp.openById(form).getDestinationId();
    props.setProperty('tabelleId', id);
  }
  return SpreadsheetApp.openById(id);
}

function antworten_(ss) {
  const sheet = ss.getSheets().find(s => s.getFormUrl());
  if (!sheet) throw new Error('Tab mit den Formularantworten nicht gefunden.');
  return sheet;
}

function gruppen_() { return [ALLE].concat(Object.values(CONFIG.zeiten).map(z => z.split(',')[0]))
  .concat(labels_().map(g => LABEL + g.name)); }

// ---------- Web-App ----------
// Zwei Bereitstellungen vom selben Code, beide "Ausführen als: Ich":
//   1. Für dich:      Zugriff "Nur ich selbst", volle App
//   2. Für Trainer:   Zugriff "Jeder", nur Login und Anmeldungen
// Zum Anschauen der Trainer-Ansicht: ?ansicht=trainer an deinen Link hängen.

/** Inhalt einer HTML-Datei aus diesem Projekt, unverändert */
function datei_(name) { return HtmlService.createTemplateFromFile(name).getRawContent(); }

/** Der Tab "Zusatzbeitrag" steckt in beiden Seiten: Aussehen, Inhalt und Skript aus Zusatzbeitrag.html */
function beitragTeile_() {
  const t = datei_('Zusatzbeitrag');
  const css = t.match(/<style>\n([\s\S]*?)\n<\/style>\n/), js = t.match(/<script>\n([\s\S]*?)\n<\/script>/);
  return { css: css[1], js: js[1], html: t.replace(css[0], '').replace(js[0], '').trim() };
}

function doGet(e) {
  const voll = nurIch_() && !(e && e.parameter && e.parameter.ansicht === 'trainer');
  if (voll) {   // eigenen Link merken, er steht später in der Nachfrage-Mail
    try {
      const url = ScriptApp.getService().getUrl();
      if (/\/exec$/.test(url)) PropertiesService.getScriptProperties().setProperty('appUrl', url);
    } catch (err) { console.log('App-Link nicht gemerkt: ' + err.message); }
  }
  const kind = String((e && e.parameter && e.parameter.kind) || '').replace(/\D/g, '').slice(0, 16);
  const beitrag = beitragTeile_();
  const html = (voll ? datei_('Seite').replace('%%KIND%%', kind) : datei_('Trainer').replace('%%STIL%%', () => datei_('Seite').match(/<style>[\s\S]*?<\/style>/)[0]))
    .replace('%%BEITRAG_CSS%%', () => beitrag.css).replace('%%BEITRAG_HTML%%', () => beitrag.html).replace('%%BEITRAG_JS%%', () => beitrag.js);
  return HtmlService.createHtmlOutput(html).setTitle(voll ? 'Alli TT Jugend' : 'Alli TT Trainer')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Alles außer der Trainer-Ansicht darf nur der Besitzer, auch wenn die Web-App für "Jeder" offen ist. */
function nurIch_() {
  const wer = Session.getActiveUser().getEmail();
  return !!wer && wer === Session.getEffectiveUser().getEmail();
}
function schutz_() { if (!nurIch_()) throw new Error('Kein Zugriff.'); }

function leute_() {
  const sheet = antworten_(tabelle_());
  const kopf = spalten_(sheet);
  const text = v => istDatum_(v) ? datum_(v) : String(v || '');
  return sheet.getDataRange().getValues().slice(1).map((z, i) => {
    const w = k => z[kopf.indexOf(F[k])];
    return {
      zeile: i + 2, stempel: stempel_(z[0]), vorname: text(w('vorname')), nachname: text(w('nachname')), name: w('vorname') + ' ' + w('nachname'),
      geburt: text(w('geburt')), alter: alter_(w('geburt')), start: text(w('start') || z[kopf.indexOf(START_ALT)]), tage: text(w('tage')), erfahrung: text(w('erfahrung')),
      mail: text(w('mail')), handy: text(w('handy')), infos: z[kopf.indexOf('Infos')] === true,
      kontaktId: String(z[kopf.indexOf('Kontakt-ID')] || ''), mailstatus: String(z[kopf.indexOf('Mail')] || ''),
      nachfrage: text(z[kopf.indexOf('Nachfrage')]), schlaegerAm: text(z[kopf.indexOf('Schläger-Mail')]), anmeldeAm: text(z[kopf.indexOf('Anmelde-Mail')]),
      proben: Array.from({ length: CONFIG.probetrainings }, (_, n) => z[kopf.indexOf('Probe ' + (n + 1))] === true),
    };
  }).filter(p => p.stempel).reverse();
}

function alter_(d) {
  if (!istDatum_(d)) return '';
  const heute = iso_(new Date()), geb = iso_(d);
  return heute.slice(0, 4) - geb.slice(0, 4) - (heute.slice(5) < geb.slice(5) ? 1 : 0);
}

function appStart() {
  schutz_();
  const leute = mitLabels_(leute_());
  return {
    geschaeftsstelle: CONFIG.geschaeftsstelle.mail, ordner: PropertiesService.getScriptProperties().getProperty('ordnerId') ? ordnerLink_(PropertiesService.getScriptProperties().getProperty('ordnerId')) : '',
    labelWahl: CONFIG.labelAuswahl, probeLabel: CONFIG.probeLabel, mitgliedLabel: CONFIG.beitragLabel,
    gruppen: gruppen_(), leute, tage: Object.values(CONFIG.zeiten).map(z => z.split(',')[0]),
    vorlagen: CONFIG.vorlagen.map(vorlage_).filter(Boolean), mitglied: CONFIG.mitglied, nachricht: { ...CONFIG.nachfrage, link: schlaegerLink_() }, trainer: CONFIG.ferienCc, praefix: CONFIG.betreffPraefix.trim(),
  };
}

function appEmpfaenger(gruppen) {
  schutz_();
  return empfaenger_(tabelle_(), gruppen);
}

/** Alle eigenen Kontakte für die Namenssuche. */
function appKontakte() {
  schutz_();
  if (!kontakteAn_()) throw new Error('Bitte im Script unter "Dienste" die People API hinzufügen.');
  const kontakte = alleKontakte_().filter(k => k.name).map(k => ({ name: k.name, mails: k.mails }));
  return kontakte.sort((x, y) => x.name.localeCompare(y.name, 'de'));
}

/** Endgültige Empfänger: ausgewählte Adressen aus den Gruppen plus von Hand hinzugefügte. */
function appListe_(ss, d, leerOk) {
  if (!leerOk && (!d.betreff || !d.text)) return { fehler: 'Bitte zuerst Betreff und Text ausfüllen.' };
  const falsch = d.extra.concat(d.cc || []).filter(m => !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(m));
  if (falsch.length) return { fehler: 'Ungültige Adresse: ' + falsch.join(', ') };
  const liste = empfaenger_(ss, d.gruppen);
  const alle = [...new Set(liste.an.concat(d.extra))];
  const an = alle.filter(m => d.nur.includes(m));
  if (an.length !== d.nur.length) return { fehler: 'Abgebrochen: Die Empfänger haben sich geändert. Bitte die Seite neu laden.' };
  const gruppen = d.gruppen.slice();
  if (an.length < alle.length) gruppen.push('(nur Auswahl)');
  const hand = d.extra.filter(m => an.includes(m) && !liste.an.includes(m)).length;
  if (hand) gruppen.push(hand + ' von Hand');
  const cc = d.cc || [];
  if (cc.length > 20) return { fehler: 'Bitte höchstens 20 Personen ins CC.' };
  const klein = cc.map(m => m.toLowerCase());
  return { an: an.filter(m => !klein.includes(m)), ohne: liste.ohne, gruppen, cc };   // wer im CC steht, nicht nochmal im BCC
}

function appTest(d) {
  schutz_();
  const liste = appListe_(tabelle_(), d);
  if (liste.fehler) return { ok: false, text: liste.fehler };
  return { ok: true, text: testen_(d.betreff, d.text, liste) };
}

function appSenden(d) {
  schutz_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return { ok: false, text: 'Es läuft gerade schon ein Versand.' };
  try {
    const ss = tabelle_();
    const liste = appListe_(ss, d);
    if (liste.fehler) return { ok: false, text: liste.fehler };
    return versenden_(ss, d.betreff, d.text, liste.gruppen, liste.an, liste.cc);
  } finally {
    lock.releaseLock();
  }
}

/** Legt nur einen Entwurf in Gmail an, alle Empfänger im BCC. Gesendet wird dort von Hand. */
function appVorschau(d) {
  schutz_();
  return vorschau_(d);
}

function appEntwurf(d) {
  schutz_();
  const liste = appListe_(tabelle_(), d, true);
  if (liste.fehler) return { ok: false, text: liste.fehler };
  if (!liste.an.length && !liste.cc.length) return { ok: false, text: 'Keine Empfänger ausgewählt.' };
  return {
    ok: true,
    text: 'Entwurf mit ' + liste.an.length + ' Empfängern im BCC' + (liste.cc.length ? ' und ' + liste.cc.length + ' im CC' : '') + ' ist angelegt. Du findest ihn auch in der Gmail-App unter "Entwürfe".',
    link: entwurf_(d.betreff, d.text, liste.an, { ohneFuss: d.ohneFuss, selbstCc: d.selbstCc, cc: liste.cc }),
  };
}

/** Empfänger stehen immer im BCC. Wir selbst stehen im An-Feld oder, mit selbstCc, im CC. */
function entwurf_(betreffText, text, an, o = {}) {
  const cc = (o.selbstCc ? [CONFIG.antwortAn] : []).concat(o.cc || []);
  if (typeof Gmail === 'undefined') throw new Error('Die Gmail API fehlt noch. Bitte appsscript.json wie beschrieben ersetzen.');
  const html = '<div>' + esc_(text).replace(/\r?\n/g, '<br>') + '<br><br>--<br>' + esc_(CONFIG.verein) +
    (o.ohneFuss ? '' : '<br>Du möchtest keine Trainingsinfos mehr? Antworte einfach kurz auf diese Mail.') + '</div>';
  const b64 = t => Utilities.base64Encode(t, Utilities.Charset.UTF_8);
  // Betreff in kurzen Stücken kodieren, damit Umlaute und Emojis heil bleiben
  const zeichen = Array.from(betreff_(betreffText).replace(/[\r\n]+/g, ' '));
  const betreff = [];
  for (let i = 0; i < zeichen.length; i += 10) betreff.push('=?UTF-8?B?' + b64(zeichen.slice(i, i + 10).join('')) + '?=');
  const kopf = [
    o.selbstCc ? '' : 'To: ' + CONFIG.antwortAn,
    cc.length ? 'Cc: ' + cc.join(',\r\n ') : '',
    an.length ? 'Bcc: ' + an.join(',\r\n ') : '',
    'Reply-To: ' + CONFIG.antwortAn,
    'Subject: ' + betreff.join('\r\n '),
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
  ].filter(String);   // leere Kopfzeilen weglassen
  const roh = kopf.concat('', b64(html).replace(/.{76}/g, '$&\r\n')).join('\r\n');
  const entwurf = Gmail.Users.Drafts.create({ message: { raw: Utilities.base64EncodeWebSafe(roh) } }, 'me');
  return 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(Session.getEffectiveUser().getEmail()) +
    '#drafts/' + entwurf.message.threadId;   // Gmail öffnet per Link nur die Unterhaltung, nicht das Schreiben-Fenster
}

/** Setzt ein Häkchen in der Tabelle. Der Zeitstempel prüft, dass es noch dieselbe Person ist. */
function appHaken(zeile, stempel, spalte, wert) {
  schutz_();
  haken_(zeile, stempel, spalte, wert);
}

function haken_(zeile, stempel, spalte, wert) {
  if (!/^(Infos|Probe \d+)$/.test(spalte)) throw new Error('Unbekannte Spalte.');
  const sheet = antworten_(tabelle_());
  const nr = spalten_(sheet).indexOf(spalte) + 1;
  if (!nr || stempel_(sheet.getRange(zeile, 1).getValue()) !== stempel) {
    throw new Error('Die Tabelle hat sich geändert. Bitte die Seite neu laden.');
  }
  sheet.getRange(zeile, nr).setValue(wert === true);
}

// ---------- Trainer-Login: Code per E-Mail, nur für Adressen aus CONFIG.trainerLogin ----------

/** Restzeit einer Anmeldung in Millisekunden. Wird aus CONFIG berechnet, gilt also auch für schon Angemeldete. */
function restMs_(e) {
  const seit = e.seit || e.bis - 30 * 86400000;   // ältere Anmeldungen kannten nur das Ende
  return seit + CONFIG.trainerAbmeldenNachStunden * 3600000 - Date.now();
}

function hash_(t) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8));
}
function trainerPerson_(mail) {
  const m = String(mail || '').trim().toLowerCase();
  if (PropertiesService.getScriptProperties().getProperty('trainerGesperrt')) return null;
  return CONFIG.trainerLogin.find(t => t.mail.trim().toLowerCase() === m) || null;
}
function trainerAdresse_(mail) {
  const p = trainerPerson_(mail);
  return p ? p.mail.trim().toLowerCase() : '';
}

/** NOTFALL: von Hand ausführen. Wirkt sofort, ohne neue Bereitstellung: alle Trainer raus, keine neuen Logins. */
function trainerSperren() {
  schutz_();
  const props = PropertiesService.getScriptProperties();
  props.setProperty('trainerGesperrt', 'ja');
  Object.keys(props.getProperties()).filter(k => k.startsWith('sitz_')).forEach(k => props.deleteProperty(k));
  console.log('Gesperrt. Alle Trainer sind abgemeldet. Wieder öffnen mit "trainerFreigeben".');
}
function trainerFreigeben() {
  schutz_();
  PropertiesService.getScriptProperties().deleteProperty('trainerGesperrt');
  console.log('Trainer können sich wieder anmelden.');
}
function mitSperre_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, text: 'Gerade ist viel los. Bitte gleich nochmal versuchen.' };
  try { return fn(); } finally { lock.releaseLock(); }
}

/** Antwortet immer gleich, damit niemand herausfindet, welche Adressen freigeschaltet sind. */
function trainerCode(mail) {
  const m = trainerAdresse_(mail);
  if (!m || Number(CacheService.getScriptCache().get('anz_' + hash_(m)) || 0) >= 5) return { ok: true };
  return mitSperre_(() => {
    const cache = CacheService.getScriptCache();
    const anzahl = Number(cache.get('anz_' + hash_(m)) || 0);
    if (anzahl >= 5) return { ok: true };   // höchstens 5 Codes pro Stunde und Adresse
    cache.put('anz_' + hash_(m), String(anzahl + 1), 3600);
    const code = String(parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 8), 16) % 1000000).padStart(6, '0');
    cache.put('code_' + hash_(m), JSON.stringify({ code: hash_(m + code), versuche: 0 }), 600);
    MailApp.sendEmail({
      to: m, name: CONFIG.verein, replyTo: CONFIG.antwortAn, subject: betreff_('Dein Anmeldecode'),
      body: 'Dein Code für die Trainer-Ansicht: ' + code + '\n\nEr gilt 10 Minuten. Gib ihn niemandem weiter.\n' +
        'Du hast keinen Code angefordert? Dann kannst du diese Mail ignorieren.',
    });
    return { ok: true };
  });
}

function trainerAnmelden(mail, code) {
  const falsch = { ok: false, text: 'Der Code stimmt nicht oder ist abgelaufen.' };
  const m = trainerAdresse_(mail);
  if (!m) return falsch;
  return mitSperre_(() => {
    const cache = CacheService.getScriptCache();
    const key = 'code_' + hash_(m);
    const eintrag = JSON.parse(cache.get(key) || 'null');
    if (!eintrag) return falsch;
    if (eintrag.code !== hash_(m + String(code).trim())) {
      eintrag.versuche++;
      if (eintrag.versuche >= 5) cache.remove(key);
      else cache.put(key, JSON.stringify(eintrag), 600);
      return falsch;
    }
    cache.remove(key);
    const props = PropertiesService.getScriptProperties();
    const alle = props.getProperties();
    Object.keys(alle).filter(k => k.startsWith('sitz_') && restMs_(JSON.parse(alle[k])) <= 0).forEach(k => props.deleteProperty(k));
    const sitz = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('sitz_' + hash_(sitz), JSON.stringify({ mail: m, seit: Date.now() }));
    if (CONFIG.infoAn) {
      try {
        MailApp.sendEmail(CONFIG.infoAn, betreff_('Trainer-Login von ' + trainerPerson_(m).name),
          trainerPerson_(m).name + ' (' + m + ') hat sich gerade auf einem Gerät angemeldet.\n\n' +
          'Kommt dir das komisch vor? Dann im Apps Script die Funktion "trainerSperren" ausführen.');
      } catch (err) { console.log(err.message); }
    }
    return { ok: true, sitz };
  });
}

/** Prüft bei jedem Aufruf: angemeldet, nicht abgelaufen und noch auf der Liste. Liefert die Person oder null. */
function trainerOk_(sitz) {
  if (!sitz) return null;
  const e = JSON.parse(PropertiesService.getScriptProperties().getProperty('sitz_' + hash_(String(sitz))) || 'null');
  const p = e && restMs_(e) > 0 ? trainerPerson_(e.mail) : null;
  return p && { ...p, restMs: restMs_(e) };
}

function trainerGruppen_() {
  const da = gruppen_();
  return CONFIG.trainerSendenAn.filter(g => da.includes(g));
}

/** Prüft die gewünschten Gruppen gegen die erlaubten. Alles andere wird abgelehnt. */
function trainerEmpfaenger_(gruppen) {
  const erlaubt = trainerGruppen_();
  if (!Array.isArray(gruppen) || !gruppen.length || gruppen.some(g => !erlaubt.includes(g))) throw new Error('Diese Gruppe ist nicht erlaubt.');
  return empfaenger_(tabelle_(), [...new Set(gruppen)]);
}

/** Anzahl und Namen. E-Mail-Adressen verlassen den Server nur für Personen mit adressen: true. */
function trainerAnzahl(sitz, gruppen) {
  const p = trainerOk_(sitz);
  if (!p) return { abgemeldet: true };
  if (p.senden !== true) throw new Error('Kein Zugriff.');
  const liste = trainerEmpfaenger_(gruppen);
  const ohneMail = n => String(n).includes('@') ? '(ohne Namen)' : n;
  const namen = [...new Set([].concat(...liste.an.map(m => liste.namen[m] || [])).map(ohneMail))].sort((a, b) => a.localeCompare(b, 'de'));
  const antwort = { anzahl: liste.an.length, namen, ohne: liste.ohne };
  if (p.adressen === true) antwort.adressen = liste.an.map(m => ({ mail: m, namen: liste.namen[m] || [] }));
  return antwort;
}

/** Gemeinsame Prüfung für Vorschau, Test und Versand. */
function trainerMail_(sitz, d) {
  const p = trainerOk_(sitz);
  if (!p) return { antwort: { abgemeldet: true } };
  if (p.senden !== true) throw new Error('Kein Zugriff.');
  const betreff = String(d.betreff || '').replace(/[\r\n]+/g, ' ').trim(), text = String(d.text || '').trim();
  if (!betreff || !text) return { antwort: { ok: false, text: 'Bitte Betreff und Text ausfüllen.' } };
  if (betreff.length > 150 || text.length > 5000) return { antwort: { ok: false, text: 'Betreff oder Text ist zu lang.' } };
  // CC nur aus der festen Liste in CONFIG.ferienCc, ausgewählt über den Namen
  const namen = Array.isArray(d.cc) ? d.cc : [];
  const cc = CONFIG.ferienCc.filter(x => namen.includes(x.name)).map(x => x.mail);
  if (cc.length !== namen.length) throw new Error('Diese Person ist im CC nicht erlaubt.');
  return { p, betreff, text, cc };
}

/** Zählt pro Person und Tag. Liefert false, wenn das Limit erreicht ist. Nur innerhalb von mitSperre_ aufrufen. */
function trainerZaehlen_(schluessel, limit) {
  const props = PropertiesService.getScriptProperties();
  const heute = iso_(new Date());
  let z = JSON.parse(props.getProperty('trainerMails') || '{}');
  if (z.tag !== heute) z = { tag: heute, anzahl: {} };
  if ((z.anzahl[schluessel] || 0) >= limit) return false;
  z.anzahl[schluessel] = (z.anzahl[schluessel] || 0) + 1;
  props.setProperty('trainerMails', JSON.stringify(z));
  return true;
}

function trainerVorschau(sitz, d) {
  const m = trainerMail_(sitz, d);
  return m.antwort || vorschau_(m, m.p);
}

/** Test geht nur an die eigene Adresse des angemeldeten Trainers. */
function trainerTest(sitz, d) {
  const m = trainerMail_(sitz, d);
  if (m.antwort) return m.antwort;
  return mitSperre_(() => {
    if (!trainerZaehlen_('test_' + m.p.mail, 5)) return { ok: false, text: 'Höchstens 5 Tests pro Tag.' };
    const v = vorschau_(m, m.p);
    MailApp.sendEmail({ to: m.p.mail, subject: '[TEST] ' + v.betreff, body: m.text, htmlBody: v.html, name: v.von, replyTo: v.antwort });
    return { ok: true, text: 'Test ging an ' + m.p.mail + '.' };
  });
}

function trainerSenden(sitz, d) {
  const m = trainerMail_(sitz, d);
  if (m.antwort) return m.antwort;
  return mitSperre_(() => {
    const alle = trainerEmpfaenger_(d.gruppen).an;
    if (alle.length !== d.anzahl) return { ok: false, text: 'Nicht gesendet: Die Empfänger haben sich geändert. Bitte aktualisieren.' };
    if (!trainerZaehlen_(m.p.mail, CONFIG.trainerMailsProTag)) {
      return { ok: false, text: 'Tageslimit erreicht: höchstens ' + CONFIG.trainerMailsProTag + ' Mails pro Tag.' };
    }
    const klein = m.cc.map(x => x.toLowerCase());
    return versenden_(tabelle_(), m.betreff, m.text, d.gruppen, alle.filter(x => !klein.includes(x)), m.cc, m.p);
  });
}

/** Trainer sehen bewusst weniger: kein genaues Geburtsdatum, E-Mail nur mit adressen: true. */
function trainerStart(sitz) {
  const person = trainerOk_(sitz);
  if (!person) return { abgemeldet: true };
  return {
    restMs: person.restMs,
    senden: person.senden === true ? {
      gruppen: trainerGruppen_(), cc: CONFIG.ferienCc.map(x => x.name), praefix: CONFIG.betreffPraefix.trim(),
      vorlagen: CONFIG.vorlagen.map(vorlage_).filter(Boolean)
        .map(v => ({ name: v.name, betreff: v.betreff, text: v.text.replace(signaturRe_(), person.name) })),
    } : null,
    tage: Object.values(CONFIG.zeiten).map(z => z.split(',')[0]),
    anmeldungen: person.anmeldungen !== false, beitrag: person.beitrag === true, hochladen: trainerDarfHochladen_(person), mitglieder: person.mitglieder === true,
    leute: person.anmeldungen === false ? [] : leute_().map(p => ({
      zeile: p.zeile, stempel: p.stempel, name: p.name, alter: p.alter, start: p.start, tage: p.tage,
      erfahrung: p.erfahrung, handy: p.handy, proben: p.proben, mail: person.adressen === true ? p.mail : '',
    })),
  };
}

function trainerHaken(sitz, zeile, stempel, nr, wert) {
  const person = trainerOk_(sitz);
  if (!person) return { abgemeldet: true };
  if (person.anmeldungen === false) throw new Error('Kein Zugriff.');
  if (!Number.isInteger(zeile) || zeile < 2 || !Number.isInteger(nr)) throw new Error('Ungültige Angabe.');
  haken_(zeile, stempel, 'Probe ' + Number(nr), wert);
  return { ok: true };
}

function trainerDarfHochladen_(person) { return person.anmeldungen !== false && person.hochladen !== false; }

/** Passt der Inhalt wirklich zu PDF oder Foto? Der Dateiname allein sagt darüber nichts. */
function echterTyp_(daten) {
  const b = Utilities.base64Decode(daten.slice(0, 24)).map(x => x & 255);
  const text = b.map(x => String.fromCharCode(x)).join('');
  if (text.startsWith('%PDF-')) return 'application/pdf';
  if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'image/jpeg';
  if (text.slice(1, 4) === 'PNG' && b[0] === 0x89) return 'image/png';
  if (text.slice(4, 8) === 'ftyp') return 'image/heic';
  return '';
}

/** Wie ein Briefkasten: Trainer können Formulare einwerfen, sehen aber weder den Ordner noch andere Dateien. */
function trainerFormulare(sitz, kind, dateien) {
  const person = trainerOk_(sitz);
  if (!person) return { abgemeldet: true };
  if (!trainerDarfHochladen_(person)) throw new Error('Kein Zugriff.');
  const wer = String(kind || '').replace(/[\\/:*?"<>|\s]+/g, ' ').trim().slice(0, 80);
  if (!wer) return { ok: false, text: 'Bitte den Namen des Kindes eintragen.' };
  if (!Array.isArray(dateien) || !dateien.length || dateien.length > 5) return { ok: false, text: 'Bitte 1 bis 5 Dateien auswählen.' };
  if (dateien.some(d => !d || typeof d.daten !== 'string' || !/^[A-Za-z0-9+\/]+=*$/.test(d.daten.slice(0, 24)))) return { ok: false, text: 'Die Datei ist leer oder beschädigt.' };
  if (dateien.some(d => d.daten.length > 14000000) || dateien.reduce((n, d) => n + d.daten.length, 0) > 22000000) return { ok: false, text: 'Zu groß: höchstens 10 MB pro Datei und 16 MB zusammen.' };
  const typen = dateien.map(d => echterTyp_(d.daten));
  if (typen.some(t => !t)) return { ok: false, text: 'Nur PDF oder Foto (JPG, PNG, HEIC).' };
  const frei = mitSperre_(() => ({ ok: dateien.every(() => trainerZaehlen_('datei_' + person.mail, CONFIG.trainerDateienProTag)),
    text: 'Tageslimit erreicht: höchstens ' + CONFIG.trainerDateienProTag + ' Dateien pro Tag. Schick das Formular bitte an ' + CONFIG.antwortAn + '.' }));
  if (!frei.ok) return frei;
  const neu = [], schon = [];
  dateien.forEach((d, i) => {
    const a = ablegen_(wer + ' - ' + String(d.name || 'Formular').slice(0, 60), typen[i], d.daten, person.name);
    (a.schon ? schon : neu).push(a);
  });
  if (neu.length) {
    try {
      MailApp.sendEmail(CONFIG.antwortAn, betreff_('Neues Formular von ' + person.name + ': ' + wer),
        person.name + ' hat ' + (neu.length === 1 ? 'ein Formular' : neu.length + ' Dateien') + ' für ' + wer + ' hochgeladen:\n' +
        neu.map(a => 'https://drive.google.com/file/d/' + a.id + '/view').join('\n') +
        '\n\nOrdner: ' + neu[0].ordner + '\n\nKontakt anlegen: App öffnen > Anmeldungen > Anmeldungen importieren > Abgelegte Formulare > Auslesen.');
    } catch (err) { console.log('Info-Mail ging nicht: ' + err.message); }
  }
  return { ok: true, schon: schon.length, text: (neu.length ? 'Danke, ' + (neu.length === 1 ? 'die Datei ist' : neu.length + ' Dateien sind') + ' beim Jugendleiter angekommen.' : '') +
    (schon.length ? (neu.length ? ' ' : '') + (schon.length === 1 ? 'Eine Datei' : schon.length + ' Dateien') + ' gab es schon, deshalb nicht noch einmal abgelegt.' : '') };
}

function trainerAbmelden(sitz) {
  if (sitz) PropertiesService.getScriptProperties().deleteProperty('sitz_' + hash_(String(sitz)));
}

// ---------- Kinder als Google-Kontakte: anlegen, Labels ändern, Import ----------

function alleKontakte_() {
  const kontakte = [];
  let seite;
  do {
    const o = { pageSize: 1000, personFields: 'names,emailAddresses' };
    if (seite) o.pageToken = seite;
    const a = People.People.Connections.list('people/me', o);
    (a.connections || []).forEach(p => {
      const n = p.names && p.names.length ? p.names[0] : {};
      const mails = (p.emailAddresses || []).map(m => m.value).filter(Boolean);
      kontakte.push({ id: p.resourceName, name: n.displayName || mails[0] || '', vorname: n.givenName || '', nachname: n.familyName || '', mails });
    });
    seite = a.nextPageToken;
  } while (seite);
  return kontakte;
}

/** Ergänzt bei den Anmeldungen, ob es einen Kontakt gibt und welche Labels er hat. */
function mitLabels_(leute) {
  const ids = [...new Set(leute.map(p => p.kontaktId).filter(Boolean))];
  const labels = {};
  if (ids.length && kontakteAn_()) {
    const name = {};
    labels_().forEach(g => { name[g.resourceName] = g.name; });
    for (let i = 0; i < ids.length; i += 200) {
      const a = People.People.getBatchGet({ resourceNames: ids.slice(i, i + 200), personFields: 'memberships' });
      (a.responses || []).forEach(x => {
        if (!x.person) return;   // Kontakt wurde in Google gelöscht
        labels[x.requestedResourceName || x.person.resourceName] = (x.person.memberships || [])
          .map(m => m.contactGroupMembership && name[m.contactGroupMembership.contactGroupResourceName]).filter(Boolean);
      });
    }
  }
  return leute.map(({ kontaktId, ...p }) => ({ ...p, kontakt: !!labels[kontaktId], labels: labels[kontaktId] || [], link: labels[kontaktId] ? kontaktLink_(kontaktId) : '' }));
}

function kontaktLink_(id) { return 'https://contacts.google.com/person/' + String(id).replace('people/', ''); }

/** Labels nach einer Änderung. Google liefert kurz danach oft noch den alten Stand, deshalb wird die Änderung eingerechnet. */
function labelsNach_(id, dazu, weg) {
  const jetzt = mitLabels_([{ kontaktId: id }])[0].labels;
  return [...new Set(jetzt.concat(dazu))].filter(l => !weg.includes(l));
}

function labelSetzen_(id, name, an) {
  if (!CONFIG.labelAuswahl.includes(name)) throw new Error('Das Label "' + name + '" steht nicht in labelAuswahl.');
  let label = labels_().find(g => g.name === name);
  if (!label && !an) return;
  if (!label) label = People.ContactGroups.create({ contactGroup: { name } });
  const aenderung = an ? { resourceNamesToAdd: [id] } : { resourceNamesToRemove: [id] };
  let a = People.ContactGroups.Members.modify(aenderung, label.resourceName);
  if (an && (a.notFoundResourceNames || []).length) {   // frisch angelegte Kontakte kennt Google manchmal erst kurz später
    Utilities.sleep(2000);
    a = People.ContactGroups.Members.modify(aenderung, label.resourceName);
    if ((a.notFoundResourceNames || []).length) throw new Error('Google hat das Label "' + name + '" nicht angenommen. Bitte nochmal versuchen.');
  }
}

/** Gibt es das Kind schon? Gleiche E-Mail UND gleicher Vorname, denn Geschwister teilen sich oft eine Adresse. */
function kontaktFinden_(kontakte, r) {
  const klein = x => String(x || '').trim().toLowerCase();
  const mails = r.mails.map(klein);
  const gleicheMail = kontakte.filter(k => k.mails.some(m => mails.includes(klein(m))));
  const gleicherName = kontakte.filter(k => klein(r.vorname) && klein(r.nachname) && klein(k.vorname) === klein(r.vorname) && klein(k.nachname) === klein(r.nachname));
  // ohne E-Mail zählt der volle Name, sonst entstünde bei jedem Import ein neuer Kontakt
  const treffer = mails.length ? gleicheMail.find(k => !klein(r.vorname) || klein(k.vorname) === klein(r.vorname)) : gleicherName[0];
  return { gleicheMail, gleicherName, treffer };
}

/** Legt einen Kontakt an oder nimmt den vorhandenen. Vorhandene Angaben werden nie überschrieben. */
function kontaktAnlegen_(r, kontakte) {
  const da = kontaktFinden_(kontakte, r).treffer;
  if (da) return { id: da.id, neu: false };
  const k = {};
  if (r.vorname || r.nachname) k.names = [{ givenName: r.vorname || '', familyName: r.nachname || '' }];
  if (r.mails.length) k.emailAddresses = r.mails.map(value => ({ value }));
  if ((r.telefon.match(/\d/g) || []).length >= 6) k.phoneNumbers = [{ value: r.telefon }];
  if (r.geburtstag) {
    const [day, month, year] = r.geburtstag.split('.').map(Number);
    k.birthdays = [{ date: { year, month, day } }];
  }
  if (r.notiz) k.biographies = [{ value: r.notiz, contentType: 'TEXT_PLAIN' }];
  const p = People.People.createContact(k);
  kontakte.push({ id: p.resourceName, name: (r.vorname + ' ' + r.nachname).trim(), vorname: r.vorname, nachname: r.nachname, mails: r.mails });
  return { id: p.resourceName, neu: true };
}

const DATUM = /^(\d{2})\.(\d{2})\.(\d{4})$/;
function datumOk_(t) {
  const m = DATUM.exec(t);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  return d.getUTCDate() === +m[1] && d.getUTCMonth() === +m[2] - 1 && +m[3] > 1920 && d.getTime() < Date.now();
}

/** Zeilen: Vorname;Nachname;Geburtstag;E-Mail;Telefon;Label;Notiz */
function importLesen_(text) {
  const zeilen = String(text || '').split(/\r?\n/).map(z => z.trim()).filter(z => z && !z.startsWith('```') && !/^vorname\s*;/i.test(z));
  if (zeilen.length > 50) throw new Error('Bitte höchstens 50 Zeilen auf einmal.');
  return zeilen.map((z, nr) => {
    const t = z.split(';').map(x => x.trim());
    const r = { nr, vorname: t[0] || '', nachname: t[1] || '', geburtstag: t[2] || '', mails: (t[3] || '').split(/[\s,]+/).filter(Boolean),
      telefon: t[4] || '', label: t[5] || CONFIG.probeLabel, notiz: t.slice(6).join('; ').trim(), fehler: '', hinweis: '' };
    r.tabelle = r.label === CONFIG.probeLabel;
    if (t.length < 4) r.fehler = 'Zu wenige Spalten. Trennzeichen ist das Semikolon.';
    else if (!r.mails.length && !r.vorname) r.fehler = 'Es fehlen Name und E-Mail.';
    else if (r.mails.some(m => !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(m))) r.fehler = 'Die E-Mail-Adresse ist ungültig.';
    else if (r.geburtstag && !datumOk_(r.geburtstag)) r.fehler = 'Geburtstag bitte als TT.MM.JJJJ oder leer lassen.';
    else if (!CONFIG.labelAuswahl.includes(r.label)) r.fehler = 'Das Label "' + r.label + '" steht nicht in labelAuswahl.';
    return r;
  });
}

/** Steht das Kind schon in den Anmeldungen? Gleiche E-Mail und gleicher Vorname, ohne E-Mail zählt der volle Name. */
function gleichesKind_(p, r) {
  const klein = x => String(x || '').trim().toLowerCase();
  const mails = (r.mails || [r.mail]).map(klein).filter(Boolean);
  if (klein(p.vorname) !== klein(r.vorname)) return false;
  return mails.length ? mails.includes(klein(p.mail)) : !p.mail && klein(p.nachname) === klein(r.nachname);
}

function appImportPruefen(text) {
  schutz_();
  const kontakte = alleKontakte_();
  const zeilen = importLesen_(text);
  const funde = zeilen.map(r => r.fehler ? {} : kontaktFinden_(kontakte, r));
  const labels = mitLabels_(funde.map(f => ({ kontaktId: f.treffer ? f.treffer.id : '' })));
  const leute = leute_();
  return zeilen.map((r, i) => {
    if (r.fehler) return r;
    const { treffer, gleicheMail, gleicherName } = funde[i];
    const angemeldet = r.tabelle && leute.some(p => gleichesKind_(p, r));
    const hat = labels[i].labels;
    if (treffer) {
      r.link = kontaktLink_(treffer.id);
      const mitglied = r.label === CONFIG.probeLabel && hat.includes(CONFIG.beitragLabel);
      r.fertig = mitglied || (hat.includes(r.label) && (!r.tabelle || angemeldet));
      if (mitglied) r.hinweis = 'Ist schon Mitglied: Kontakt ' + treffer.name + ' mit Label ' + CONFIG.beitragLabel + '.';
      else if (r.fertig) r.hinweis = 'Schon vorhanden: Kontakt ' + treffer.name + (r.tabelle ? ' und Anmeldung.' : '.') + ' Hier ist nichts zu tun.';
      else r.hinweis = 'Den Kontakt ' + treffer.name + ' gibt es schon. Ergänzt wird: ' +
        [hat.includes(r.label) ? '' : 'Label ' + r.label, r.tabelle && !angemeldet ? 'Eintrag in den Anmeldungen' : ''].filter(Boolean).join(' und ') + '.';
    } else {
      r.hinweis = 'Neuer Kontakt wird angelegt.' + (angemeldet ? ' In den Anmeldungen steht das Kind schon.' : '');
      if (gleicheMail.length) r.hinweis += ' Die E-Mail steht auch bei: ' + gleicheMail.map(k => k.name).join(', ') + '.';
      if (r.geburtstag && new Date().getFullYear() - Number(r.geburtstag.slice(6)) < 4) { r.achtung = true; r.hinweis += ' Achtung: Stimmt das Geburtsjahr ' + r.geburtstag.slice(6) + '?'; }
      if (gleicherName.length) { r.achtung = true; r.hinweis += ' Achtung: ' + gleicherName[0].name + ' gibt es schon mit einer anderen E-Mail.'; }
    }
    return r;
  });
}

/** Trägt ein Kind in die Anmeldungen ein, falls es dort noch nicht steht, und merkt sich den Kontakt. */
function anmeldungEintragen_(r, id) {
  const sheet = antworten_(tabelle_());
  const kopf = spalten_(sheet);
  const mail = r.mails[0] || '';
  const alle = sheet.getDataRange().getValues();
  const i = alle.findIndex((z, n) => n > 0 && z[0] &&
    gleichesKind_({ vorname: z[kopf.indexOf(F.vorname)], nachname: z[kopf.indexOf(F.nachname)], mail: z[kopf.indexOf(F.mail)] }, r));
  if (i > 0) {
    sheet.getRange(i + 1, kopf.indexOf('Kontakt-ID') + 1).setValue(id);
    return false;
  }
  const werte = kopf.map(() => '');
  const setz = (spalte, w) => { werte[kopf.indexOf(spalte)] = w; };
  werte[0] = new Date();
  setz(F.vorname, zelle_(r.vorname));
  setz(F.nachname, zelle_(r.nachname));
  if (r.geburtstag) { const [t, m, j] = r.geburtstag.split('.').map(Number); setz(F.geburt, new Date(j, m - 1, t)); }
  setz(F.erfahrung, zelle_(r.notiz));
  setz(F.mail, zelle_(mail));
  if (r.telefon) setz(F.handy, "'" + r.telefon);   // Apostroph, damit die führende 0 bleibt
  setz('Mail', 'Import');
  setz('Kontakt-ID', id);
  const zeile = sheet.getLastRow() + 1;
  sheet.getRange(zeile, 1, 1, werte.length).setValues([werte]);
  sheet.getRange(zeile, kopf.indexOf('Probe 1') + 1, 1, CONFIG.probetrainings).insertCheckboxes();
  sheet.getRange(zeile, kopf.indexOf('Infos') + 1).insertCheckboxes().setValue(true);
  Utilities.sleep(5);   // jede Zeile braucht einen eigenen Zeitstempel
  return true;
}

function kontaktSperre_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw new Error('Gerade ist viel los. Bitte gleich nochmal versuchen.');
  try { return fn(); } finally { lock.releaseLock(); }
}

function appImport(text, nummern) {
  schutz_();
  return kontaktSperre_(() => {
    const kontakte = alleKontakte_();
    const fehler = [];
    const details = [];
    let neu = 0, da = 0, eingetragen = 0;
    importLesen_(text).filter(r => nummern.includes(r.nr) && !r.fehler).forEach(r => {
      try {
        const k = kontaktAnlegen_(r, kontakte);
        if (k.neu) neu++; else da++;
        labelSetzen_(k.id, r.label, true);
        const dazu = r.tabelle && anmeldungEintragen_(r, k.id);
        if (dazu) eingetragen++;
        details.push({ name: (r.vorname + ' ' + r.nachname).trim() || r.mails[0], link: kontaktLink_(k.id), neu: k.neu,
          text: [k.neu ? 'Kontakt neu angelegt' : 'Kontakt gab es schon', 'Label ' + r.label,
            r.tabelle ? (dazu ? 'in die Anmeldungen eingetragen' : 'stand schon in den Anmeldungen') : ''].filter(Boolean).join(' · ') });
      } catch (err) {
        fehler.push((r.vorname || r.mails[0] || 'Zeile ' + (r.nr + 1)) + ': ' + err.message);
      }
    });
    return {
      ok: !fehler.length, details,
      text: neu + (neu === 1 ? ' Kontakt neu, ' : ' Kontakte neu, ') + da + ' schon vorhanden, ' + eingetragen + ' in die Anmeldungen eingetragen.' +
        (fehler.length ? ' Nicht vollständig: ' + fehler.join(' | ') + '. Du kannst es einfach nochmal starten, doppelt angelegt wird nichts.' : ''),
    };
  });
}

/** Holt die Zeile einer Anmeldung und prüft über den Zeitstempel, dass es noch dieselbe Person ist. */
function anmeldung_(zeile, stempel) {
  const p = leute_().find(x => x.zeile === zeile && x.stempel === stempel);
  if (!p) throw new Error('Die Tabelle hat sich geändert. Bitte die Seite neu laden.');
  return p;
}

/** Kontakt mit Label Probetraining. Wer schon Mitglied ist, behält seine Labels. */
function kontaktAusZeile_(p) {
  const kurz = x => String(x || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const r = { vorname: kurz(p.vorname), nachname: kurz(p.nachname), geburtstag: datumOk_(p.geburt) ? p.geburt : '',
    mails: p.mail ? [String(p.mail).trim()] : [], telefon: kurz(p.handy), notiz: '' };
  const k = kontaktAnlegen_(r, alleKontakte_());
  k.mitglied = !k.neu && mitLabels_([{ kontaktId: k.id }])[0].labels.includes(CONFIG.beitragLabel);
  if (!k.mitglied) labelSetzen_(k.id, CONFIG.probeLabel, true);
  return k;
}

/** Für das öffentliche Formular: höchstens 20 automatische Kontakte pro Tag, damit niemand deine Kontakte zumüllt. */
function kontaktAusAnmeldung_(w) {
  if (!kontakteAn_()) throw new Error('People API fehlt');
  const props = PropertiesService.getScriptProperties();
  const heute = iso_(new Date());
  const [tag, n] = (props.getProperty('autoKontakte') || '').split('|');
  const bisher = tag === heute ? Number(n) : 0;
  if (bisher >= 20) throw new Error('Tageslimit von 20 erreicht');
  props.setProperty('autoKontakte', heute + '|' + (bisher + 1));
  // Google Sheets macht aus 0170... manchmal eine Zahl und verschluckt die führende 0
  let handy = String(w.handy || '');
  if (typeof w.handy === 'number' && !handy.startsWith('49')) handy = '0' + handy;
  return kontaktAusZeile_({ vorname: w.vorname, nachname: w.nachname, geburt: istDatum_(w.geburt) ? datum_(w.geburt) : '', mail: w.mail, handy });
}

/** Löscht die Anmeldung überall: auf Wunsch den Kontakt, dann die Antwort im Formular und die Zeile in der Tabelle. */
function appLoeschen(zeile, stempel, mitKontakt) {
  schutz_();
  return kontaktSperre_(() => {
    const p = anmeldung_(zeile, stempel);
    let text = 'Anmeldung gelöscht.';
    if (mitKontakt === true && p.kontaktId && mitLabels_([p])[0].kontakt) {
      People.People.deleteContact(p.kontaktId);   // zuerst: scheitert das, bleibt alles stehen und man kann es wiederholen
      text = 'Anmeldung und Kontakt gelöscht.';
    }
    try {
      if (!formularAntwortLoeschen_(Number(stempel), p.mail) && p.mailstatus !== 'Import') text += ' Im Google Formular wurde keine passende Antwort gefunden, bitte dort unter Antworten nachsehen.';
    } catch (err) {
      text += ' Die Antwort im Google Formular bitte von Hand löschen (' + err.message + ').';
    }
    antworten_(tabelle_()).deleteRow(zeile);
    return { text };
  });
}

/** Findet die Antwort über Zeit und E-Mail. Die Tabelle rundet die Zeit, deshalb zwei Sekunden Spielraum. */
function formularAntwortLoeschen_(zeit, mail) {
  if (!zeit || !mail) return false;
  const form = FormApp.openById(PropertiesService.getScriptProperties().getProperty('formId'));
  const klein = x => String(x).trim().toLowerCase();
  const treffer = form.getResponses(new Date(zeit - 2000)).filter(r => Math.abs(r.getTimestamp().getTime() - zeit) <= 2000 &&
    r.getItemResponses().some(i => klein(i.getResponse()) === klein(mail)));
  if (treffer.length !== 1) return false;
  form.deleteResponse(treffer[0].getId());
  return true;
}

// ---------- Ordner in Google Drive für eingescannte Formulare ----------

function ordnerLink_(id) { return 'https://drive.google.com/drive/folders/' + id; }

function ordner_() {
  if (typeof Drive === 'undefined') throw new Error('Die Drive API fehlt noch. Bitte appsscript.json ersetzen.');
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('ordnerId');
  if (id) {
    try { if (!Drive.Files.get(id, { fields: 'id,trashed' }).trashed) return id; } catch (err) { console.log('Ordner nicht gefunden, lege neu an.'); }
  }
  const neu = Drive.Files.create({ name: CONFIG.ordnerName, mimeType: 'application/vnd.google-apps.folder' });
  props.setProperty('ordnerId', neu.id);
  return neu.id;
}

function appDateiAblegen(name, typ, daten) {
  schutz_();
  return ablegen_(name, typ, daten);
}

function ablegen_(name, typ, daten, von) {
  if (!['application/pdf', 'image/jpeg', 'image/png', 'image/heic'].includes(typ)) throw new Error('nur PDF oder Foto');
  if (typeof daten !== 'string' || daten.length > 14000000) throw new Error('zu groß');
  const id = ordner_();
  const sauber = String(name).replace(/[\\/:*?"<>|]+/g, '-').slice(0, 120);
  const bytes = Utilities.base64Decode(daten);
  const da = ordnerDateien_(id);
  const summe = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, bytes).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
  const gleich = da.find(f => f.md5Checksum === summe);   // gleicher Inhalt, egal wie die Datei heißt
  if (gleich) {
    return { ordner: ordnerLink_(id), id: gleich.id, schon: gleich.name, seit: datum_(new Date(gleich.createdTime)), geschickt: (gleich.appProperties || {}).geschaeftsstelle || '', kontakt: (gleich.appProperties || {}).kontakt || '' };
  }
  const datei = iso_(new Date()) + ' ' + sauber;
  const neu = Drive.Files.create({ name: datei, parents: [id], description: von ? 'Hochgeladen von ' + von : '' }, Utilities.newBlob(bytes, typ, datei));
  return { ordner: ordnerLink_(id), id: neu.id, gleicherName: da.some(f => f.name.replace(/^\d{4}-\d\d-\d\d /, '') === sauber) };
}

function ordnerDateien_(id) {
  let alle = [], seite;
  do {
    const o = { q: "'" + id + "' in parents and trashed = false", pageSize: 1000, fields: 'nextPageToken,files(id,name,md5Checksum,createdTime,appProperties,description)' };
    if (seite) o.pageToken = seite;
    const a = Drive.Files.list(o);
    alle = alle.concat(a.files || []);
    seite = a.nextPageToken;
  } while (seite);
  return alle;
}

/** Nur Formulare aus dem Ordner, die über die App hochgeladen wurden. Google-Dokumente und Tabellen haben keine Prüfsumme. */
function formulare_() {
  return ordnerDateien_(ordner_()).filter(f => f.md5Checksum).sort((a, b) => new Date(b.createdTime) - new Date(a.createdTime));
}

function driveHolen_(pfad) {
  const a = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + pfad, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (a.getResponseCode() !== 200) throw new Error('Google Drive antwortet nicht (Code ' + a.getResponseCode() + ')');
  return a;
}

function dateiInhalt_(id) {
  const f = formulare_().find(x => x.id === id);
  if (!f) throw new Error('Die Datei liegt nicht mehr im Ordner.');
  const blob = driveHolen_(encodeURIComponent(id) + '?alt=media').getBlob();
  return { name: f.name, typ: blob.getContentType(), daten: Utilities.base64Encode(blob.getBytes()) };
}

function appFormulare() {
  schutz_();
  return formulare_().slice(0, 15).map(f => ({
    id: f.id, name: f.name, von: String(f.description || '').replace('Hochgeladen von ', ''), link: 'https://drive.google.com/file/d/' + f.id + '/view',
    kontakt: (f.appProperties || {}).kontakt || '', geschickt: (f.appProperties || {}).geschaeftsstelle || '',
  }));
}

/** Liest ein Formular per Texterkennung von Google Drive. Es wird nichts angelegt, das passiert erst nach deiner Kontrolle. */
function appFormularLesen(id) {
  schutz_();
  const f = formulare_().find(x => x.id === id);
  if (!f) throw new Error('Die Datei liegt nicht mehr im Ordner.');
  let kopie, text = '', fehler = '';
  try {
    kopie = Drive.Files.copy({ name: 'Texterkennung, wird gleich gelöscht', mimeType: 'application/vnd.google-apps.document', parents: [ordner_()] }, id, { ocrLanguage: 'de' });
    text = driveHolen_(encodeURIComponent(kopie.id) + '/export?mimeType=text%2Fplain').getContentText('UTF-8');
  } catch (err) {
    fehler = err.message;
  } finally {
    // Die Kopie enthält auch die Bankdaten, deshalb sofort endgültig weg damit
    if (kopie) try { Drive.Files.remove(kopie.id); } catch (err) { fehler += ' Bitte die Datei "Texterkennung" im Ordner von Hand löschen.'; }
  }
  return { kinder: formularDeuten_(text), fehler: fehler.trim() };
}

/** Sucht im erkannten Text nur nach dem, was der Kontakt braucht. Was nicht sicher erkannt wird, bleibt leer. */
function formularDeuten_(text) {
  const t = String(text || '').replace(/\r/g, '').replace(/[\u00a0\ufeff]/g, ' ');
  const teile = t.split(/Bitte in Druckschrift/i);
  const label = /Beitrittserkl/i.test(t) ? CONFIG.beitragLabel : CONFIG.probeLabel;
  const kinder = (teile.length > 1 ? teile.slice(1) : teile).map(x => ({ ...angaben_(x), label }));
  const gut = kinder.filter(k => k.vorname || k.mail || k.geburtstag || k.telefon);
  return gut.length ? gut.slice(0, 10) : [{ vorname: '', nachname: '', geburtstag: '', mail: '', telefon: '', label }];
}

function angaben_(teil) {
  // IBAN zuerst raus, sie darf nirgends auftauchen
  const alles = teil.replace(/\b[A-Z]{2}\s?\d{2}(?:[ ]?[0-9A-Z]){10,30}/g, ' ');
  const oben = alles.split(/Mit der Unterzeichnung|Einzugserm|Kontoinhaber/i)[0];
  const wort = "[\\p{L}][\\p{L}'’-]*";
  const istName = new RegExp('^' + wort + '(?: ' + wort + '){1,3}$', 'u');
  const zeilen = oben.split('\n').map(z => z.replace(/,/g, ' ').replace(/\s+/g, ' ').trim());
  let name = '';
  const i = zeilen.findIndex(z => /Vorname/i.test(z));
  if (i >= 0) {
    const rest = zeilen[i].replace(/^.*Vorname\s*(?:(?:und|\/)?\s*(?:Nach|Familien)?name)?\s*:?\s*/i, '');
    const feld = /Stra(ß|ss)e|Hausnummer|PLZ|Ort\b|Mail|Telefon|Geburt|Titel|Herr|Frau|Ich bin|Eltern/i;
    name = [rest].concat(rest ? [] : zeilen.slice(i + 1, i + 9)).find(z => istName.test(z) && !feld.test(z)) || '';
  }
  const w = name.split(' ');
  const mails = (alles.match(/[\w.+-]+[ ]*@[ ]*[\w-]+(?:[ ]*\.[ ]*[\w-]+)+/g) || []).map(m => m.replace(/ /g, '').toLowerCase())
    .filter(m => !CONFIG.eigeneDomains.some(d => m.endsWith('@' + d)));
  const datum = quelle => (quelle.match(/\d{1,2}[ ]*[.,][ ]*\d{1,2}[ ]*[.,][ ]*\d{4}/g) || []).map(d => d.replace(/ /g, '').split(/[.,]/))
    .map(d => d[0].padStart(2, '0') + '.' + d[1].padStart(2, '0') + '.' + d[2]).find(datumOk_) || '';
  const nachFeld = oben.split(/Geburtsdatum|Geburtstag/i)[1];
  const ohneDatum = oben.replace(/\d{1,2}[ ]*[.,][ ]*\d{1,2}[ ]*[.,][ ]*\d{4}/g, ' ');
  const telefon = (ohneDatum.match(/(?:\+|\b00|\b0)[\d \/()-]{6,20}\d/g) || []).map(n => n.replace(/\s+/g, ' ').trim()).find(n => { const z = n.replace(/\D/g, '').length; return z >= 8 && z <= 15; }) || '';
  return { vorname: name ? w.slice(0, -1).join(' ') : '', nachname: name ? w[w.length - 1] : '', geburtstag: datum(nachFeld || '') || datum(oben), mail: mails[0] || '', telefon };
}

function appFormularErledigt(id) {
  schutz_();
  Drive.Files.update({ appProperties: { kontakt: datum_(new Date()) } }, String(id));
}

/** Schickt gerade abgelegte Dateien in einer Mail an die Geschäftsstelle. Der Empfänger kommt immer aus CONFIG. */
function appAnGeschaeftsstelle(namen, dateien) {
  schutz_();
  const wer = String(namen || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!wer) throw new Error('Bitte den Namen des Kindes eintragen.');
  if (!Array.isArray(dateien) || !dateien.length) throw new Error('Keine Datei ausgewählt.');
  // Dateien aus der Liste kommen ohne Inhalt, der wird aus Drive geholt
  dateien = dateien.map(d => d.daten === undefined && d.id ? { ...d, ...dateiInhalt_(d.id) } : d);
  if (dateien.some(d => !['application/pdf', 'image/jpeg', 'image/png', 'image/heic'].includes(d.typ) || typeof d.daten !== 'string')) throw new Error('Nur PDF oder Foto.');
  if (dateien.reduce((n, d) => n + d.daten.length, 0) > 22000000) throw new Error('Zusammen zu groß für eine Mail (höchstens etwa 16 MB). Bitte aufteilen.');
  const g = CONFIG.geschaeftsstelle, ein = t => t.split('{namen}').join(wer);
  MailApp.sendEmail({
    to: g.mail, name: CONFIG.verein, replyTo: CONFIG.antwortAn, subject: betreff_(ein(g.betreff)), body: ein(g.text),
    attachments: dateien.map(d => Utilities.newBlob(Utilities.base64Decode(d.daten), d.typ, String(d.name).replace(/[\\/:*?"<>|\r\n]+/g, '-').slice(0, 120))),
  });
  dateien.forEach(d => {   // merken, damit die App vor doppeltem Verschicken warnen kann
    try { if (d.id) Drive.Files.update({ appProperties: { geschaeftsstelle: datum_(new Date()) } }, String(d.id)); } catch (err) { console.log('Vermerk ging nicht: ' + err.message); }
  });
  return { text: 'Beitrittserklärung für ' + wer + ' ging an ' + g.mail + '.' };
}

/** Von Hand ausführen: legt den Ordner an und versucht, Formular und Tabellen hineinzuschieben. */
function ordnerEinrichten() {
  schutz_();
  const ziel = ordner_();
  const props = PropertiesService.getScriptProperties();
  tabelle_();
  [['Formular', 'formId'], ['Tabelle Anmeldungen', 'tabelleId'], ['Tabelle Zusatzbeitrag', 'beitragId'], ['Schläger-Formular', 'schlaegerFormId'], ['Tabelle Schläger', 'schlaegerTabelleId']].forEach(([name, key]) => {
    const id = props.getProperty(key);
    if (!id) return;
    try {
      const alt = Drive.Files.get(id, { fields: 'parents' }).parents || [];
      if (!alt.includes(ziel)) Drive.Files.update({}, id, null, { addParents: ziel, removeParents: alt.join(',') });
      console.log(name + ' liegt im Ordner.');
    } catch (err) {
      console.log(name + ': bitte in Google Drive selbst in den Ordner ziehen. Das Script darf nur auf eigene Dateien zugreifen.');
    }
  });
  console.log('Ordner: ' + ordnerLink_(ziel));
}

function appKontaktAnlegen(zeile, stempel) {
  schutz_();
  return kontaktSperre_(() => {
    const k = kontaktAusZeile_(anmeldung_(zeile, stempel));
    const sheet = antworten_(tabelle_());
    sheet.getRange(zeile, spalten_(sheet).indexOf('Kontakt-ID') + 1).setValue(k.id);
    return { labels: labelsNach_(k.id, k.mitglied ? [] : [CONFIG.probeLabel], []), link: kontaktLink_(k.id), text: k.neu ? 'Kontakt angelegt.' : 'Den Kontakt gab es schon, er ist jetzt verknüpft.' };
  });
}

function appLabel(zeile, stempel, label, an) {
  schutz_();
  return kontaktSperre_(() => {
    const p = anmeldung_(zeile, stempel);
    if (!p.kontaktId) throw new Error('Für dieses Kind gibt es noch keinen Kontakt.');
    labelSetzen_(p.kontaktId, label, an === true);
    return { labels: labelsNach_(p.kontaktId, an === true ? [label] : [], an === true ? [] : [label]) };
  });
}

function appMitglied(zeile, stempel) {
  schutz_();
  return kontaktSperre_(() => {
    const p = anmeldung_(zeile, stempel);
    if (!p.kontaktId) throw new Error('Für dieses Kind gibt es noch keinen Kontakt.');
    labelSetzen_(p.kontaktId, CONFIG.beitragLabel, true);   // erst dazu, dann weg: so ist das Kind nie ohne Label
    labelSetzen_(p.kontaktId, CONFIG.probeLabel, false);
    return { labels: labelsNach_(p.kontaktId, [CONFIG.beitragLabel], [CONFIG.probeLabel]), text: 'Label ist jetzt ' + CONFIG.beitragLabel + '. Das Kind steht damit auch beim Zusatzbeitrag.' };
  });
}

// ---------- Zusatzbeitrag: eigene Tabelle, Personen kommen aus dem Label in Google Kontakte ----------

// ---------- Schläger: Formular, Bestellungen, Nachfrage nach 3 Wochen ----------

const S = {
  vorname: 'Vorname des Kindes',
  nachname: 'Nachname des Kindes',
  wahl: 'Welcher Schläger soll es sein?',
  extra: 'Dazu bestellen',
  mail: 'E-Mail-Adresse',
  notiz: 'Fragen oder Wünsche',
  ok: 'Einverständnis',
};
const NUR_ZUBEHOER = 'Keinen Schläger, nur Zubehör';
const S_HAKEN = ['Geld da', 'Bestellt', 'Ausgegeben'];

function schlaegerLink_() { return PropertiesService.getScriptProperties().getProperty('schlaegerUrl') || ''; }

/** Von Hand ausführen: legt Formular und Bestelltabelle an. Gibt es sie schon, werden nur Texte und Preise aktualisiert. */
function schlaegerEinrichten() {
  schutz_();
  const props = PropertiesService.getScriptProperties();
  const k = CONFIG.kauf;
  let form;
  if (props.getProperty('schlaegerFormId')) {
    form = FormApp.openById(props.getProperty('schlaegerFormId'));
  } else {
    form = FormApp.create('Schläger bestellen: ' + CONFIG.verein);
    form.addTextItem().setTitle(S.vorname).setRequired(true);
    form.addTextItem().setTitle(S.nachname).setRequired(true);
    form.addMultipleChoiceItem().setTitle(S.wahl).setRequired(true).setChoiceValues([NUR_ZUBEHOER]);
    form.addCheckboxItem().setTitle(S.extra).setChoiceValues(k.zubehoer);
    form.addTextItem().setTitle(S.mail).setHelpText('Hierhin schicken wir die Bestätigung.').setRequired(true)
      .setValidation(FormApp.createTextValidation().requireTextIsEmail().setHelpText('Bitte eine gültige E-Mail-Adresse eingeben.').build());
    form.addParagraphTextItem().setTitle(S.notiz).setHelpText('Freiwillig');
    form.addCheckboxItem().setTitle(S.ok).setRequired(true).setHelpText('Datenschutzhinweise: ' + CONFIG.datenschutz)
      .setChoiceValues(['Ich bin volljährig bzw. erziehungsberechtigt, möchte wie angegeben bestellen und bin einverstanden, dass die Angaben dafür gespeichert und per E-Mail genutzt werden.']);
    form.setPublished(true);
    props.setProperty('schlaegerFormId', form.getId());
  }

  form.setDescription('Hier könnt ihr einen Schläger für euer Kind bestellen. Bitte pro Kind ein Formular ausfüllen.\n\n' + k.hinweis + '\n\nSO GEHT ES WEITER\n' + k.ablauf);
  const frage = titel => form.getItems().find(i => i.getTitle() === titel);
  frage(S.wahl).setHelpText(k.angebote.map(a => a.name + ': ' + a.text).join('\n\n'));
  frage(S.wahl).asMultipleChoiceItem().setChoiceValues(k.angebote.map(a => a.name).concat(NUR_ZUBEHOER));
  frage(S.extra).asCheckboxItem().setChoiceValues(k.zubehoer);
  form.setConfirmationMessage('Danke für die Bestellung! Die Bestätigung kommt gleich per E-Mail. ' + k.ablauf);

  if (!props.getProperty('schlaegerTabelleId')) {
    const ss = SpreadsheetApp.create('Schläger Bestellungen');
    ss.setSpreadsheetLocale('de_DE');
    ss.setSpreadsheetTimeZone('Europe/Berlin');
    form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    props.setProperty('schlaegerTabelleId', ss.getId());
  }
  const ss = SpreadsheetApp.openById(props.getProperty('schlaegerTabelleId'));
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'beiSchlaeger')) {
    ScriptApp.newTrigger('beiSchlaeger').forSpreadsheet(ss).onFormSubmit().create();
  }
  props.setProperty('schlaegerUrl', form.getPublishedUrl());   // erst jetzt ist alles bereit

  console.log('Schläger-Formular:  ' + form.getPublishedUrl());
  console.log('Bearbeiten:         ' + form.getEditUrl());
  console.log('Bestellungen:       ' + ss.getUrl());
}

/** Läuft bei jeder Bestellung: Haken in der Tabelle, Bestätigung an die Eltern, Info an dich. */
function beiSchlaeger(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = e.range.getSheet();
    const zeile = e.range.getRow();
    let kopf = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
    const neu = ['Mail'].concat(S_HAKEN).filter(x => !kopf.includes(x));
    if (neu.length) {
      sheet.getRange(1, kopf.length + 1, 1, neu.length).setValues([neu]);
      sheet.setFrozenRows(1);
      kopf = kopf.concat(neu);
    }
    S_HAKEN.forEach(x => sheet.getRange(zeile, kopf.indexOf(x) + 1).insertCheckboxes());
    const werte = sheet.getRange(zeile, 1, 1, kopf.length).getValues()[0];
    const w = {};
    Object.keys(S).forEach(x => { w[x] = String(werte[kopf.indexOf(S[x])] || '').trim(); });
    const kind = (w.vorname + ' ' + w.nachname).replace(/\s+/g, ' ').replace(/https?:\S*|www\.\S*/gi, '').trim().slice(0, 80);
    const sachen = [w.wahl === NUR_ZUBEHOER ? '' : w.wahl, w.extra].filter(Boolean);
    const offen = sachen.some(x => /\b(ca\.|ab) ?\d/.test(x));   // Preis steht noch nicht genau fest

    const status = sheet.getRange(zeile, kopf.indexOf('Mail') + 1);
    try {
      const text = 'Hallo zusammen,\n\ndanke für eure Bestellung für ' + kind + ':\n' + (sachen.length ? liste_(sachen) : 'Es wurde nichts ausgewählt. Bitte füllt das Formular noch einmal aus.') + '\n\n' +
        (offen ? 'Den genauen Preis nennen wir euch noch, bitte wartet so lange mit dem Bezahlen.\n\n' : '') + CONFIG.kauf.ablauf +
        '\n\nStimmt etwas nicht oder habt ihr Fragen? Antwortet einfach auf diese Mail.\n\nSportliche Grüße\n' + CONFIG.signatur;
      MailApp.sendEmail({ to: w.mail, subject: betreff_('Schläger-Bestellung für ' + kind), body: text, htmlBody: mailHtml_(text), name: CONFIG.verein, replyTo: CONFIG.antwortAn });
      status.setValue('gesendet');
    } catch (err) {
      status.setValue('FEHLER: ' + err.message);
    }
    MailApp.sendEmail(CONFIG.infoAn || CONFIG.antwortAn, betreff_('Neue Schläger-Bestellung: ' + kind),
      'Kind: ' + kind + '\nBestellung: ' + (sachen.join(', ') || 'nichts ausgewählt') + '\nE-Mail: ' + w.mail + (w.notiz ? '\nFragen oder Wünsche: ' + w.notiz : '') +
      (offen ? '\n\nBitte den Eltern noch den genauen Preis nennen.' : '') + '\n\nTabelle: ' + sheet.getParent().getUrl());
  } finally {
    lock.releaseLock();
  }
}

/** Ist das erste Training lange genug her und noch nichts erledigt? Ohne Termin zählt der Tag der Anmeldung. */
function faellig_(p, heute) {
  if (p.nachfrage || !p.mail || (p.schlaegerAm && p.anmeldeAm)) return false;
  const m = p.start.match(/(\d{2})\.(\d{2})\.(\d{4})/);
  if (!m && !/^\d+$/.test(p.stempel)) return false;
  const ab = m ? m[3] + '-' + m[2] + '-' + m[1] : iso_(new Date(Number(p.stempel)));
  return iso_(tag_(ab, CONFIG.nachfrage.nachWochen * 7)) <= heute;
}

/** Eine Mail pro Tag an dich, mit allen Kindern, die heute dran sind. An die Eltern geht erst etwas, wenn du in der App auf Senden tippst. */
function nachfragen_() {
  if (!CONFIG.nachfrage.nachWochen) return;
  let dran = leute_().filter(p => faellig_(p, iso_(new Date())));
  if (!dran.length) return;
  try { dran = mitLabels_(dran); } catch (err) { console.log('Labels nicht geladen: ' + err.message); }
  const mitglied = p => (p.labels || []).includes(CONFIG.beitragLabel);
  dran = dran.filter(p => !(mitglied(p) && p.schlaegerAm));
  if (!dran.length) return;
  const url = CONFIG.nachfrage.appLink || PropertiesService.getScriptProperties().getProperty('appUrl') || '';
  const zeilen = dran.map(p => ({
    name: p.name.trim() || p.mail, link: url ? url + '?kind=' + p.stempel : '',
    info: [p.start ? 'Start: ' + p.start : 'Angemeldet am ' + datum_(new Date(Number(p.stempel))), p.proben.filter(Boolean).length + ' von ' + p.proben.length + ' Probetrainings abgehakt',
      mitglied(p) ? 'Schon Mitglied (Label ' + CONFIG.beitragLabel + ')' : 'Noch nicht als Mitglied markiert', p.schlaegerAm ? 'Schläger-Formular ging am ' + p.schlaegerAm + ' raus' : ''].filter(Boolean),
  }));
  const frage = 'Seit ' + CONFIG.nachfrage.nachWochen + ' Wochen dabei: Ist das Kind schon angemeldet, und braucht es einen Schläger?';
  const hinweis = url ? 'Der Knopf öffnet deine App mit der fertigen Mail. Verschickt wird erst, wenn du dort auf Senden tippst.' : 'Öffne deine App > Anmeldungen. Bei diesen Kindern steht die Nachfrage.';
  MailApp.sendEmail({
    to: CONFIG.infoAn || CONFIG.antwortAn, name: CONFIG.verein,
    subject: betreff_('Angemeldet? Schläger? ' + (zeilen.length === 1 ? zeilen[0].name : zeilen.length + ' Kinder')),
    body: frage + '\n\n' + zeilen.map(z => z.name + '\n' + z.info.join('\n') + (z.link ? '\nJa, Mail vorbereiten: ' + z.link : '')).join('\n\n') + '\n\n' + hinweis,
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;max-width:600px;color:#14242f"><p>' + frage + '</p>' +
      zeilen.map(z => '<div style="border:1px solid #cfdae1;border-radius:10px;padding:16px;margin:0 0 14px"><b>' + esc_(z.name) + '</b><br>' + z.info.map(esc_).join('<br>') +
        (z.link ? '<br><a href="' + esc_(z.link) + '" style="display:inline-block;margin-top:12px;padding:12px 18px;background:#0b5c8f;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold">Ja, Mail vorbereiten</a>' : '') + '</div>').join('') +
      '<p style="color:#566874;font-size:14px">' + hinweis + '</p></div>',
  });
  dran.forEach(p => merken_(p.zeile, p.stempel, { Nachfrage: 'offen seit ' + datum_(new Date()) }));
}

function merken_(zeile, stempel, werte) {
  const sheet = antworten_(tabelle_());
  const kopf = spalten_(sheet);
  if (stempel_(sheet.getRange(zeile, 1).getValue()) !== stempel) throw new Error('Die Tabelle hat sich geändert. Bitte die Seite neu laden.');
  Object.keys(werte).forEach(s => sheet.getRange(zeile, kopf.indexOf(s) + 1).setValue(werte[s]));
}

function pruefeNachricht_(d) {
  const betreff = String(d.betreff || '').replace(/\s+/g, ' ').trim(), text = String(d.text || '').trim();
  if (!d.mitglied && !d.schlaeger) throw new Error('Bitte mindestens einen Punkt auswählen.');
  if (!betreff || !text) throw new Error('Bitte Betreff und Text ausfüllen.');
  if (d.schlaeger && !schlaegerLink_()) throw new Error('Das Schläger-Formular gibt es noch nicht. Bitte einmal "schlaegerEinrichten" ausführen.');
  if (d.schlaeger && !text.includes(schlaegerLink_())) throw new Error('Im Text fehlt der Link zum Schläger-Formular.');
  return { betreff, text };
}

/** Schickt Schläger-Formular und/oder Vereinsanmeldung an die Eltern eines Kindes. Adresse kommt immer aus der Tabelle. */
function appNachricht(zeile, stempel, d) {
  schutz_();
  const p = anmeldung_(zeile, stempel);
  const { betreff, text } = pruefeNachricht_(d);
  if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(p.mail.trim())) throw new Error('Bei diesem Kind steht keine gültige E-Mail-Adresse.');
  infoMail_([p.mail.trim()], betreff_(betreff), text);
  const heute = datum_(new Date()), werte = { Nachfrage: 'erledigt am ' + heute };
  if (d.schlaeger) werte['Schläger-Mail'] = heute;
  if (d.mitglied) werte['Anmelde-Mail'] = heute;
  // Ging vorab nur das Schläger-Formular raus, kommt die Nachfrage nach 3 Wochen trotzdem noch
  if (!p.nachfrage && !(d.schlaeger && d.mitglied)) delete werte.Nachfrage;
  let zusatz = '';
  try { merken_(zeile, stempel, werte); } catch (err) { zusatz = ' Das Datum ließ sich aber nicht in der Tabelle vermerken.'; }
  return { text: 'Mail ging an ' + p.mail.trim() + '.' + zusatz, schlaegerAm: d.schlaeger ? heute : p.schlaegerAm, anmeldeAm: d.mitglied ? heute : p.anmeldeAm, nachfrage: werte.Nachfrage || p.nachfrage };
}

// ---------- Mitglieder: alle Kontakte mit einem Vereinslabel ----------

function mitglieder_(nurId) {
  const alle = labels_(), name = {};
  alle.forEach(g => { name[g.resourceName] = g.name; });
  const wichtig = CONFIG.labelAuswahl.filter(l => l !== CONFIG.probeLabel);
  let ids = [nurId];
  if (!nurId) {
    ids = [...new Set([].concat(...alle.filter(g => wichtig.includes(g.name) && g.memberCount)
      .map(g => People.ContactGroups.get(g.resourceName, { maxMembers: g.memberCount }).memberResourceNames || [])))];
  }
  const liste = [];
  for (let i = 0; i < ids.length; i += 200) {
    const a = People.People.getBatchGet({ resourceNames: ids.slice(i, i + 200), personFields: 'names,emailAddresses,memberships' });
    (a.responses || []).forEach(x => {
      const p = x.person;
      if (!p) return;
      const n = p.names && p.names.length ? p.names[0] : {};
      const labels = (p.memberships || []).map(m => m.contactGroupMembership && name[m.contactGroupMembership.contactGroupResourceName]).filter(Boolean);
      if (!labels.some(l => wichtig.includes(l))) return;
      liste.push({
        id: x.requestedResourceName || p.resourceName, vorname: n.givenName || (n.familyName ? '' : n.displayName) || '', nachname: n.familyName || '', name: n.displayName || '',
        mails: [...new Set((p.emailAddresses || []).map(m => String(m.value || '').trim()).filter(m => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(m)))], labels,
      });
    });
  }
  return liste;
}

function appMitglieder() {
  schutz_();
  return mitgliederListe_();
}

function mitgliederListe_() {
  const props = PropertiesService.getScriptProperties().getProperties();
  const ausTabelle = {};   // Schläger-Mails aus der Zeit als Probetraining-Kind
  try { leute_().forEach(p => { if (p.kontaktId && p.schlaegerAm) ausTabelle[p.kontaktId] = p.schlaegerAm; }); } catch (err) { console.log(err.message); }
  return mitglieder_().sort((a, b) => (a.nachname || a.vorname).localeCompare(b.nachname || b.vorname, 'de') || a.vorname.localeCompare(b.vorname, 'de'))
    .map(p => ({ mid: p.id, vorname: p.vorname, name: p.name, mail: p.mails.join(', '), labels: p.labels, link: kontaktLink_(p.id), schlaegerAm: props['schlaeger_' + p.id] || ausTabelle[p.id] || '' }));
}

/** Adressen kommen immer frisch aus Google Kontakte, alle Adressen des Kindes stehen im BCC. */
function appMitgliedNachricht(id, d) {
  schutz_();
  const { betreff, text } = pruefeNachricht_({ ...d, mitglied: false });
  const p = mitglieder_(String(id))[0];
  return mitgliedMail_(p, betreff, text);
}

function mitgliedMail_(p, betreff, text, von) {
  if (!p) throw new Error('Diesen Kontakt gibt es nicht mehr. Bitte aktualisieren.');
  if (!p.mails.length) throw new Error('Bei diesem Kontakt steht keine gültige E-Mail-Adresse.');
  infoMail_(p.mails.slice(0, 10), betreff_(betreff), text, [], von);
  const heute = datum_(new Date());
  let zusatz = '';
  try { PropertiesService.getScriptProperties().setProperty('schlaeger_' + p.id, heute); } catch (err) { zusatz = ' Das Datum ließ sich aber nicht vermerken.'; }
  return { text: 'Mail ging an ' + p.mails.slice(0, 10).join(', ') + '.' + zusatz, schlaegerAm: heute, anmeldeAm: '', nachfrage: '' };
}

/** Trainer mit mitglieder: true. Private Labels bleiben verborgen, Adressen gibt es nur mit adressen: true. */
function trainerMitglieder(sitz) {
  const person = trainerOk_(sitz);
  if (!person) return { abgemeldet: true };
  if (person.mitglieder !== true) throw new Error('Kein Zugriff.');
  const erlaubt = CONFIG.labelAuswahl.filter(l => l !== CONFIG.probeLabel);
  return {
    bereit: !!schlaegerLink_(), labels: erlaubt,
    liste: mitgliederListe_().map(p => ({
      mid: p.mid, name: p.name || '(ohne Namen)', labels: p.labels.filter(l => erlaubt.includes(l)), hatMail: !!p.mail,
      mail: person.adressen === true ? p.mail : '', schlaegerAm: p.schlaegerAm, ...schlaegerText_(p.vorname, person),
    })),
  };
}

function schlaegerText_(vorname, person) {
  const n = CONFIG.nachfrage;
  const f = t => t.split('{name}').join(vorname.trim() || 'euer Kind').split('{link}').join(schlaegerLink_());
  return { betreff: f(n.betreffSchlaeger), text: f([n.anfang, n.schlaeger, n.ende].join('\n\n')).replace(signaturRe_(), person.name) };
}

/** Trainer wählen nur die Person. Text und Adresse kommen immer von hier, nie aus dem Browser. */
function trainerSchlaeger(sitz, id) {
  const person = trainerOk_(sitz);
  if (!person) return { abgemeldet: true };
  if (person.mitglieder !== true) throw new Error('Kein Zugriff.');
  if (!schlaegerLink_()) return { ok: false, text: 'Das Schläger-Formular gibt es noch nicht.' };
  return mitSperre_(() => {
    const p = mitglieder_(String(id))[0];
    if (!p) return { ok: false, text: 'Diesen Kontakt gibt es nicht mehr. Bitte aktualisieren.' };
    if (!p.mails.length) return { ok: false, text: 'Zu dieser Person gibt es keine E-Mail-Adresse.' };
    const heute = datum_(new Date());
    if (PropertiesService.getScriptProperties().getProperty('schlaeger_' + p.id) === heute) return { ok: false, text: 'Das Formular ging heute schon raus.' };
    if (!trainerZaehlen_('schlaeger_' + person.mail, CONFIG.trainerSchlaegerProTag)) {
      return { ok: false, text: 'Tageslimit erreicht: höchstens ' + CONFIG.trainerSchlaegerProTag + ' Schläger-Mails pro Tag.' };
    }
    const t = schlaegerText_(p.vorname, person);
    mitgliedMail_(p, t.betreff, t.text, person);
    return { ok: true, text: 'Schläger-Formular für ' + (p.name || 'die Person') + ' ist verschickt.', schlaegerAm: heute };
  });
}

function appMitgliedLabel(id, label, an) {
  schutz_();
  if (!CONFIG.labelAuswahl.includes(label)) throw new Error('Dieses Label ist nicht freigegeben.');
  return kontaktSperre_(() => {
    if (!mitglieder_(String(id)).length) throw new Error('Diesen Kontakt gibt es nicht mehr. Bitte aktualisieren.');
    labelSetzen_(String(id), label, an === true);
    return { labels: labelsNach_(String(id), an === true ? [label] : [], an === true ? [] : [label]) };
  });
}

function appNachfrageErledigt(zeile, stempel) {
  schutz_();
  const wert = 'erledigt am ' + datum_(new Date());
  merken_(zeile, stempel, { Nachfrage: wert });
  return { nachfrage: wert };
}

const BEITRAG_KOPF = ['Name', 'Vorname', 'E-Mail', 'Bezahlt', 'Geändert am', 'Geändert von', 'Im Label', 'Kontakt-ID'];

/** Von Hand ausführen: legt die Tabelle an und zeigt den Link, z. B. um sie direkt mit der Kasse zu teilen. */
function zusatzbeitragEinrichten() {
  schutz_();
  const n = beitragDaten_().liste.length;
  console.log(n + ' Personen im Zusatzbeitrag ' + CONFIG.beitragZeitraum + '. Tabelle: ' + beitragBlatt_().getParent().getUrl());
}

function beitragBlatt_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('beitragId');
  const ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create('Zusatzbeitrag Tischtennis Jugend');
  if (!id) {
    ss.setSpreadsheetLocale('de_DE');
    ss.setSpreadsheetTimeZone('Europe/Berlin');
    props.setProperty('beitragId', ss.getId());
  }
  const name = CONFIG.beitragZeitraum.replace(/[\/\\?*\[\]:]/g, '-');
  let t = ss.getSheetByName(name);
  if (!t) {
    t = ss.insertSheet(name, 0);
    t.getRange(1, 1, 1, BEITRAG_KOPF.length).setValues([BEITRAG_KOPF]).setFontWeight('bold');
    t.setFrozenRows(1);
    t.setColumnWidth(3, 260);
    t.hideColumns(BEITRAG_KOPF.length);
  }
  return t;
}

/** Führendes = + - @ entschärfen, sonst würde ein Name in der Tabelle als Formel ausgeführt. */
function zelle_(x) { return /^[=+\-@']/.test(String(x)) ? "'" + x : String(x); }

function beitragDaten_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw new Error('Gerade ist viel los. Bitte gleich nochmal versuchen.');
  try {
    const kontakte = labelKontakte_(CONFIG.beitragLabel);
    const t = beitragBlatt_();
    const da = t.getDataRange().getValues().slice(1)
      .map((z, i) => ({ zeile: i + 2, z: z.map(v => istDatum_(v) ? datum_(v) : String(v)) }));
    const gleich = (z, k) => (k.nachname + k.vorname) && z[0].toLowerCase() === k.nachname.toLowerCase() && z[1].toLowerCase() === k.vorname.toLowerCase();
    const benutzt = new Set();
    const neu = [], liste = [];
    // Erst über die Kontakt-ID zuordnen, danach über den Namen (z. B. wenn Google Kontakte zusammengeführt hat)
    const treffer = new Map();
    kontakte.forEach(k => { const r = da.find(d => d.z[7] === k.id); if (r) { treffer.set(k, r); benutzt.add(r); } });
    kontakte.filter(k => !treffer.has(k)).forEach(k => {
      const r = da.find(d => !benutzt.has(d) && gleich(d.z, k));
      if (r) { treffer.set(k, r); benutzt.add(r); }
    });
    kontakte.forEach(k => {
      const mail = k.mails.join(', ');
      const r = treffer.get(k);
      if (!r) {
        neu.push([k.nachname, k.vorname, mail, 'nein', '', '', 'ja', k.id].map(zelle_));
        liste.push({ id: k.id, nachname: k.nachname, vorname: k.vorname, mail, bezahlt: false, am: '', von: '' });
        return;
      }
      // Bezahlt, Datum und Name hier nie überschreiben
      if (r.z[0] !== k.nachname || r.z[1] !== k.vorname || r.z[2] !== mail) {
        t.getRange(r.zeile, 1, 1, 3).setValues([[k.nachname, k.vorname, mail].map(zelle_)]);
      }
      if (r.z[6] !== 'ja' || r.z[7] !== k.id) t.getRange(r.zeile, 7, 1, 2).setValues([['ja', k.id]]);
      liste.push({ id: k.id, nachname: k.nachname, vorname: k.vorname, mail,
        bezahlt: r.z[3].trim().toLowerCase() === 'ja', am: r.z[4], von: r.z[5] });
    });
    // Wer nicht mehr im Label ist, bleibt zur Nachvollziehbarkeit in der Tabelle, aber nicht in der App
    da.filter(d => !benutzt.has(d) && d.z[6] !== 'nein').forEach(d => t.getRange(d.zeile, 7).setValue('nein'));
    if (neu.length) {
      const start = t.getLastRow() + 1;
      t.getRange(start, 1, neu.length, BEITRAG_KOPF.length).setValues(neu);
      t.getRange(start, 4, neu.length, 1).setDataValidation(
        SpreadsheetApp.newDataValidation().requireValueInList(['ja', 'nein'], true).setAllowInvalid(false).build());
    }
    liste.sort((a, b) => (a.nachname || a.vorname).localeCompare(b.nachname || b.vorname, 'de') || a.vorname.localeCompare(b.vorname, 'de'));
    return { zeitraum: CONFIG.beitragZeitraum, liste };
  } finally {
    lock.releaseLock();
  }
}

function beitragSetzen_(id, bezahlt, wer) {
  if (typeof id !== 'string' || !id || typeof bezahlt !== 'boolean') throw new Error('Ungültige Angabe.');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw new Error('Gerade ist viel los. Bitte gleich nochmal versuchen.');
  try {
    const t = beitragBlatt_();
    const i = t.getDataRange().getValues().findIndex((z, n) => n > 0 && String(z[7]) === id && z[6] === 'ja');
    if (i < 0) throw new Error('Person nicht gefunden. Bitte aktualisieren.');
    const am = datum_(new Date());
    t.getRange(i + 1, 4, 1, 3).setValues([[bezahlt ? 'ja' : 'nein', am, zelle_(wer)]]);
    return { ok: true, am, von: wer };
  } finally {
    lock.releaseLock();
  }
}

function appBeitrag() { schutz_(); return beitragDaten_(); }
function appBeitragSetzen(id, bezahlt) { schutz_(); return beitragSetzen_(id, bezahlt, 'Jugendleiter'); }

function trainerBeitrag(sitz) {
  const p = trainerOk_(sitz);
  if (!p) return { abgemeldet: true };
  if (p.beitrag !== true) throw new Error('Kein Zugriff.');
  return beitragDaten_();
}
function trainerBeitragSetzen(sitz, id, bezahlt) {
  const p = trainerOk_(sitz);
  if (!p) return { abgemeldet: true };
  if (p.beitrag !== true) throw new Error('Kein Zugriff.');
  return beitragSetzen_(id, bezahlt, p.name);
}

function stempel_(v) { return istDatum_(v) ? String(v.getTime()) : String(v || ''); }

function bestaetigung_(w) {
  const c = CONFIG;
  let termin = 'Dein erstes Probetraining: <b>' + esc_(w.start) + '</b>';
  if (istDatum_(w.start)) {   // Anmeldungen aus der Zeit mit freiem Datumsfeld
    const iso = iso_(w.start);
    termin = c.zeiten[wochentag_(iso)] && !frei_(iso)
      ? 'Dein erstes Probetraining: <b>' + termin_(iso) + '</b>'
      : 'Am gewählten Datum (' + datum_(w.start) + ') ist <b>kein Anfängertraining</b>. ' +
        'Der nächste Termin ist <b>' + termine_(1)[0] + '</b>. Passt das? Antworte einfach kurz auf diese Mail.';
  }
  const ul = a => '<ul>' + a.map(x => '<li>' + x + '</li>').join('') + '</ul>';

  const html = '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;max-width:640px">' +
    '<p>Hallo ' + esc_(w.vorname) + ',</p>' +
    '<p>danke für deine Anmeldung zum Anfängertraining, wir freuen uns auf dich!</p>' +
    '<p>' + termin + '</p>' +
    '<p>Du kannst bis zu ' + c.probetrainings + ' Mal zum Probetraining kommen. Unsere Anfängerzeiten:</p>' +
    ul(Object.values(c.zeiten)) +
    '<p><b>Bitte mitbringen</b></p>' + ul(c.mitbringen) +
    '<p style="background:#fff8e1;padding:12px;border-left:4px solid #f9ab00"><b>' + c.schlaegerTitel + '</b><br>' + c.schlaeger + '</p>' +
    '<p><b>Treffpunkt</b><br>' + c.adresse + '<br><a href="' + c.maps + '">In Google Maps öffnen</a><br>' + c.anfahrt + '</p>' +
    '<p style="background:#fdecea;padding:12px;border-left:4px solid #c5221f"><b>Wichtig:</b> ' + c.puenktlich + '</p>' +
    '<p><img src="cid:karte2" alt="Karte: Treffpunkt" width="600" style="max-width:100%"></p>' +
    '<p><img src="cid:karte1" alt="Karte: Fußweg vom Bahnhof zum Treffpunkt" width="480" style="max-width:100%"></p>' +
    '<p>Kannst du doch nicht kommen oder hast Fragen? Antworte einfach auf diese Mail.</p>' +
    '<p>Sportliche Grüße<br>' + c.verein + '</p></div>';

  MailApp.sendEmail({
    to: w.mail,
    subject: betreff_('Dein Probetraining im Tischtennis'),
    htmlBody: html,
    name: c.verein,
    replyTo: c.antwortAn,
    inlineImages: { karte1: bild_('karte1'), karte2: bild_('karte2') },
  });
}

/** Trennt das Script vom alten Formular. Formular und Tabelle selbst bleiben in Drive liegen. */
function zuruecksetzen() {
  schutz_();
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  PropertiesService.getScriptProperties().deleteProperty('formId').deleteProperty('tabelleId');
}

function liste_(a) { return a.map(x => '• ' + x).join('\n'); }
function datum_(d) { return Utilities.formatDate(d, 'Europe/Berlin', 'dd.MM.yyyy'); }
function esc_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function bild_(name) {
  return Utilities.newBlob(Utilities.base64Decode(BILDER[name]), 'image/jpeg', name + '.jpg');
}


function signaturRe_() {
  return new RegExp(CONFIG.signatur.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$');
}
