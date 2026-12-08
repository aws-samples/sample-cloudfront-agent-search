---
title: "How a kettle stops on the degree"
description: "Switching a heater off at 80 °C leaves you with water at 86. The control problem inside a temperature kettle, and how the K2 solves it."
date: 2026-06-09
category: Engineering
tags: [temperature, safety, firmware]
author: barnaby-thistlewick
figure: { kind: curve, value: 80, caption: 'The K2 cuts its power in stages over the last five degrees, so the water arrives at the target instead of passing it.' }
---

It sounds like the easiest job in engineering. Put a thermometer in the water. Switch the heater on. When the thermometer says 80, switch it off.

Do exactly that and you get water at 86 °C. Our first prototype, an ordinary kettle with a probe taped inside, overshot by eleven degrees with a small fill. Most of the first year of Kettlebird went on closing that gap.

## Where the extra heat comes from

Three places.

**The element is hotter than the water.** At full power the heating element and the steel floor above it sit well above the water temperature. When the power cuts, that stored heat has nowhere to go but up into the water. In a K2 it is worth about 2 °C in a full kettle and much more in a small fill, because the same stored heat is shared among less water.

**The water is not all at one temperature.** Water heated from below rises in plumes. Near the floor it can be several degrees hotter than at the surface. A probe reads the water around it, not the average.

**The measurement is late.** A probe has mass. It takes a moment to warm up, so what it reports is the temperature of a second or so ago. While the water is rising by a degree every few seconds, that lag matters.

## The simple fix that does not work

The obvious answer is to switch off early: aim for 80, cut the power at 76 and coast in.

It works for one amount of water. Cut at 76 with a full kettle and you coast to 78. Cut at 76 with a third of a liter and you coast to 83. The right moment depends on how much water is in the kettle, and the kettle does not have a scale.

## What the K2 does

### It works out how much water there is

The kettle knows how much power it is putting in, and the probe tells it how fast the temperature is rising. Divide one by the other and you have the amount of water: 1800 W raising the temperature by one degree every 3.5 seconds means about 1.5 liters. One degree every 0.7 seconds means 0.3 liters.

The kettle makes that estimate during the first 15 seconds of every boil. Everything afterwards uses it.

### It eases off before the target

The probe is read four times a second. Five degrees below the target, the kettle starts cutting power in steps. It does this by switching the element on and off in a pattern, since an element is either on or off: three half-seconds on and one off, then two and two, then one and three. By the last degree the element is delivering about 30% of full power.

How early the easing starts, and how steeply, depends on the water estimate. A small fill starts earlier.

### It predicts the coast

At each reading the kettle asks: if I cut the power now, where will the water end up? It answers from the element temperature, which it also measures, and the water estimate. When the predicted end point equals the target, it cuts the power for good.

The result is that the temperature curve bends over and meets the target line from below.

### It corrects itself

After each boil the kettle compares where the water settled with where it predicted. If it was half a degree high, it adjusts its figures for next time. This is why a brand-new kettle is at its least accurate on its first few boils, and why accuracy holds as limescale slowly changes how the element sheds heat.

## Holding the temperature

Keep warm is the same problem at lower stakes. The kettle lets the water fall half a degree, then gives the element a pulse of a second or two. Because it knows the amount of water, it knows how long a pulse it needs.

Above 95 °C it does not try. Holding water close to a boil means making steam continuously, so keep warm holds 95 °C at most.

## What can still go wrong

**Very small fills.** Below 0.3 liters the probe is not covered. The kettle is measuring steam, and none of the above applies. That is the reason for the MIN line.

**Heavy limescale.** A crust on the floor stores extra heat and releases it slowly. The kettle's correction copes with a thin layer. A thick one makes small fills overshoot by a degree or two, and is one of the signs behind the amber ring.

**Stirring.** If you stir the water or drop in a tea basket while the kettle is heating, the hot and cool layers mix and the reading jumps. The kettle treats a sudden jump as noise and waits for it to settle.

## Why we care about one degree

For black tea, a degree or two is nothing. For green tea, the gap between 80 °C and 86 °C is the gap between sweet and bitter, which is where this company started. A kettle that shows 80 on its display and delivers 86 is worse than one with no display at all, because you trust it.

On the production line every K2 is checked against a reference thermometer at a full boil, and rejected if it is more than half a degree out.
