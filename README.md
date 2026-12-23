# WuzlkingZ ⚽

Kicker-Liga fürs Büro: 2 gegen 2, bis 10 Tore. Spiele eintragen, Elo-Rangliste, Statistiken, Archiv.

## Handy-Version (Testversion)

Die Dateien im Hauptverzeichnis sind eine Web-App (PWA):

| Datei | Zweck |
|---|---|
| `index.html` | die App |
| `sw.js` | Offline-Cache (App startet auch ohne Empfang) |
| `manifest.webmanifest`, `icon*.png`, `icon.svg` | Name und Icon für „Zum Startbildschirm hinzufügen“ |

**Speicherarten**
- **Testmodus:** Daten bleiben nur auf dem jeweiligen Handy.
- **Cloud-Liga (Firebase Firestore):** gemeinsame Liga für alle. Projekt-ID, API-Key und Liga-Code werden in der App unter ⚙️ Mehr eingetragen und sind **nicht** in diesem Repository gespeichert.

Firestore-Regeln:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /ligen/{code} {
      allow get, create, update: if code.size() >= 12;
      allow list, delete: if false;
    }
  }
}
```

## Dart-Turnier

`dart.html` ist eine eigenständige Seite für K.-o.-Turniere mit beliebig vielen Spielern (ab 2). Freilose werden automatisch vergeben. Alle Daten bleiben lokal im Browser des Handys.

## Badminton-Runde

`badminton/` ist eine eigenständige Web-App für Badminton: 2 gegen 2 (4–8 Spieler, Standard bis 21) oder 1 gegen 1 (2–8 Spieler, Standard bis 7), immer mit 2 Punkten Abstand. Punktzahl und 1 oder 2 Gewinnsätze sind einstellbar, eine Runde lässt sich vorzeitig abbrechen. Eine Runde enthält jede mögliche Begegnung genau einmal, danach startet automatisch die nächste.

- **Gemeinsam nutzen:** unter „Mehr“ Projekt-ID und Web-API-Key des Firebase-Projekts eintragen und den Einladungslink verschicken. Mitspieler öffnen ihn oder fügen ihn in der App ein (nötig am iPhone, wenn die App am Startbildschirm liegt). Es gelten dieselben Firestore-Regeln wie oben; die Gruppe liegt als eigenes Dokument neben der Kicker-Liga. Der Link enthält den Zugang: Wer ihn hat, kann eintragen.
- **Tests:** `node --test badminton/test/logik.test.js`

## Desktop-Version

`desktop/kicker.html` ist die Version fürs Netzlaufwerk (Edge/Chrome, speichert in `kicker-daten.json` im selben Ordner). Sie wird hier nur als Sicherung aufbewahrt.

Beide Versionen verwenden dasselbe Datenformat. Export/Import funktioniert in beide Richtungen.
