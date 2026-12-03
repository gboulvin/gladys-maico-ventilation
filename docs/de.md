# Maico (ventilation)

Steuern und überwachen Sie eine Maico-WS-Lüftung mit Wärmerückgewinnung über Gladys, im lokalen Netzwerk (Modbus TCP). Es läuft nichts über eine Cloud.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Maico (ventilation)** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

1. Aktivieren Sie **Modbus TCP** am Gerät (Firmware 1.1.1 oder neuer) und notieren Sie die IP-Adresse. Vergeben Sie im Router eine feste Adresse.
2. Geben Sie im Tab **Konfiguration** die **IP-Adresse** ein. Behalten Sie Port (502) und Modbus-Adresse (10), sofern Sie sie am Gerät nicht geändert haben.
3. Speichern Sie und klicken Sie auf **Verbindung testen**.

Das Gerät akzeptiert nur eine Modbus-Verbindung gleichzeitig: Die Integration verbindet sich nur zum Lesen oder Schreiben und trennt danach. Schließen Sie andere Modbus-Clients, wenn der Test fehlschlägt.

## Verwendung

Öffnen Sie den Tab **Erkennung** und fügen Sie das Gerät **Maico WS** hinzu. Es bietet:

- Steuerung: Lüftungsstufe (Aus, Feuchteschutz, Reduziert, Nennlüftung, Intensiv), Betriebsart, Stoßlüftung, Sommerbetrieb, Raum-Solltemperatur;
- Sensoren: Raum-, Außen-, Zuluft-, Abluft- und Fortlufttemperatur, Abluftfeuchte, Luftmengen, Tage bis zum Filterwechsel, Störung.

Die Werte werden standardmäßig jede Minute aktualisiert (Einstellung **Aktualisierungsintervall**).

## Szenen und Dashboards

Auslöser: **Lüftungsstufe geändert**, **Störung erkannt**, **Filterwechsel fällig** (14 Tage oder weniger).

Aktionen: **Lüftungsstufe einstellen**, **Stoßlüftung**, **Gerätedaten aktualisieren** (liefert Stufe, Raumtemperatur und Störung).

Widget **Lüftung**: Temperaturen, Stufe, Modus, Filter, Störung sowie Schaltflächen für die Stufen Reduziert, Nennlüftung und Intensiv und die Stoßlüftung.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-maico-ventilation/issues). Die Registertabelle folgt der Modbus-Dokumentation von Maico; andere Modelle der Familie können andere Werte liefern.
