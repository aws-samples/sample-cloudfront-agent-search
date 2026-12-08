---
title: "Light codes and troubleshooting"
summary: "What every colour and pattern of the light ring means, the error codes E01 to E07, and fixes for the problems people report most."
group: Reference
order: 3
updated: 2026-10-20
---

The light ring around the base is how the kettle tells you what it is doing. This page lists every pattern, then every error code, then the common problems that do not come with a light at all.

## Light codes

| Ring | Meaning | What to do |
|---|---|---|
| Blinking blue | Pairing mode | Finish pairing in the app, or press power once to cancel. |
| Solid amber | Scale detected | Descale the kettle. |
| Blinking red, three times | Dry-boil guard tripped | Lift the kettle off the base, let it cool for 10 minutes, fill above the MIN line. |
| Solid red | Temperature probe fault | Unplug for one minute. If it returns, contact support. |

Those four are the ones you need to act on. The full list follows.

### Everyday patterns

| Ring | Meaning |
|---|---|
| Off | Idle, or the kettle is off the base |
| Solid white | Heating to the target |
| Solid green | The target is reached, or keep warm is running |
| One green flash | A schedule or setting was saved to the kettle |
| Two green flashes | The kettle is armed for its next schedule |
| Slowly pulsing amber | Descale mode is running |
| Slowly pulsing violet | A firmware update is being installed. Do not lift the kettle |

### Patterns that need attention

| Ring | Display | Meaning | What to do |
|---|---|---|---|
| Blinking blue | | Pairing mode, for up to three minutes | Finish pairing in the app, or press power once to cancel |
| Blinking white | | Network settings were reset | Pair the kettle again |
| Solid amber after a boil | | Scale detected | [Descale the kettle](/docs/descaling) |
| Blinking amber, twice | `E03` | The lid is open | Press the lid until it clicks |
| Blinking red, three times | `E01` | Dry-boil guard tripped | Lift the kettle off the base, let it cool for 10 minutes, fill above the MIN line |
| Solid red | `E02` | Temperature probe fault | Unplug for one minute. If it returns, contact support |
| Alternating red and amber | `E07` | The base is too hot | Unplug, move the base away from the hob or oven, wait 15 minutes |
| Blinking violet | `E05` | A firmware update failed | Leave the kettle on the base; it retries. See below |

## Error codes

Error codes appear on the display on the base and in the app, where they are also kept in the kettle's history for 90 days.

### E01: dry-boil guard tripped

The heating element passed 125 °C, which only happens when there is too little water to carry the heat away. The kettle cut the power.

1. Lift the kettle off the base.
2. Let it cool for 10 minutes. Do not pour cold water into a kettle that has just boiled dry: the sudden change can warp the floor.
3. Fill above the MIN line, which is 0.3 liters.
4. Put it back on the base. The error clears when the element is below 60 °C.

If E01 appears with plenty of water in the kettle, the floor is heavily scaled and the element cannot shed its heat. [Descale](/docs/descaling) with a double-strength solution. If you live above 1500 m and E01 appears at the end of a long boil, turn on [Altitude mode](/docs/altitude-mode).

### E02: temperature probe fault

The kettle is getting no reading, or an impossible one, from the probe in the water. It will not heat in this state, because it could not tell when to stop.

1. Unplug the base for one minute and plug it in again.
2. Check that the connector under the kettle and the one in the centre of the base are dry and clean. Wipe both with a dry cloth.
3. Try the kettle on the base again.

If E02 returns, the probe or its wiring has failed. This is covered by the [warranty](/docs/warranty). Contact support from the app.

### E03: lid open

The lid sensor says the lid is not shut. The kettle will not start a boil with the lid open, and it ends keep warm when the lid is opened.

Press the lid until it clicks. If the lid is shut and E03 remains, check that the silicone lid seal is sitting in its groove and has not folded over. A damaged seal can be replaced (part number KB-L6).

### E04: could not join Wi-Fi

During pairing, the kettle did not manage to join the network within 90 seconds. See [troubleshooting pairing](/docs/pairing#troubleshooting-pairing). The kettle works from the base in the meantime.

### E05: firmware update failed

The update was interrupted, usually because the kettle was lifted off the base or the Wi-Fi dropped. The kettle keeps its previous firmware and works as before. It tries again the following night. To retry now, tap *Kettle settings > Firmware > Update now*. See [firmware updates](/docs/firmware-updates).

### E06: clock not set

The kettle has been without power for more than about 48 hours and has lost the time. Schedules are suspended. The clock sets itself when the kettle next connects to Wi-Fi or to the app over Bluetooth. E06 appears only in the app, not on the display.

### E07: base over-temperature

The electronics in the base are hotter than 70 °C. This is nearly always because the base is next to a hob, on top of a warm appliance or in direct sun.

Unplug the base, move it and wait 15 minutes. The kettle will not heat while E07 is showing.

## Problems without a light code

### The kettle switches off before it boils

The lid is not closed fully, or Altitude mode is needed. Press the lid until it clicks. If you are above 1500 m, turn on Altitude mode in the app.

It may also be doing what it was asked: check the dial. If the target is 80 °C, the kettle stops at 80 °C.

### The app cannot find the kettle

Check that the phone has Bluetooth on and that the Wi-Fi network is 2.4 GHz. To reset the network settings, hold power for 15 seconds until the ring blinks white. Then pair again as described in [pairing with the app](/docs/pairing).

### The kettle is slow

A full kettle should boil in about 4.5 minutes on 230 V and about 6 minutes on 120 V. If yours takes a minute longer than that:

- It may be scaled. Look at the floor of the kettle.
- The water may be colder than usual. In winter, tap water can be 10 °C colder than in summer, which adds about 30 seconds.
- The supply voltage may be low. A long extension lead or a shared socket can cost 10% of the power.

### The kettle is noisy

All kettles rumble as small bubbles form on the element and collapse. A K2 peaks at about 52 dB. A kettle that has become louder than it was is scaled: the bubbles form under the crust and burst through it.

### The temperature on the display jumps about

While heating, the reading rises unevenly because the water near the probe is hotter than the water at the top. It settles within about 20 seconds of the element switching off. If the reading jumps by more than 5 °C while the kettle is idle, treat it as a probe fault (E02).

### Water tastes of plastic or metal

Boil and discard two full kettles. A new kettle can carry a trace of the oil used in pressing the steel. If the cardboard ring was left under the lid during the first boil, the smell comes from that. If the taste appeared after descaling with vinegar, replace the lid seal.

### The kettle drips when pouring

The spout filter is in backwards, or it is clogged. See [spout filter](/docs/filter). With the gooseneck spout fitted, check that its silicone collar is pushed fully onto the spout.

### The kettle trips the circuit breaker

The 230 V kettle draws 7.8 A and the 120 V kettle draws 12.5 A. On a 120 V, 15 A kitchen circuit, a kettle and a toaster together will trip the breaker. Run them one at a time, or plug the kettle into a different circuit.

### A schedule did not run

The kettle was probably not armed. See [why a schedule might not run](/docs/app-schedules#arming-why-a-schedule-might-not-run).

## Reading the kettle's history

The app keeps the last 90 days of boils and errors under *Kettle settings > History*. Each entry shows the time, the target, how long the boil took and any error code. If you contact support from the app, the last ten light codes are attached to your message automatically.

## When to contact support

Contact support from the *Support* tab in the app if:

- E02 returns after the kettle has been unplugged for a minute,
- E01 appears with a clean, well-filled kettle,
- E07 appears with the base in a cool place,
- the kettle or the base has been dropped or has been under water, or
- you can see damage to the cord.

Stop using the kettle in the last two cases.
