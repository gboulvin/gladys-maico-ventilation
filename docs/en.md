# Maico (ventilation)

Control and monitor a Maico WS heat-recovery ventilation unit from Gladys, over your local network (Modbus TCP). Nothing goes through a cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Maico (ventilation)** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

1. Enable **Modbus TCP** on the unit (firmware 1.1.1 or later) and note its IP address. Give it a fixed address on your router.
2. In the **Configuration** tab, enter the **IP address**. Keep the port (502) and the Modbus address (10) unless you changed them on the unit.
3. Save, then click **Test the connection**.

The unit accepts a single Modbus connection at a time: the integration connects only to read or write, then disconnects. Close other Modbus clients if the test fails.

## Usage

Open the **Discovery** tab and add the **Maico WS** device. It exposes:

- controls: ventilation level (off, humidity protection, reduced, nominal, intensive), operating mode, boost, summer mode, room target temperature;
- sensors: room, outdoor, supply, extract and exhaust temperatures, extract humidity, airflows, days before filter change, fault.

The values are refreshed every minute by default (setting **Refresh interval**).

## Scenes and dashboards

Triggers: **Ventilation level changed**, **Fault detected**, **Filter change due** (14 days or less).

Actions: **Set the ventilation level**, **Boost ventilation**, **Refresh the unit data** (returns level, room temperature and fault).

Widget **Ventilation**: temperatures, level, mode, filters, fault, and buttons for the reduced, nominal and intensive levels and the boost.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-maico-ventilation/issues). The register map follows Maico's Modbus documentation; other models of the family may expose a different set of values.
