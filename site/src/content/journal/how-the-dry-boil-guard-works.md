---
title: "How the dry-boil guard works"
description: "What happens inside the K2 when it is switched on without enough water, why the minimum fill is 0.3 liters, and what to do after the ring blinks red."
date: 2026-09-09
category: Engineering
tags: [safety, limescale, altitude]
author: barnaby-thistlewick
figure: { kind: kettle, ring: 'var(--ring-red)', readout: 'E01', caption: 'Three red blinks and E01 on the display: the dry-boil guard has cut the power.' }
---

Every electric kettle has some protection against being switched on empty. This is how the K2's works, why it sometimes trips when the kettle is not empty, and why you should wait before refilling.

## The problem

The heating element in a K2 is a 1800 W ring bonded to the underside of the steel floor. With water above it, the floor cannot get much hotter than the water: the heat goes straight into it. With no water, there is nowhere for the heat to go, and the floor climbs by roughly 15 °C every second. Within half a minute it would be hot enough to discolour the steel and damage the seals.

## Two layers

The K2 has two separate protections.

**The dry-boil guard** is a temperature sensor on the element, read by the kettle's processor. When the element passes 125 °C the processor cuts the power, blinks the ring red three times, shows E01 and sounds a long beep. In an empty kettle this happens about six seconds after switch-on. The guard resets by itself once the element has cooled below 60 °C.

**The thermal fuse** is a small one-time fuse wired in series with the element. It has no software in it. If the element ever reaches 190 °C, which can only happen if the guard has failed, the fuse melts and the kettle never heats again. It is there for the one case nobody wants to think about, and it cannot be reset or replaced at home.

In testing, every K2 is switched on dry once on the production line to confirm the guard trips. The fuse is tested by sample, since testing it destroys it.

## Why 0.3 liters?

The minimum fill has less to do with the element than with the temperature probe. The probe stands 18 mm above the floor. Below 0.3 liters the water does not cover it, so the kettle is measuring steam and air instead of water, reads low, and keeps heating a small puddle that is already boiling. The puddle boils away, and then the guard trips.

So the MIN line is the level at which the probe is safely under water with the kettle on a surface that is not quite flat.

## When it trips with water in the kettle

There are three ordinary causes.

1. **Heavy scale.** A thick crust insulates the floor from the water. The element overheats even though the kettle is full. Descale with a double-strength solution.
2. **Altitude.** Above 1500 m, a kettle aiming for 100 °C never arrives, boils its water away and trips the guard at the end. Turn on Altitude mode.
3. **Something other than water.** Milk and soup burn onto the floor and act like scale.

## Why the guard is not set lower

A trip point closer to 100 °C would cut the power sooner. We tried 110 °C in early firmware and withdrew it. During an ordinary boil the element sits 8 °C to 12 °C above the water, and a little scale widens that gap. At 110 °C, kettles in hard-water homes tripped in the middle of normal boils, which taught their owners to ignore the red ring. A warning that people have learned to ignore protects nobody.

At 125 °C the guard never trips in a clean kettle with water in it, and still acts within seconds when there is none.

## After it trips

Lift the kettle off the base and let it cool for 10 minutes before you refill it. The wait is not for the electronics. Cold water on a floor at 125 °C contracts the steel unevenly and, repeated often enough, can warp it so that the kettle rocks on its base.

One dry boil does a K2 no harm. The guard is rated for 500 trips. If yours trips often, the cause is nearly always one of the three above, and the [light codes guide](/docs/light-codes#e01-dry-boil-guard-tripped) walks through them.
