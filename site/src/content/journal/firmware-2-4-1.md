---
title: "Firmware 2.4.1 release notes"
description: "Fixes schedules that ran an hour out after a clock change, a keep warm that ended a minute early, and an amber ring that would not clear in very hard water."
date: 2026-10-20
category: Release notes
tags: [firmware, schedules, descaling]
author: barnaby-thistlewick
figure: { kind: kettle, ring: 'var(--ring-violet)', readout: '2.4', caption: 'The ring pulses violet while firmware 2.4.1 installs, which takes about four minutes.' }
---

Firmware 2.4.1 is a maintenance release. It adds nothing new and fixes four faults, one of which made some of you an hour late for tea. Kettles on automatic updates receive it overnight during the week of 20 October 2026.

## Fixed

### Schedules ran an hour out after a clock change

In 2.4.0, the kettle stored each schedule as an offset from midnight in universal time and recalculated it only when the schedule was edited. When the clocks changed for the end of summer time, schedules kept their old offset and ran an hour early or late until they were next opened in the app.

In 2.4.1 the kettle stores schedules in local wall-clock time, which is what the export file has always used, and works out the moment to heat each day. A 06:45 schedule runs at 06:45 on both sides of a clock change. You do not need to edit your schedules after updating.

### Keep warm ended after 59 minutes

A rounding error ended a 60-minute keep warm one minute early. Keep warm now runs for the full duration you chose.

### The amber ring stayed on after a successful descale

In water harder than about 250 mg/L, a kettle could still show the amber scale warning after descale mode had finished and the floor was visibly clean. The first boil after a descale was being compared against a baseline that had itself drifted. The kettle now resets its baseline when you tap *Done* at the end of descale mode.

### Slow reconnect after a router restart

After losing Wi-Fi, the kettle retried every 30 seconds for five minutes and then backed off to every 15 minutes. If your router took six minutes to restart, the kettle could be offline for a quarter of an hour. It now retries every 30 seconds indefinitely and reconnects within two minutes of the network coming back.

## Changed

- The firmware file is smaller, about 1.8 MB, down from 2.1 MB. Updates over Bluetooth take about 12 minutes instead of 14.
- The version shown on the display now reads `2-4-1`, with dashes, so it cannot be mistaken for a temperature.

## Known issues

- On some mesh routers the app shows the Wi-Fi signal as one bar lower than it is. This is cosmetic.
- Holiday mode cannot yet be set from an imported schedule file.

## How we found the clock fault

Nobody reported the clock-change fault in so many words. What we saw, on the Monday after the clocks went back in the first regions to change, was a jump in "Skipped: kettle was not armed" notifications at about seven in the morning. People had armed their kettles the night before as usual. The kettles then heated an hour early, while everyone was asleep, used up the arming, cooled, and had nothing left to do when the real time came round.

The count of skipped schedules that morning was eleven times the usual figure. Because each skipped schedule is recorded with the time the kettle believed it to be, the cause took less than an hour to find. The fix took longer, because storing schedules in local time means the kettle has to carry the rules for when clocks change in each time zone. Those rules now ship inside the firmware and are refreshed with each update.

If your kettle is in Bluetooth-only mode it never had this fault: in that mode the clock has always been set from the phone in local time.

## Who should update by hand

Most kettles will have updated themselves by the time you read this. Update by hand if any of these applies:

- You turned automatic updates off.
- Your kettle is in Bluetooth-only mode, where updates are only installed when you start them from the app.
- Your clocks have not yet changed this autumn and you rely on a morning schedule.

To check which version you have without the app, hold the dial and press the power button once. The display scrolls the version number.

## How to update

Kettles with automatic updates on need nothing from you. To update now, put the kettle on its base and tap *Kettle settings > Firmware > Update now*. The update takes about four minutes and the ring pulses violet while it runs. See [firmware updates](/docs/firmware-updates).
