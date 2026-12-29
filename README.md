# Nexora für Windows

[![Nexora für Windows herunterladen](https://img.shields.io/badge/Windows_10_%2F_11-Setup_herunterladen_↓-087f63?style=for-the-badge)](https://github.com/Brunoido90/nexora-professional/releases/download/v3.0.0-alpha.7/Nexora-Setup.exe)

**[Nexora 3 als EXE herunterladen](https://github.com/Brunoido90/nexora-professional/releases/download/v3.0.0-alpha.7/Nexora-Setup.exe)** · 64 Bit · Testversion (Alpha 7)

**AdBlock** ist in jedem neuen Tab aktiv. Die Zahl am Schild zeigt blockierte Anfragen. Falls eine Seite nicht funktioniert, klicke auf AdBlock. Nexora lädt die Seite in diesem Tab mit ausgeschaltetem Filter neu. Ein weiterer Klick aktiviert ihn wieder.

![Nexora 3 mit deutschem Suchtab, Leselupe und Vorlesefunktion](Nexora.png)

*Simulation der Oberfläche von Nexora 3 Alpha 6 mit geöffnetem Suchtab.*

1. Klicke oben auf **Nexora 3 als EXE herunterladen**.
2. Öffne im Ordner **Downloads** die Datei **Nexora-Setup.exe**. Wähle deine Sprache und klicke auf **Installieren**.
3. Öffne **Nexora Rust 3** über das Symbol auf dem Desktop oder im Startmenü. Normale Tabs öffnen https://vijaifoundationswiss.com/en/. Beim Schließen des letzten Tabs bleibt Nexora mit einem leeren Suchtab geöffnet. Beim Vorlesen kannst du den Text von Google in die Nexora-Sprache übersetzen lassen. Dafür werden Textabschnitte online übertragen. Die runde Lupe folgt der Maus. Mit dem Mausrad oder den Tasten − und + von 2× bis 8× zoomen. Esc schließt die Lupe.

Du brauchst weder ein GitHub-Konto noch Programmierkenntnisse. Nexora 3 verwendet die [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Das Setup ist noch nicht digital signiert. Windows kann eine Warnung anzeigen. Installiere nur Dateien aus einer vertrauenswürdigen Quelle. Diese frühe Version ist zum Ausprobieren gedacht.

[Mehr zur Rust-Version und den 17 Sprachen](rust3/) · [Versionshinweise](https://github.com/Brunoido90/nexora-professional/releases/tag/v3.0.0-alpha.7)

---

## Frühere Version · Nexora Professional 2.0

Die folgenden Anleitungen gelten nur für die ältere Version 2.0.

Eigenständige Neuentwicklung eines Desktop-Webbrowsers für Windows 10/11 x64. Die mitgelieferte frühere Version 1.34.0 wurde lediglich statisch auf Funktionshinweise untersucht; kein Originalcode, keine Grafiken und keine Oberflächenelemente wurden übernommen. Das neue Profil liegt getrennt vom ursprünglichen Programm.

## Starten
- **Windows-Setup-Paket:** Das gesamte ZIP entpacken, dann `Nexora-Setup.exe` starten. Der beigefügte Ordner `Nexora-Application` muss neben der Setup-EXE bleiben. Das Setup installiert für das eigene Benutzerkonto.
- **Ohne Installation:** Im entpackten Ordner `Nexora-Application` die Datei `Nexora Professional.exe` öffnen. Die DLL-, Paket- und Ressourcen-Dateien müssen neben der EXE bleiben. Das Browserprofil wird auch ohne Installation dauerhaft im Benutzerprofil gespeichert.

Die Binärdatei ist nicht mit einem Herausgeberzertifikat signiert. Windows kann deshalb eine Warnung anzeigen. Verwende die Dateien nur, wenn du ihrer Herkunft vertraust. Eine SHA-256-Prüfsumme kann mit `Get-FileHash -Algorithm SHA256 "Dateiname.exe"` verglichen werden.

## Funktionsübersicht
- Modernes Dashboard, Navigation, Such- und Adressleiste, helle/dunkle/System-Darstellung
- Mehrere Tabs, Tab-Suche, Tab-Gruppen, Pinning, Duplizieren, Drag-and-drop, Wiederöffnen und Wiederherstellen
- Getrennte private Tab-Sitzungen ohne persistente Verlaufseinträge oder Erweiterungen; heruntergeladene Dateien bleiben auf dem Gerät
- Lesezeichen mit Ordnern, Bearbeitung, Suche und HTML-Import/Export (u.a. zum freiwilligen Umzug aus Nexora 1.x)
- Browser-Verlauf, Download-Verwaltung und lokaler, atomar gespeicherter Profilzustand
- Nexora Shield mit bekannter, begrenzter integrierter Domainliste sowie benutzerdefinierten Domains, HTTPS-Upgrade, Tracking-Parameter-Entfernung, optionalen HTTP-Ausnahmen, Datenschutz-Signalen, Pop-up-Regeln
- Website-Berechtigungen standardmäßig verweigert oder per bestätigter Dialogabfrage auf einen Tab begrenzt (Kamera/Mikrofon, Standort, Benachrichtigungen und Zwischenablage)
- In-Seite-Suche, Zoom, Leseansicht, Vorlesen über verfügbare Systemstimmen, Drucken und PDF-Export
- Experimentelle Unterstützung entpackter kompatibler Chromium-Erweiterungen
- Deutsch und Englisch

## Wichtige Grenzen
Diese Ausgabe ist ein eigenständiger erster 2.0-Build. Sie verwendet Electron 45.8.2 / Chromium statt der WebView2-Engine der ursprünglichen Datei. Die Binärgröße ist dadurch deutlich größer. Die ursprünglichen EXE- und Profildaten werden nicht geändert; ein automatischer Datenumzug wurde nicht implementiert. Über den HTML-Import können vorhandene Lesezeichen importiert werden. Der neue Browser hat keinen eigenen Passwortmanager, keine Chrome-Web-Store-Installation und keinen automatischen Updater. Die ursprüngliche Lupenfunktion und destruktive Notfall-Taste sind nicht enthalten. Die Sprachauswahl ist zunächst DE/EN. Der Shield ist kein vollständiger Werbeblocker, kein Virenscanner, kein VPN und keine Anonymitätsgarantie. Der private Modus schützt nicht vor Netzwerkbeobachtung. Erweiterungskompatibilität und Systemstimmen variieren.

## Tastenkürzel
| Kürzel | Funktion |
|---|---|
| Ctrl+T | Neuer Tab |
| Ctrl+Shift+N | Privater Tab |
| Ctrl+W | Tab schließen |
| Ctrl+Shift+T | Geschlossenen Tab wieder öffnen |
| Ctrl+Tab / Ctrl+Shift+Tab | Zu benachbartem Tab wechseln |
| Ctrl+L | Adressleiste |
| Ctrl+D | Lesezeichen speichern |
| Ctrl+H / Ctrl+J | Verlauf / Downloads |
| Ctrl+Shift+O | Lesezeichenverwaltung |
| Ctrl+Shift+K | Tab-Übersicht |
| Ctrl+F | Suche in Seite |
| Ctrl++ / Ctrl+- / Ctrl+0 | Zoom |
| Alt+Links / Alt+Rechts | Zurück / Vorwärts |
| F5 / Ctrl+R | Neu laden |
| F11 | Vollbild |

## Projekt bauen (Windows)
Voraussetzung: Node.js 24 LTS und Internetzugang für die offiziellen Electron- und Builder-Pakete.

1. Quellcodearchiv vollständig entpacken.
2. `BUILD-WINDOWS.cmd` im Projektordner starten oder die folgenden Befehle in einer Eingabeaufforderung ausführen:
   ```
   npm ci
   npm run check
   npm test
   npm run dist:win
   ```
3. Den fertigen Installer im Ordner `dist` finden. Das ausgelieferte Offline-Setup verwendet zusätzlich `build/offline-setup.nsi` mit dem Anwendungsordner neben der Setup-Datei. Alternativ: `npm run dist:portable` (portable EXE) oder `npm run pack:win` (entpackte Windows-Anwendung).
4. `npm start` startet die Entwicklungsfassung.

## Qualität und Abnahme
- 10 automatisierte Modelltests (Adress-/URL-Validierung, Tracking-Parameter, Domainregeln, Optionen, private Sitzungen, Lesezeichen-Import/Export, lokale Datenspeicherung und Downloadzustände).
- JavaScript-Syntaxprüfung der Main-, Preload- und UI-Dateien.
- UI-Smoke-Test mit simuliertem IPC im DOM (Start, Navigation, Tabs, Lesezeichen, sichere Textdarstellung, weitere Panels, Sprache, Theme und privater Modus).
- Windows-x64-Paketierung und kompiliertes Windows-Setup (Setup-EXE mit beigefügtem Anwendungsordner); kein echter Windows-GUI-, Installations- oder Online-End-to-End-Test in der Linux-Erstellungsumgebung möglich. Vor produktiver Nutzung ist ein Test auf Windows 10/11 erforderlich.
- Electron/Chromium stammt aus den offiziellen npm-/Release-Paketen. Laufzeit-Lizenzen befinden sich im gepackten Programmordner.
