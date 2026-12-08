---
title: "Pairing with the app"
summary: "Connect the K2 to the Kettlebird app over Bluetooth, join it to your 2.4 GHz Wi-Fi network, and fix the pairing problems we see most."
group: Set up
order: 2
updated: 2026-10-20
---

Pairing connects the kettle to the Kettlebird app on your phone. It happens in two stages: the phone finds the kettle over Bluetooth, then hands it the name and password of your Wi-Fi network. After that the kettle talks to the app over Wi-Fi, and Bluetooth is only used as a fallback when the phone is next to the kettle.

You need the app for schedules, Altitude mode, descale mode and firmware updates. Everything else works from the base.

## Before you start

Check these four things first. Between them they account for nearly every failed pairing.

- **The Wi-Fi network is 2.4 GHz.** The K2 does not support 5 GHz networks and cannot see them. Most home routers broadcast both bands under one name, which is fine.
- **The network uses WPA2 or WPA3 with a password.** Open networks, networks with a sign-in web page (as in hotels) and WPA2-Enterprise networks with a user name are not supported.
- **The phone is within 3 m of the kettle** with Bluetooth switched on.
- **The kettle is on its base** and the base is plugged in. There does not need to be water in it.

The app runs on phones with Bluetooth 5.0 or later. It asks for the Bluetooth permission and, on some phones, the location permission that the operating system ties to Bluetooth scanning. It does not read your location.

## Pair the kettle

1. Hold the power button for five seconds until the ring blinks blue. The kettle is now in pairing mode and stays in it for three minutes.
2. Open the Kettlebird app and choose *Add kettle*.
3. Pick the device named K2 followed by four digits, for example `K2-4417`. The four digits are the last four of the serial number printed under the base.
4. Choose your Wi-Fi network from the list and type its password. The kettle joins your 2.4 GHz Wi-Fi network.
5. Wait for the ring to turn solid green for two seconds. The app shows the kettle's home screen.

The whole sequence takes under a minute. If the kettle has not joined the network after 90 seconds, the ring returns to blinking blue, the app shows error E04, and you can try again from step 4.

To cancel pairing mode without pairing, press the power button once.

## Name the kettle

After pairing, the app asks for a name such as "Kitchen" or "Office". The name appears in notifications ("Kitchen is at 80 °C") and in exported schedule files. You can change it later under *Kettle settings > Name*.

## Share the kettle with other people

The person who paired the kettle is its owner. The owner can invite up to four other accounts under *Kettle settings > Sharing*, for five in total. Each invited person installs the app, signs in and accepts the invitation; they do not need to put the kettle in pairing mode.

Everyone who shares a kettle sees and edits the same schedules. Only the owner can update firmware, turn on Altitude mode, reset the kettle or remove other people.

## Wi-Fi requirements in detail

| Requirement | Supported | Not supported |
|---|---|---|
| Band | 2.4 GHz, channels 1 to 13 | 5 GHz, 6 GHz |
| Security | WPA2-Personal, WPA3-Personal, WPA2/WPA3 mixed | Open networks, WEP, WPA2-Enterprise |
| Network name | Up to 32 characters, visible or hidden | Names containing emoji |
| Password | 8 to 63 characters | |
| Sign-in | None | Web sign-in pages (captive portals) |
| Addressing | DHCP | Static addresses set on the kettle |

The kettle makes outbound connections only, on port 8883, to the Kettlebird cloud. You do not need to open any ports on your router.

### Mesh routers and band steering

Mesh systems and routers with "band steering" push devices toward 5 GHz. The K2 ignores this and stays on 2.4 GHz, but during pairing the phone may be on 5 GHz while the kettle is on 2.4 GHz. That is fine as long as both bands belong to the same network. If pairing fails at step 4 on a mesh system, stand next to the main router, not a satellite, and try again.

### Guest networks

A guest network works for firmware updates and remote control, but most routers isolate guest devices from each other. With isolation on, the app cannot reach the kettle directly when you are at home and falls back to the cloud relay, which adds about a second to each command.

### Hidden networks

Choose *Other network* at the bottom of the list in step 4, then type the name exactly, including capital letters.

## Change the Wi-Fi network

You do not need to pair again when you get a new router or change the password. Open *Kettle settings > Wi-Fi > Change network* while your phone is within 3 m of the kettle; the app uses Bluetooth to send the new details.

If the old network no longer exists and the app cannot reach the kettle at all, reset the network settings as described below and pair again. Your schedules are stored on the kettle and survive a network reset.

## Reset the network settings

Hold the power button for 15 seconds until the ring blinks white. You will see it blink blue at five seconds; keep holding. The kettle forgets its Wi-Fi network and its Bluetooth pairing but keeps its schedules, its last target temperature and its firmware.

To erase everything, including schedules, use *Kettle settings > Factory reset* in the app. A factory reset also removes the kettle from every account that shared it.

## Use the kettle without Wi-Fi

If you would rather the kettle never connected to the internet, choose *Bluetooth only* in step 4 instead of a Wi-Fi network. In this mode:

- The app controls the kettle only when the phone is within Bluetooth range, about 10 m indoors.
- Schedules still run, because they are stored on the kettle. The kettle's clock is set from the phone each time the app connects.
- Firmware updates are sent from the phone over Bluetooth and take about 12 minutes instead of four.
- Remote control from outside the home and sharing with other accounts are not available.

## Troubleshooting pairing

### The app does not list the kettle

The ring must be blinking blue. If it is not, hold the power button for five seconds again. If it is, switch the phone's Bluetooth off and on, and check that no other phone nearby already has the app open on the *Add kettle* screen: the kettle talks to one phone at a time.

### The kettle is listed but will not join Wi-Fi (E04)

The password is wrong, the network is 5 GHz only, or the router is refusing new devices. Check the password by connecting another device. If your router has a setting such as "access control" or "MAC filtering", add the kettle's address, which the app shows on the E04 screen.

### The kettle pairs, then shows as offline

The Wi-Fi signal at the kettle is weak. Kettles tend to live in corners, next to a refrigerator or a microwave oven, both of which block 2.4 GHz signals. The app shows signal strength under *Kettle settings > Wi-Fi*; below two bars, move the kettle or the router. The kettle retries the network every 30 seconds and reconnects within two minutes of a router restart.

### The ring blinks blue by itself

Someone held the power button for five seconds. Press it once to cancel. If it happens often, turn on the child lock described in [dial and controls](/docs/dial-and-controls).

If none of this helps, the [service status](/status) page shows whether the Kettlebird cloud is having problems, and the [light codes](/docs/light-codes) guide lists every ring pattern and error code.
