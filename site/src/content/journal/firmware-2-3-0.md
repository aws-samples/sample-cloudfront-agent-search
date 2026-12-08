---
title: "Firmware 2.3.0 release notes"
description: "Altitude mode now finds the local boiling point by itself, and a new Bluetooth-only mode keeps the kettle off the internet altogether."
date: 2026-05-12
category: Release notes
tags: [firmware, altitude]
author: barnaby-thistlewick
figure: { kind: curve, value: 93, caption: 'At 2000 m the water stops rising at about 93 °C. From firmware 2.3.0 the kettle spots that plateau and switches off.' }
---

Firmware 2.3.0 changes how Altitude mode works and adds a way to use the app without Wi-Fi.

## New

### Altitude mode measures the boiling point

Until now, turning on Altitude mode meant typing in your altitude, from which the kettle calculated a boiling point. That was wrong for anyone who guessed their altitude, and wrong for everyone on days of unusual weather.

From 2.3.0 the kettle measures instead. When the water is above 85 °C, the element is at full power and the temperature has not risen by 0.2 °C in 8 seconds, the water is boiling, and the kettle stops. It re-measures on every full boil. The altitude field has gone from the app, and the kettle no longer stores your altitude at all.

If you already had Altitude mode on, it stays on. The first boil after the update may run for a few seconds longer than usual while the kettle takes its first measurement. More in [Altitude mode](/docs/altitude-mode).

### Bluetooth-only mode

During pairing you can now choose *Bluetooth only* instead of a Wi-Fi network. The kettle never joins the internet. The app works when your phone is within about 10 m, schedules still run from the kettle, and firmware updates are sent from the phone. Remote control and sharing are not available in this mode. See [pairing with the app](/docs/pairing#use-the-kettle-without-wi-fi).

## Why we stopped asking for your altitude

We looked at what people had typed into the altitude field. About one kettle in six that had Altitude mode on had a value that could not be right: a round number such as 1000 or 2000 from someone guessing, a figure in feet typed into a field marked meters, or zero. A kettle told it is at 1000 m when it is really at 2100 m expects water to boil near 97 °C, waits for a temperature that never comes, and ends in the dry-boil guard, which is the very thing Altitude mode exists to prevent.

Weather matters too. A deep low-pressure system lowers the boiling point by about a degree, the same as climbing another 300 m. A calculation from a fixed altitude cannot know that. A measurement does not care.

There is a privacy benefit as well. Altitude, combined with a time zone, narrows down where a kettle lives more than we were comfortable with. From 2.3.0 the kettle keeps only the boiling point it last measured, and that figure never leaves the kettle.

## What a measured boil looks like

On a rig at a simulated 2000 m, a full kettle climbs steadily to about 93 °C and then stops rising. Under the old method, a kettle with the wrong altitude entered would have kept heating for minutes. Under the new one it switches off 8 seconds after the plateau begins, shows `ALT` on the display and then the temperature it stopped at. If you watch the display on the first boil after updating, you will see your own local boiling point.

## Improved

- **Quieter beeps.** A new *quiet* volume sits between loud and off, at roughly half the loudness.
- **Fahrenheit on the display.** Choosing Fahrenheit in the app now changes the display on the base as well as the app.
- **Pairing is faster.** The kettle scans only the 2.4 GHz channels in use in your region. Joining a network takes about 8 seconds, down from 20.

## Fixed

- Keep warm at targets below 45 °C overshot by up to 3 °C in warm kitchens.
- The app listed hidden Wi-Fi networks as blank rows.
- A kettle shared with four other accounts would sometimes refuse a fifth sign-in from the owner's second phone.

## Removed

- The altitude field under *Kettle settings*, as described above.
