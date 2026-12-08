---
title: "Descaling"
summary: "When and how to remove limescale from the K2 with citric acid, how the kettle detects scale, and what to do when the amber ring will not clear."
group: Care
order: 1
updated: 2026-10-20
---

Limescale is the chalky crust that hard water leaves on anything that heats it. In a kettle it coats the floor above the heating element and the temperature probe. A scaled kettle is slower, louder and less accurate, and in the end the element overheats. Descaling dissolves the crust with a mild acid. It takes about half an hour, nearly all of it waiting.

## When to descale

Descale when the ring shows amber after a boil, or every four weeks in hard-water areas, whichever comes first.

If you know how hard your water is, use this table. Your water supplier publishes the figure, usually in milligrams of calcium carbonate per liter.

| Water | Hardness (mg/L as calcium carbonate) | Descale every |
|---|---|---|
| Soft | Under 60 | 12 weeks |
| Moderately hard | 60 to 120 | 8 weeks |
| Hard | 120 to 180 | 4 weeks |
| Very hard | Over 180 | 2 weeks |

These intervals assume about four boils a day. If the kettle sits on keep warm for hours every day, halve them: scale forms fastest in water that is held hot.

You can also just look. White or grey patches on the floor of the kettle, flakes in the spout filter, or a kettle that rumbles more than it used to all mean it is time.

## What you need

- 30 g of food-grade citric acid. That is one Kettlebird descaling sachet (part number KB-D4, sold in boxes of six) or two level tablespoons from a bag.
- 500 ml of water.
- About 30 minutes.

<svg viewBox="0 0 640 150" role="img" aria-label="Three steps: mix, hold at 60 degrees for 20 minutes, rinse twice" style="max-width:36rem;height:auto">
  <g font-family="sans-serif" font-size="15" fill="#15211f">
    <rect x="1" y="1" width="190" height="148" rx="6" fill="#ffffff" stroke="#c6d1cd"></rect>
    <rect x="225" y="1" width="190" height="148" rx="6" fill="#ffffff" stroke="#c6d1cd"></rect>
    <rect x="449" y="1" width="190" height="148" rx="6" fill="#ffffff" stroke="#c6d1cd"></rect>
    <path d="M60 46h70l-8 62H68z" fill="#dde6e3" stroke="#0e4a54" stroke-width="3"></path>
    <path d="M64 78h62l-4 30H68z" fill="#2e7f9a"></path>
    <circle cx="320" cy="76" r="34" fill="none" stroke="#0e4a54" stroke-width="3"></circle>
    <path d="M320 54v22l14 10" fill="none" stroke="#eeb034" stroke-width="5" stroke-linecap="round"></path>
    <path d="M510 50c0 24 22 24 22 48M544 50c0 24 22 24 22 48" fill="none" stroke="#2e7f9a" stroke-width="5" stroke-linecap="round"></path>
    <text x="96" y="136" text-anchor="middle">Mix</text>
    <text x="320" y="136" text-anchor="middle">Hold</text>
    <text x="544" y="136" text-anchor="middle">Rinse</text>
  </g>
</svg>

## Descale by hand

1. Take out the tea infuser basket and the gooseneck spout if they are fitted. Leave the spout filter in; it needs descaling too.
2. Mix 500 ml of water with 30 g of citric acid in the kettle. Swirl until the crystals have dissolved.
3. Set the target to 60 °C and press the power button. Hot acid works faster than cold, but boiling it makes it foam out of the spout.
4. When the kettle reaches 60 °C, leave it for 20 minutes. Turn on keep warm for 20 minutes if the kitchen is cold.
5. Pour the solution away down the sink. It is safe for drains and septic tanks.
6. Rinse twice: fill to the MAX line with cold water, swirl, and pour it away, two times.
7. Boil one full kettle of fresh water and pour it away before you make a drink.

Do not use vinegar: it leaves a smell in the lid seal. If a kettle has already been descaled with vinegar and the water tastes of it, replace the seal with a new one (part number KB-L6).

## Descale mode in the app

From firmware 2.4.0 the app can run steps 3 and 4 for you.

1. Mix the solution in the kettle as above and put the kettle on the base.
2. In the app, tap *Care > Descale*.
3. The kettle heats to 60 °C and holds it for 20 minutes. The ring pulses amber slowly and the display shows `DES` followed by the minutes remaining.
4. When the kettle beeps three times, pour the solution away and rinse twice.
5. Tap *Done* in the app. The amber ring clears and the app records the date.

Descale mode ignores the lid sensor's keep-warm rule, so you can lift the lid to look without ending the cycle. It still stops if you lift the kettle off the base for more than two minutes.

## How the kettle detects scale

The K2 has no scale sensor. It notices scale by its effect on heating.

A clean kettle transfers heat from the element to the water quickly. A crust of scale insulates the element, so the element runs hotter for the same rise in water temperature. The kettle measures both: the water with the probe, the element with a second sensor in the base plate. When the gap between them during a boil is more than 14 °C wider than it was when the kettle was new, on three boils in a row, the ring shows solid amber after each boil until the kettle is descaled.

Three things follow from this:

- The amber ring appears **after** a boil, not during it, and goes out when you lift the kettle. It is a reminder, not a fault. The kettle keeps working.
- Very small boils, close to the 0.3 liter minimum, are not counted, because they heat too quickly to measure.
- The kettle cannot see scale that is only on the walls or the lid. That scale is harmless.

### Clearing the amber ring

The ring clears on its own when the kettle sees a descale: a hold at 55 °C to 65 °C for at least 15 minutes, followed by a boil in which the heating gap is back to normal. If you used descale mode, tapping *Done* clears it at once.

If the ring is still amber after a descale:

1. Look at the floor of the kettle. If scale is still visible, descale again with a fresh solution and leave it for 40 minutes instead of 20. Thick scale needs two passes.
2. If the floor is clean, boil two full kettles of water. The kettle needs to see normal boils to reset its measure.
3. If it is still amber, tap *Care > Mark as descaled* in the app.

In very hard water with firmware 2.4.0, the ring sometimes stayed amber after a successful descale. This is fixed in firmware 2.4.1.

## Stubborn scale

A kettle that has gone months without descaling in hard water may have a layer more than a millimeter thick. Do not chip at it with a knife or a scouring pad: scratches in the steel give new scale a foothold and can damage the probe.

Instead:

1. Descale with a double-strength solution: 60 g of citric acid in 500 ml of water.
2. Hold at 60 °C for 40 minutes.
3. Pour away, then wipe the floor with a soft cloth. The softened scale comes off as a paste.
4. Repeat once if needed, then rinse three times.

If scale has damaged the kettle, note that scale damage is not covered by the [warranty](/docs/warranty) when the kettle was not descaled. The app's care record, which lists the date of each descale, is accepted as evidence that it was.

## Other descalers

| Descaler | Use it? | Notes |
|---|---|---|
| Citric acid | Yes | What we recommend. No smell, cheap, food safe |
| Lemon juice | In a pinch | Use 250 ml of juice with 250 ml of water. Weaker, and leaves pulp in the filter |
| Vinegar | No | Works, but the lid seal absorbs the smell |
| Commercial kettle descaler (sulfamic or lactic acid) | Yes | Follow the packet, and keep the temperature at 60 °C or below |
| Bicarbonate of soda | No | It is alkaline and does not dissolve scale |
| Descaling tablets for coffee machines | Yes | One tablet per 500 ml |

## Slowing scale down

- Empty the kettle after use, particularly overnight. Scale forms as water sits and cools.
- Fill with only as much water as you need.
- Use filtered water. A jug filter removes roughly half of the hardness and doubles the interval between descales.
- Rinse the [spout filter](/docs/filter) weekly, so flakes do not build up there.

Do not use distilled or fully softened water all the time. It tastes flat in tea and, with nothing dissolved in it, can slowly pit stainless steel.
