# Nexora Rust 3 · Alpha 7

Windows 10/11 x64 mit aktueller Microsoft Edge WebView2 Runtime. Rust steuert die Fenster und Tabs. Die lokale Oberfläche nutzt HTML, CSS und JavaScript. Wry bindet die externe Chromium-Engine WebView2 ein. Servo ist nicht integriert. Kein Electron.

Nach der Installation „Nexora Rust 3“ starten. Normale Tabs laden https://vijaifoundationswiss.com/en/. Private Tabs öffnen die lokale Suche. Beim Schließen des letzten Tabs bleibt Nexora mit einem leeren Suchtab geöffnet. Die runde Leselupe folgt dem Mauszeiger im Seitenbereich. Mit dem Mausrad oder den Tasten − und + zwischen 2× und 8× wechseln. Esc oder das Lupensymbol beendet die Vergrößerung. Vorlesen verwendet die Textauswahl oder den Seiteninhalt. A− und A+ ändern die Schriftgröße. Vorlesen benötigt eine lokale Stimme in der gewählten Sprache. Bei Zustimmung sendet Nexora den ausgewählten Text oder bis zu 100.000 Zeichen Seiteninhalt abschnittsweise an Google Translate. Die Sprache wird automatisch erkannt. Die Freigabe gilt bis zum Programmende, in privaten Tabs nur für den einzelnen Text. Über Google ⇄ lässt sie sich ändern. Keine vertraulichen Inhalte senden. Die undokumentierte Schnittstelle kann ausfallen oder Anfragen begrenzen. Sprachunterstützung variiert. ⓘ zeigt Systeminfo. Adresse oder Suche eintippen und Enter drücken. Suchanfragen gehen an DuckDuckGo. Links oben zwischen Tabs wechseln. Der Stern speichert im normalen Tab eine Adresse. Verlauf und Downloads haben eigene Schaltflächen. Der Verlauf in diesem Menü gilt für die aktuelle Sitzung. WebView2 speichert normale Profildaten separat. Private Tabs verwenden InPrivate und können untereinander Daten teilen. Downloads bleiben auf der Festplatte.

Die Sprachschaltfläche wechselt zwischen 17 Sprachen. Das Setup bietet die Sprachauswahl vor der Installation an. Übersetzungen sind Entwürfe. Windows-Dialoge und Setup haben eigene Sprachen.

Die App fordert strengen Tracking-Schutz bei unterstützten WebView2-Versionen an und bereinigt manuell eingegebene Links. AdBlock filtert Anfragen an eine fest eingebaute Liste von Werbedomains lokal. Jeder Tab startet mit aktivem Filter. Der Zähler zeigt blockierte Anfragen seit dem Öffnen des Tabs. Ein Klick auf AdBlock schaltet den Filter im aktuellen Tab um und lädt die Webseite neu. OFF bedeutet deaktiviert, ! bedeutet nicht verfügbar. Werbung von derselben Domain wie der Inhalt, eingebettete Videowerbung und unbekannte Anbieter können sichtbar bleiben. Pop-ups und neue Fenster werden blockiert. Manche Websites funktionieren dadurch nur teilweise. Die Alpha hat noch keine Sitzungswiederherstellung, Tab-Gruppen, Lesezeichenimporte, Erweiterungsverwaltung oder automatischen Updates. Nicht für sensible Konten vorgesehen. Die EXE ist unsigniert.

## Build

Windows mit Rust stable x64 MSVC und NSIS 3. Im Projektordner ausführen

    cargo test --locked
    cargo build --release --locked
    copy target\release\nexora.exe .
    makensis setup.nsi

Bei GNU-Cross-Builds zusätzlich WebView2Loader.dll aus dem x64-Verzeichnis der im Lockfile genannten webview2-com-sys-Version danebenlegen und makensis -DGNU setup.nsi verwenden.

Die Deinstallation über Windows behält %LOCALAPPDATA%\NexoraRust3. Nexora 2 bleibt unabhängig installiert.

## Automatische Signierung für Windows

Der Workflow rust-windows.yml verwendet Microsoft Artifact Signing mit einem Public-Trust-Profil und Azure-OIDC. Die föderierte Identität auf repo:Brunoido90/nexora-professional:ref:refs/heads/main beschränken und die Signierrolle nur für das Profil vergeben. Den Hauptzweig vor ungeprüften Änderungen schützen.

Als GitHub-Actions-Variablen AZURE_CLIENT_ID, AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, SIGN_ENDPOINT, SIGN_ACCOUNT und SIGN_PROFILE setzen. Danach NEXORA_SIGNING auf enabled setzen. Der Workflow signiert zuerst die Anwendung und dann den Installer. Bei fehlender gültiger Signatur oder fehlendem Zeitstempel bricht der signierte Build ab. Ohne Aktivierung entsteht ein als unsigned markiertes Testartefakt. Die Veröffentlichung erfolgt separat.
