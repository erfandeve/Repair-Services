# Ostap — Online-Marktplatz für Haustechnik-Reparaturen

Ein produktiv eingesetzter Marktplatz, der Hausbesitzer mit geprüften Sanitär-
und Klimatechnikern verbindet — nach dem Vorbild von Uber, aber für
Gebäudetechnik. Live unter **[ostupp.ir](https://ostupp.ir)**, aktiv in der
Provinz Golestan im Iran.

Die gesamte Oberfläche ist auf Persisch und von rechts nach links (RTL) gesetzt.

![Startseite](frontend/docs/screenshots/01-startseite.webp)

---

## Inhaltsverzeichnis

- [Was die Anwendung leistet](#was-die-anwendung-leistet)
- [Screenshots](#screenshots)
- [Funktionsumfang](#funktionsumfang)
- [Technologie-Stack](#technologie-stack)
- [Technische Herausforderungen](#technische-herausforderungen)
- [Projektstruktur](#projektstruktur)
- [Lokale Installation](#lokale-installation)
- [Deployment](#deployment)

---

## Was die Anwendung leistet

Ein Kunde beschreibt sein Problem, hängt ein Foto sowie eine Adresse an und
sendet die Anfrage ab — kostenlos und ohne Preisangabe. Die Plattform
benachrichtigt alle freigeschalteten Handwerker, deren Gewerk und Einsatzgebiet
zur Anfrage passen. Wer zuerst annimmt, erhält den Auftrag.

**Die Plattform legt niemals einen Preis fest.** Erst nachdem der Handwerker das
Problem gesehen hat — optional nach einem Vor-Ort-Termin — kalkuliert er Arbeits-
und Materialkosten. Bezahlt wird nichts, solange der Kunde dieses Angebot nicht
bestätigt hat. Die Zahlung läuft anschließend über einen iranischen
Zahlungsanbieter (Zibal) oder bar; Online-Zahlungen verbleibt treuhänderisch bei
der Plattform, bis der Kunde den Abschluss der Arbeiten bestätigt.

Die Plattform behält 10 % Provision ein. Bei Barzahlung erhält der Handwerker den
vollen Betrag direkt, weshalb die Provision als Verbindlichkeit erfasst wird und
ihn so lange für neue Aufträge sperrt, bis sie beglichen ist.

### Lebenszyklus einer Anfrage

```
offen → angenommen → Angebot → bezahlt → in Arbeit → abgeschlossen
            │            │
            │            └── Kunde bestätigt oder lehnt das Angebot ab
            └── Kunde akzeptiert die AGB und sieht die Daten des Handwerkers
```

---

## Screenshots

### Kundenbereich

| Dashboard | Auftrag anlegen (5 Schritte) |
|---|---|
| ![Kunden-Dashboard](frontend/docs/screenshots/02-kunden-dashboard.webp) | ![Auftrag anlegen](frontend/docs/screenshots/03-auftrag-anlegen.webp) |

### Handwerkerbereich

![Auftragsdetail Handwerker](frontend/docs/screenshots/06-handwerker-auftrag.webp)

Auftragsdetail mit Statusverlauf, Kundendaten, Angebotsabgabe,
Vor-Ort-Terminanfrage und Fortschrittsmeldung.

### Verwaltung

| Dashboard | Finanzbericht je Handwerker |
|---|---|
| ![Admin-Dashboard](frontend/docs/screenshots/04-admin-dashboard.webp) | ![Finanzbericht](frontend/docs/screenshots/05-finanzbericht.webp) |

Jede Kennzahl auf dem Dashboard ist anklickbar und führt zur zugrunde liegenden
Aufschlüsselung — Umsatz je Projekt, Provisionskonto je Handwerker,
Zahlungshistorie.

### Mobil (PWA)

<img src="frontend/docs/screenshots/07-mobile.webp" alt="Mobile Ansicht" width="320">

Installierbar als Progressive Web App mit Push-Benachrichtigungen.

---

## Funktionsumfang

**Kunden**
- Fünfstufiger Assistent: Gewerk → Problembeschreibung → Foto → Adresse (mit Kartenauswahl) → Zusammenfassung
- Auftragsverfolgung in Echtzeit inklusive Push-Benachrichtigungen
- Angebotsfreigabe, Online- oder Barzahlung, Freigabe von Mehrkosten während der Arbeiten
- Bewertungen, Meldung von Verstößen, Support-Tickets

**Handwerker**
- Registrierung mit Identitätsprüfung: Personalausweis, Geburtsurkunde,
  Fachqualifikation, Nebenkostenabrechnung und Führungszeugnis — vor der
  Freischaltung durch einen Administrator geprüft
- Auftragsliste, gefiltert nach Gewerk, Stadt und offener Provision
- Angebotsabgabe, Vor-Ort-Termine, Fortschrittsmeldungen, Mehrkostenanträge
- Wallet mit Einnahmen, Provisionssaldo und Auszahlungsanträgen

**Verwaltung**
- Prüfungs-Warteschlange für Handwerker mit Dokumentenansicht
- Finanzauswertung mit Aufschlüsselung je Projekt und je Handwerker
- Freigabe von Auszahlungen, Konfliktbearbeitung, Katalog- und Seiteneinstellungen

---

## Technologie-Stack

| Bereich | Technologie |
|---|---|
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4 |
| State / Formulare | Zustand, React Hook Form, Zod |
| Backend | Laravel 13, PHP 8.3+, MySQL 8 |
| Authentifizierung | Laravel Sanctum (Token), Einmalpasswörter per SMS |
| Echtzeit | Laravel Reverb (WebSocket) + Laravel Echo |
| Benachrichtigungen | Web Push (VAPID), installierbare PWA |
| Zahlungen | Zibal Payment Gateway |
| Karten | Leaflet mit serverseitigem Tile-Proxy |
| Diagramme | Recharts |
| Server | Ubuntu, Nginx, systemd, Let's Encrypt |

---

## Technische Herausforderungen

Einige Probleme, die die Architektur geprägt haben:

**Suchmaschinenoptimierung einer Single-Page-Anwendung.** Suchmaschinen
benötigen echtes HTML. Ein Prerender-Schritt zur Build-Zeit
(`frontend/scripts/prerender.mjs`) erzeugt daher für jede Route eine statische
Seite mit eigenen Meta-Tags, JSON-LD (Organization, Service, Article, FAQ,
Breadcrumb) und Ersatzinhalten — dazu `sitemap.xml`, `robots.txt` sowie eine
`llms.txt` für KI-Suchdienste. Die Metadaten liegen in einer einzigen Datei, die
sowohl React als auch das Prerender-Skript einlesen; so kann das statische HTML
niemals von dem abweichen, was Besucher tatsächlich sehen.

**Uploads gehören nicht in die Datenbank.** Auftragsfotos wurden ursprünglich als
Base64 in einer JSON-Spalte abgelegt. Eine einzelne Detailantwort wuchs dadurch
auf 3,9 MB an, überschritt im Mobilfunknetz das 20-Sekunden-Timeout des Clients
und löste `Out of sort memory`-Fehler in MySQL aus, die sämtliche Listenabfragen
lahmlegten. Bilder und Handwerkerdokumente liegen nun auf der Festplatte und
werden über kurzlebige signierte URLs ausgeliefert: `<img>` funktioniert ohne
Authentifizierungs-Header, die Dateien bleiben dennoch privat. Derselbe Endpunkt
weist manipulierte Signaturen und Path-Traversal ab.

**Ältere Browser.** Das Standard-Build-Ziel von Vite erzeugt ES2022, das Safari
unterhalb von Version 16.4 nicht einmal parsen kann — das Bundle scheiterte,
bevor React überhaupt startete, und Nutzer sahen lediglich den vorgerenderten
Text. Der Build zielt jetzt auf ES2019 mit Laufzeit-Polyfills; zusätzlich
erhalten die `oklab`-Verläufe von Tailwind 4 einen sRGB-Fallback, damit
Hauptschaltflächen auf älteren iPhones nicht als unsichtbare schwarze Flächen
erscheinen.

**Fehler sollen wie Fehler aussehen.** Netzwerk-Timeouts führten früher zur
404-Seite, was Kunden glauben ließ, ihre Aufträge seien gelöscht worden. Nur noch
eine echte 403/404-Antwort zeigt „nicht gefunden“; alles andere zeigt einen
Wiederholen-Dialog.

---

## Projektstruktur

```
backend/        Laravel-API
  app/Http/Controllers/   Aufträge, Zahlungen, Handwerker, Verwaltung, Finanzen
  app/Support/            Zibal, SMS, Money, RequestImages, TechnicianDocs
  database/migrations/
frontend/       React-SPA
  src/pages/              öffentlich, Kunde, Handwerker, Verwaltung
  src/components/         UI-Bibliothek, Layout, Panel-Komponenten
  scripts/prerender.mjs   Generator für statisches HTML und Sitemap
deploy/         Nginx-Konfiguration, systemd-Units, Provisionierungsskripte
```

---

## Lokale Installation

Voraussetzungen: PHP 8.3+, Composer, MySQL 8 und Node 20+.

```bash
# Backend
cd backend
composer install
cp .env.example .env && php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8010

# Frontend (zweites Terminal)
cd frontend
npm install
npm run dev          # http://localhost:5175
```

Der Seeder legt Demo-Kunden, -Handwerker und einen Administrator an; die
Zugangsdaten werden in der Entwicklungsumgebung auf der Anmeldeseite angezeigt.

Optionale Dienste:

```bash
php artisan reverb:start    # WebSocket-Server für Live-Aktualisierungen
php artisan queue:work      # Hintergrundjobs
```

Die Zahlungs- und SMS-Anbindung bleibt deaktiviert, solange die Zugangsdaten in
`.env` fehlen; die Anwendung weicht dann auf eine simulierte Zahlungsseite aus,
sodass sich der gesamte Ablauf auch ohne Produktivschlüssel testen lässt.

---

## Deployment

Das Verzeichnis `deploy/` enthält alles, was für die Einrichtung eines frischen
Ubuntu-Servers nötig ist: `server-setup.sh` installiert den Stack, `make-env.sh`
erzeugt die Produktiv-Zugangsdaten, ohne sie auszugeben, `deploy.sh` überträgt
beide Anwendungen, und sowohl die Nginx-Konfiguration als auch die systemd-Units
sind eingecheckt. Eine Schritt-für-Schritt-Anleitung steht in `deploy/DEPLOY.md`.

---

## Lizenz

Der Quellcode ist zur Einsicht im Rahmen einer Bewerbung veröffentlicht. Eine
Weiterverwendung oder Weiterverbreitung ist nicht gestattet.

**Autor** — Erfan Dadashpour · [github.com/erfandeve](https://github.com/erfandeve)
