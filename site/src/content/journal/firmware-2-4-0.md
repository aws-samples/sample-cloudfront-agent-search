---
title: "Firmware 2.4.0 release notes"
description: "Export and import schedules as a JSON file, let the app run a descale for you, and pause every schedule at once with holiday mode."
date: 2026-08-18
category: Release notes
tags: [firmware, schedules, descaling]
author: barnaby-thistlewick
figure: { kind: kettle, ring: 'var(--ring-amber)', readout: '60', caption: 'Descale mode, new in firmware 2.4.0, holds 60 °C for 20 minutes while the ring pulses amber.' }
---

Firmware 2.4.0 is the largest update since the K2 went on sale. It needs version 3.2 or later of the app.

## New

### Schedule export and import

You can now save all the schedules on a kettle to a JSON file and load them back, on the same kettle or a different one. We built it for two requests we kept hearing: "I had to factory reset and lost my schedules" and "I bought a second kettle for the office and want the same ones".

Export from *Schedules > Export*. Import from *Schedules > Import*; an import replaces the schedules on the kettle. The file format is documented, with an example, in [schedules in the app](/docs/app-schedules#export-and-import-schedules). It is plain enough to edit by hand.

### Descale mode

Tap *Care > Descale* and the kettle heats your citric acid solution to 60 °C, holds it for 20 minutes and beeps when it is time to rinse. The ring pulses amber while it runs. The app records the date in the kettle's care record, which is also what we look at if you ever make a warranty claim for scale damage. The steps are in the [descaling guide](/docs/descaling#descale-mode-in-the-app).

### Holiday mode

*Schedules > Holiday mode* pauses every schedule until a date you choose, up to 60 days ahead, and switches them all back on at midnight at the start of that date.

## Improved

- **Keep-warm warning.** The kettle beeps twice, and the app can notify you, when keep warm has 5 minutes left.
- **Child lock is visible.** The display shows `LOC` while the lock is on. Before, the controls simply did not respond, and we received a steady trickle of "my kettle is dead" messages.
- **Arming from the app.** *Arm for next schedule* now works over Bluetooth as well as over the home Wi-Fi network.
- **Start time estimates.** The kettle now uses its last five boils, up from two, to decide when to start heating for a schedule.

## Why arming stays manual

The most common request we turned down for this release was "let a schedule run without arming the kettle". We understand why people ask. Pressing the button twice each evening is one more thing to remember, and a skipped schedule on a cold morning is annoying.

We kept it because the kettle cannot see inside itself. The probe can tell that there is water over it, but not whether that water is fresh, or whether a tea basket is still hanging in it from yesterday. Arming is you telling the kettle that you have looked. What we did instead was make arming easier to do and harder to forget: it now works from the app over Bluetooth, the app can remind you at a time you choose, and the clock symbol on the display shows at a glance whether the kettle is armed.

## Compatibility

Firmware 2.4.0 installs on every K2 ever sold. Schedule files exported from it use format version 2. There was no version 1 in a public release; it existed only in testing, and the app refuses it.

If more than one person shares a kettle, everyone needs version 3.2 of the app to see holiday mode. Older versions of the app show paused schedules as disabled, and switching one back on from an old app ends holiday mode for everybody.

## Fixed

- A schedule set for exactly 00:00 was shown as 24:00 in the app.
- The ring stayed green after the kettle was lifted off the base during keep warm.
- Turning the dial quickly past 100 °C could leave the display blank until the next click.

## Known issues

- After a change to or from summer time, schedules may run an hour early or late until they are edited. This is fixed in [firmware 2.4.1](/journal/firmware-2-4-1).
