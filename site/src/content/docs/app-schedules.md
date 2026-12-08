---
title: "Schedules in the app"
summary: "Set the K2 to heat at fixed times on chosen days, arm it safely, and export or import schedules as a JSON file."
group: Daily use
order: 4
updated: 2026-10-20
---

A schedule heats the kettle to a chosen temperature at a chosen time on the days you pick. The app holds up to 8 schedules per kettle. Schedules are stored on the kettle itself, so they run when your phone is switched off and when the internet is down.

You need a kettle that is [paired with the app](/docs/pairing) to create schedules. Running them needs nothing but the kettle.

## What a schedule contains

| Field | Values | Notes |
|---|---|---|
| Name | Up to 24 characters | Shown in notifications |
| Time | Any minute of the day | The time heating **finishes**, not when it starts |
| Days | Any combination of the seven days | At least one |
| Target temperature | 40 °C to 100 °C | In steps of 1 °C |
| Keep warm | 0 to 60 minutes | In steps of 5 |
| Enabled | On or off | A disabled schedule is kept but does not run |

The time you set is when the water will be ready. The kettle works out when to start from how long the last few boils took, how much water it holds and how warm that water is. For a full kettle of cold water on a 230 V supply it starts about five minutes early. If the estimate is wrong, the water is ready up to a minute early rather than late.

## Create a schedule

1. Open the app and tap the kettle.
2. Tap *Schedules*, then *Add schedule*.
3. Set the time the water should be ready.
4. Choose the days.
5. Set the target temperature. The app suggests the temperatures you have used most.
6. Choose a keep-warm duration, or leave it at 0 to switch off as soon as the target is reached.
7. Tap *Save*. The ring flashes green once when the kettle has stored the schedule.

Two schedules on the same kettle must be at least 15 minutes apart. The app refuses to save a schedule that falls closer than that to another one on any shared day.

## Arming: why a schedule might not run

A kettle that switches itself on must never heat an empty pot, or one with yesterday's water and a tea basket still in it. So a schedule only runs if the kettle is **armed**.

To arm the kettle:

1. Fill it with at least 0.3 liters of fresh water.
2. Close the lid and put the kettle on its base.
3. Press the power button twice within one second. The ring flashes green twice, and a small clock symbol appears on the display.

You can also arm from the app with *Arm for next schedule*, but only while the phone is on the same Wi-Fi network as the kettle or within Bluetooth range. You cannot arm from outside the home, because you cannot see into the kettle from there.

The kettle disarms itself when any of these happens:

- A schedule runs. Each arming is good for one scheduled boil.
- The kettle is lifted off the base.
- The lid is opened.
- 24 hours pass without a schedule running.

If a schedule comes due and the kettle is not armed, nothing heats. The app sends the notification "Skipped: kettle was not armed" and the schedule stays enabled for its next day.

### Checks at the moment of heating

Even when armed, the kettle checks three things before it heats:

| Check | If it fails |
|---|---|
| The probe is under water (at least 0.3 liters) | The schedule is skipped; the ring blinks red three times |
| The lid is closed | The schedule is skipped; the ring blinks amber twice |
| The water is cooler than the target | The kettle goes straight to keep warm, or does nothing if keep warm is 0 |

## Edit, pause and delete

Tap a schedule to change any field. Changes reach the kettle within a few seconds when it is online, or the next time it connects.

- **Pause one schedule:** switch off *Enabled*.
- **Pause all schedules:** tap *Schedules > Holiday mode* and choose a return date. All schedules resume at midnight at the start of that date. Holiday mode can last up to 60 days.
- **Delete:** swipe the schedule left and tap *Delete*. This cannot be undone, which is one reason to keep an export.

Everyone who [shares the kettle](/docs/pairing#share-the-kettle-with-other-people) sees the same schedules. There is one set of 8 per kettle, not per person.

## Time zones and the kettle's clock

The kettle keeps its own clock so schedules run offline. It sets the clock from the internet once a day over Wi-Fi, or from the phone each time the app connects in Bluetooth-only mode. Without either, the clock drifts by up to two seconds a day.

Schedules follow local wall-clock time. When the clocks change for summer time, a 06:45 schedule still runs at 06:45. The kettle takes its time zone from the phone of the owner at the time of pairing; change it under *Kettle settings > Time zone* if you move the kettle.

If the kettle loses power, it keeps the time for about 48 hours on an internal capacitor. After a longer cut the display shows `--:--` in the app's schedule screen and schedules are suspended until the clock is set again, which happens on its own as soon as the kettle reconnects.

## Notifications

For each schedule the app can send:

- "Ready": the target temperature was reached.
- "Keep warm ending": 5 minutes of keep warm are left.
- "Skipped": the schedule did not run, with the reason.

Turn each one on or off under *Schedules > Notifications*. Notifications need the kettle to be online; the schedule itself does not.

## Export and import schedules

From firmware 2.4.0, you can export all the schedules on a kettle to a JSON file and import them to the same kettle or another one. Use it as a backup before a factory reset, or to copy a set of schedules to a second kettle at the office.

To export, tap *Schedules > Export*. The app saves a file named after the kettle and the date, for example `kitchen-schedules-2026-09-14.json`.

```json
{
  "format": "kettlebird-schedules",
  "version": 2,
  "kettle": "K2-4417",
  "exportedAt": "2026-09-14T06:12:00Z",
  "timezone": "Europe/Lisbon",
  "schedules": [
    {
      "id": 1,
      "name": "Weekday tea",
      "enabled": true,
      "time": "06:45",
      "days": ["mon", "tue", "wed", "thu", "fri"],
      "targetC": 96,
      "keepWarmMinutes": 20
    },
    {
      "id": 2,
      "name": "Weekend pour-over",
      "enabled": true,
      "time": "08:30",
      "days": ["sat", "sun"],
      "targetC": 93,
      "keepWarmMinutes": 30
    },
    {
      "id": 3,
      "name": "Afternoon green tea",
      "enabled": false,
      "time": "15:00",
      "days": ["mon", "wed", "fri"],
      "targetC": 80,
      "keepWarmMinutes": 0
    }
  ]
}
```

### Fields in the export file

| Field | Type | Meaning |
|---|---|---|
| `format` | string | Always `kettlebird-schedules` |
| `version` | number | `2` since firmware 2.4.0 |
| `kettle` | string | The Bluetooth name of the kettle the file came from |
| `exportedAt` | string | When the file was written, in UTC |
| `timezone` | string | The kettle's time zone; times in the file are local to it |
| `schedules[].id` | number | 1 to 8; the slot on the kettle |
| `schedules[].time` | string | 24-hour `HH:MM`, the time the water is ready |
| `schedules[].days` | array | Any of `mon`, `tue`, `wed`, `thu`, `fri`, `sat`, `sun` |
| `schedules[].targetC` | number | 40 to 100, always in Celsius even if the app shows Fahrenheit |
| `schedules[].keepWarmMinutes` | number | 0 to 60, a multiple of 5 |

To import, tap *Schedules > Import* and pick a file. The app checks the file before it changes anything and shows what it found. An import **replaces** all the schedules on the kettle; it does not merge. The app refuses a file that has more than 8 schedules, two schedules less than 15 minutes apart on a shared day, a target outside 40 to 100, or a `version` it does not know.

You can edit the file by hand. The app ignores fields it does not recognise, so you can add a `"note"` to a schedule for your own use.

## Limits

| Limit | Value |
|---|---|
| Schedules per kettle | 8 |
| Minimum gap between schedules | 15 minutes |
| Keep warm per schedule | 0 to 60 minutes |
| Arming lasts | 24 hours, or one scheduled boil |
| Holiday mode | Up to 60 days |
| Clock kept without power | About 48 hours |

## Troubleshooting schedules

### The schedule did not run

Open *Schedules > History*. Each scheduled boil of the last 90 days is listed with its result. The usual reasons are that the kettle was not armed, that it was lifted off the base overnight, or that the lid was open.

### The water was ready too early

The kettle learns from recent boils. If you usually schedule a full kettle and filled it halfway this time, it finished early and, with keep warm at 0, cooled before you got to it. Set a keep-warm duration of 10 or 15 minutes to cover the difference.

### The schedule ran an hour out after the clocks changed

This was a fault in firmware 2.4.0 and is fixed in 2.4.1. [Update the firmware](/docs/firmware-updates).

### The app says "Schedules not synced"

The kettle is offline, so the change is waiting on the phone. It is sent when the kettle reconnects. Check the Wi-Fi signal under *Kettle settings > Wi-Fi*, and the [service status](/status) page.
