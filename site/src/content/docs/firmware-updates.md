---
title: "Firmware updates"
summary: "How the K2 updates its firmware, how to update by hand, how to check the version, and what happens if an update fails."
group: Reference
order: 4
updated: 2026-10-20
---

Firmware is the software inside the kettle. Updates fix faults and occasionally add features, such as schedule export in 2.4.0. The current version is 2.4.1.

## Automatic updates

A kettle that is connected to Wi-Fi checks for new firmware once a day. When there is an update, it installs it between 02:00 and 04:00 local time, provided that:

- the kettle is on its base,
- it is idle, with no boil or keep warm running, and
- no schedule is due in the next 30 minutes.

The update takes about four minutes. The ring pulses violet slowly and the display shows `UPD`. When it finishes, the kettle restarts and the ring flashes green once. Schedules, the last target temperature and the Wi-Fi settings are all kept.

To turn automatic updates off, use *Kettle settings > Firmware > Update automatically*. Only the owner of the kettle can change this.

## Update by hand

1. Put the kettle on its base. It can be full or empty, but must not be heating.
2. In the app, tap *Kettle settings > Firmware*.
3. If a newer version is listed, tap *Update now*.
4. Leave the kettle on the base until the ring flashes green.

In Bluetooth-only mode the app downloads the firmware and sends it to the kettle over Bluetooth. Keep the phone within 3 m. This takes about 12 minutes.

## Check the version

The version is shown in the app under *Kettle settings > Firmware*. Without the app, hold the dial and press the power button once: the display scrolls the version, for example `2-4-1`.

## If an update fails

The kettle holds two copies of its firmware. An update is written to the spare copy and checked before the kettle switches to it, so an interrupted update cannot leave the kettle unusable.

If an update is interrupted, the ring blinks violet, the display shows `E05` for a minute, and the kettle carries on with its previous firmware. It tries again the following night.

The common causes are:

- The kettle was lifted off the base during the update.
- The Wi-Fi connection dropped. The firmware file is about 1.8 MB.
- There was a power cut.

If an update fails three nights running, check the Wi-Fi signal under *Kettle settings > Wi-Fi* and the [service status](/status) page, then try *Update now* with the phone next to the kettle.

## Release notes

| Version | Released | Main changes |
|---|---|---|
| 2.4.1 | 20 October 2026 | Fixes schedules running an hour out after a clock change; faster Wi-Fi reconnect |
| 2.4.0 | 18 August 2026 | Schedule export and import; descale mode; holiday mode |
| 2.3.0 | 12 May 2026 | Altitude mode finds the boiling point itself; Bluetooth-only mode |

Full notes for each version are in the [release notes in the journal](/journal/category/release-notes).

## Going back a version

You cannot install an older version yourself. If a new version causes a problem, contact support from the app: we can move an individual kettle back to the previous version remotely.
