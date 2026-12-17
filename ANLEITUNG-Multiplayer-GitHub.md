# Multiplayer auf GitHub Pages einrichten

**Kurz:** GitHub Pages liefert nur Dateien aus und hat keine Datenbank. Der Multiplayer braucht aber einen gemeinsamen Speicher für Rangliste, Chat, Spielermarkt und Allianzen. Du nutzt dafür **Firebase Firestore** (kostenloser „Spark“-Tarif). Das Spiel ist schon vorbereitet. Du brauchst nur das Firebase-Projekt und die Datei `net.js`.

> Hinweis: Ich konnte diese Anbindung nicht mit einem echten Firebase-Projekt ausprobieren. Der Ablauf ist sauber geprüft, aber teste ihn zuerst mit zwei Browsern, bevor du den Link weitergibst.

## Was du brauchst
- die Dateien `index.html` und `net.js` (aus diesem Paket)
- ein GitHub-Konto und ein Google-Konto
- 20 Minuten

## Schritt 1: Repository und GitHub Pages
1. Neues Repository auf GitHub anlegen (z. B. `oil-tycoon`), öffentlich.
2. `index.html` und `net.js` in den Hauptordner hochladen.
3. **Settings → Pages**: Source „Deploy from a branch“, Branch `main`, Ordner `/ (root)`, speichern.
4. Nach ca. einer Minute ist das Spiel unter `https://DEINNAME.github.io/oil-tycoon/` erreichbar. Diese Adresse brauchst du in Schritt 4.

## Schritt 2: Firebase-Projekt anlegen
1. Auf https://console.firebase.google.com ein neues Projekt erstellen (Google Analytics kannst du ausschalten).
2. **Build → Authentication → Los geht's → Anmeldemethode → Anonym** aktivieren und speichern.
3. **Build → Firestore Database → Datenbank erstellen**. Standort in deiner Nähe (z. B. `eur3`), Modus „Produktionsmodus“.
4. **Projekteinstellungen (Zahnrad) → Allgemein → Meine Apps → Web (</>)**: App registrieren. Du siehst jetzt ein Objekt `firebaseConfig` mit `apiKey`, `authDomain`, `projectId` und `appId`.

## Schritt 3: Konfiguration in `net.js` eintragen
Öffne `net.js` und ersetze die vier Platzhalter (`DEIN_API_KEY`, `DEIN_PROJEKT`, `DEINE_APP_ID`) durch deine Werte. Der Schlüssel darf öffentlich im Code stehen, der Schutz kommt aus den Regeln in Schritt 5 und der Domain-Freigabe in Schritt 4.

## Schritt 4: Domain freigeben
**Authentication → Einstellungen → Autorisierte Domains → Domain hinzufügen:** `DEINNAME.github.io`.
Optional und empfohlen: In der Google Cloud Console (APIs & Dienste → Anmeldedaten) den API-Schlüssel auf den HTTP-Referrer `https://DEINNAME.github.io/*` beschränken.

## Schritt 5: Sicherheitsregeln setzen
**Firestore → Regeln**, alles ersetzen durch:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    match /league/{uid} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == uid;
    }
    match /members/{uid} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == uid;
    }
    match /chat/{id} {
      allow read: if request.auth != null;
      allow create: if request.auth != null
        && request.resource.data.u == request.auth.uid
        && request.resource.data.x is string
        && request.resource.data.x.size() <= 120;
    }
    match /trades/{id} {
      allow read: if request.auth != null;
      allow create, update, delete: if request.auth != null;
    }
  }
}
```
Dann „Veröffentlichen“. Die Regeln entsprechen denen der Claude-Version: Jeder schreibt nur seinen eigenen Ranglisten- und Allianz-Eintrag. Beim Spielermarkt darf jeder Angebote anlegen und annehmen.

## Schritt 6: `net.js` in `index.html` einbinden
Öffne `index.html` in einem Texteditor, suche `</body>` und füge direkt davor diese Zeile ein:

```html
<script type="module" src="net.js"></script>
```
Speichern und hochladen (Commit). Das Spiel wartet beim Start bis zu 10 Sekunden auf die Anbindung. Es braucht keine weiteren Änderungen.

## Schritt 7: Testen
1. Seite in **zwei verschiedenen Browsern** (oder einmal normal, einmal privat) öffnen.
2. Beim Start erscheint unter der Schwierigkeit das Häkchen **„🌍 Liga-Modus: gemeinsame Uhr“**. Wenn nicht, ist die Anbindung nicht aktiv (siehe Fehlersuche).
3. In beiden Fenstern ein Unternehmen wählen. Den **Stiftbecher** im Büro anklicken (🏆 Liga): Rangliste, Allianz, Spielermarkt, Chat.
4. Im Chat etwas schreiben, es muss im anderen Fenster erscheinen. Dann ein Öl-Angebot im Spielermarkt einstellen und im anderen Fenster kaufen.

## Einstellungen im Spiel
Suche in `index.html` (Strg+F):
- `const EPOCH=Date.UTC(2026,11,14)` ist der Startzeitpunkt der gemeinsamen Uhr (Jahr, Monat 0 bis 11, Tag).
- `DAYMS=120000` ist die Länge eines Spieltags in Millisekunden (120000 = 2 Minuten).
- `const SEASON=2` ändert die Spielwelt. Wenn du die Zahl erhöhst, starten alle Spieler mit einer neuen Welt und alten Spielständen.

Ändere diese Werte nur, bevor Spieler anfangen. Alle Spieler müssen dieselbe Datei verwenden.

## Fehlersuche
| Problem | Lösung |
|---|---|
| Kein Liga-Modus-Häkchen, Liga sagt „nicht aktiv“ | Browser-Konsole (F12) öffnen. Steht dort „Multiplayer-Anbindung fehlgeschlagen“? Dann Konfiguration, Anonym-Anmeldung und Domain-Freigabe prüfen. |
| `auth/unauthorized-domain` | Schritt 4: Domain `DEINNAME.github.io` bei Autorisierte Domains eintragen. |
| `Missing or insufficient permissions` | Regeln aus Schritt 5 prüfen und veröffentlichen. |
| `auth/operation-not-allowed` | Anonyme Anmeldung in Authentication aktivieren. |
| Änderungen nicht sichtbar | Nach dem Hochladen 1 bis 2 Minuten warten und mit Strg+F5 neu laden. |
| `net.js` wird nicht geladen | Muss im selben Ordner wie `index.html` liegen. Die Seite muss über `https://…github.io/…` geöffnet werden, nicht als Datei. |

## Grenzen, die du kennen solltest
- **Namen:** Anonyme Anmeldung kennt keine Namen. Spieler erscheinen als „Spieler“, bis sie in der Liga unter „Rangliste“ einen Firmennamen eintragen.
- **Kein Schutz vor Schummeln:** Alle Spieldaten kommen aus den Browsern der Spieler. Das reicht für Freunde, nicht für Wettbewerbe mit Preisen.
- **Kostenlimit:** Der Spark-Tarif erlaubt pro Tag ungefähr 50.000 Lese- und 20.000 Schreibzugriffe. Für eine kleine Gruppe reicht das. Bei vielen Spielern bitte beobachten und ggf. auf den Blaze-Tarif mit Budgetgrenze wechseln.
- **Spielstand:** Der Einzelspielstand liegt weiter im Browser des Spielers, nur Liga-Daten liegen in Firebase.
- **Aufräumen:** Alte Chatnachrichten und Angebote bleiben in der Datenbank. Du kannst sie in der Firebase-Konsole löschen.

## Anderes Backend nutzen
Jeder Dienst funktioniert, wenn `net.js` dieselbe Form liefert:
```js
window.OIL_NET = {
  db: {
    collection(pfad) → { onSnapshot(cb, errCb), orderBy(feld, 'desc'), limit(n), add(objekt) },
    doc(pfad)        → { set(objekt), get() → {exists, data()}, delete() }
  },
  user: { id: async () => 'eindeutige-id', profiles: async () => ({}) }
};
// onSnapshot ruft cb({docs:[{id, exists:true, data(){…}}, …]}) bei jeder Änderung auf.
// Genutzte Sammlungen: league, chat, trades, members.
```
Und `window.OIL_NET_READY` muss ein Promise sein, das fertig ist, sobald `window.OIL_NET` gesetzt wurde.
