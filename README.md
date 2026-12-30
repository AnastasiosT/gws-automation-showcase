# Google Workspace automation showcase

A real Google Apps Script app I built and run for the youth department of my table tennis club,
published here as a **sanitized showcase**: all names, email addresses, IDs and maps are replaced with
placeholders. The production version runs privately.

It turns a volunteer's admin work (trial trainings, parent emails, trainer access, equipment orders,
membership paperwork) into one small web app on top of Google Workspace.

## What it automates

| Area | How |
| --- | --- |
| **Sign-up for trial trainings** | Google Form + Sheet are created by one setup function. Each sign-up gets a confirmation mail with dates, what to bring and a map, and the child is added to Google Contacts with a label. |
| **Training calendar logic** | Next training dates are calculated from weekdays, school holidays and public holidays in the config. |
| **Parent communication** | Web app to send info mails to groups or contact labels, with templates, preview and test mail. Holiday mails are prepared as Gmail drafts 7 days in advance. |
| **Follow-ups** | A daily trigger reminds the youth leader after a few weeks and drafts the "membership and racket" follow-up for parents. |
| **Trainer access** | Separate trainer view with login code by email, per-person permissions (send, see addresses, fees, members) and daily rate limits. Only predefined groups can be emailed, never free addresses. |
| **Equipment orders** | Racket order form with automatic confirmation mail to parents. |
| **Paperwork** | Scanned registration forms are uploaded to Drive; contact details are pre-filled from the text and the form is forwarded to the club office on one click. |
| **Fees** | Season tab to track who paid the extra fee, with CSV export for the treasurer. |

## Stack

Google Apps Script (V8), Google Forms, Sheets, Gmail, Drive and People API, HTML Service web apps,
time-driven and form/edit triggers, `LockService`, `PropertiesService`, deployed with
[clasp](https://github.com/google/clasp).

Design choices worth noting:

- **All settings in one file** (`Einstellungen.js`): trainers, prices, texts, holidays. A non-developer can maintain it.
- **Least privilege for helpers:** trainers log in with a one-time code and only see what their role allows.
- **Guard rails:** locks against double sends, rate limits per person, test mail before every send.

## Structure

```
youth-training-app/
├── Einstellungen.js     settings (placeholders in this version)
├── Code.js              all logic: setup, triggers, mail, contacts, trainer view
├── Seite.html           web app for the youth leader
├── Trainer.html         trainer view
├── Zusatzbeitrag.html   fee tab, used in both views
├── Bilder.js            map images for form and mail (placeholders here)
└── appsscript.json      manifest with scopes and advanced services
```

The app's UI and texts are in German, because the club is.

## Run your own copy

1. `npm i -g @google/clasp`, then `clasp login`
2. Create an Apps Script project, copy `.clasp.json.example` to `.clasp.json` and set your script ID
3. Fill in `Einstellungen.js`, then `clasp push`
4. Run `einrichten` once in the editor, then deploy two web app versions (owner and trainer view)
