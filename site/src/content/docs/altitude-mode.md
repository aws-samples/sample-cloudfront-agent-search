---
title: "Altitude mode"
summary: "Above 1500 m water boils well below 100 °C. Altitude mode makes the K2 stop at the local boiling point."
group: Reference
order: 2
updated: 2026-05-12
---

Water boils below 100 °C at altitude, because the air pressure is lower. A kettle told to reach 100 °C in a mountain town never gets there: the water boils at, say, 93 °C and stays at 93 °C, and the kettle keeps heating until so much water has boiled off that the dry-boil guard trips.

Above 1500 m, turn on Altitude mode in the app so the kettle stops at the local boiling point.

## Turn it on

1. Open the app and tap the kettle.
2. Tap *Kettle settings > Altitude mode*.
3. Switch it on. Only the owner of the kettle can change this setting.

You do not enter your altitude. From firmware 2.3.0 the kettle finds the boiling point itself.

## How it works

With Altitude mode on, the kettle watches for a plateau. If the water is above 85 °C, the element is at full power and the temperature has not risen by 0.2 °C in 8 seconds, the water is boiling. The kettle switches off, beeps once and shows `ALT` on the display for three seconds, followed by the temperature it stopped at.

It remembers that temperature as the local boiling point and from then on:

- Any target above the local boiling point is treated as "boil". The dial still turns to 100 °C.
- Targets below it behave as normal.
- Keep warm holds 5 °C below the local boiling point when the target was a boil.

The kettle measures the boiling point again on every full boil, so it follows the weather and follows you if you move.

## Boiling point by altitude

| Altitude | Water boils at about |
|---|---|
| Sea level | 100 °C |
| 500 m | 98 °C |
| 1000 m | 97 °C |
| 1500 m | 95 °C |
| 2000 m | 93 °C |
| 2500 m | 92 °C |
| 3000 m | 90 °C |
| 3500 m | 88 °C |

As a rule of thumb the boiling point falls by 1 °C for every 300 m. Weather moves it by a further degree either way.

## Below 1500 m

Between sea level and 1500 m you do not need Altitude mode. The kettle already stops a normal boil when it sees steam at the lid sensor, a few seconds after the water boils. Altitude mode matters higher up because the gap between the boiling point and 100 °C is large enough that the kettle would otherwise keep trying to close it.

Leaving Altitude mode on at sea level does no harm. A boil ends about five seconds sooner.

## Brewing at altitude

A lower boiling point changes what you can brew:

- **Green, white and oolong teas** are unaffected. Their targets are below the boiling point even at 3000 m.
- **Black tea** wants 96 °C, which is out of reach above about 1200 m. Use a boil and steep for 5 minutes instead of 4.
- **Herbal infusions** want a full boil. Add 2 minutes to the steep.
- **Pour-over coffee** at 93 °C is at or above the boiling point from 2000 m. Use a boil, and grind a little finer.

## The limit

The K2 is rated for use up to 3500 m. Higher than that, water boils below 88 °C and the kettle can no longer tell a boil from a slow heat. It still works for targets up to 85 °C.
