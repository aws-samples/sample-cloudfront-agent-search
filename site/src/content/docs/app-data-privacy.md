---
title: "Privacy of app data"
summary: "What the Kettlebird app and the K2 record, where it is kept, how long for, and how to export or delete it."
group: Policies
order: 3
updated: 2026-10-20
---

The Kettlebird app knows when you boiled water and to what temperature. That is not very sensitive, but it does show when someone is at home, so this page says exactly what is recorded and how to remove it.

## What is recorded

| Data | Where it is kept | Kept for |
|---|---|---|
| Account: your sign-in address and display name | Kettlebird cloud | Until you delete the account |
| Kettle: serial number, name, firmware version, time zone | Kettlebird cloud and the kettle | Until the kettle is removed |
| Schedules | The kettle, with a copy in the cloud for syncing between phones | Until deleted |
| Boil history: time, target, duration, result | Kettlebird cloud | 90 days, then deleted |
| Light codes and error codes | Kettlebird cloud | 90 days, then deleted |
| Care record: dates of descales | Kettlebird cloud | For the life of the kettle, as warranty evidence |
| Wi-Fi network name and password | The kettle only | Until a network reset |
| Diagnostic logs | The kettle | Sent only when you contact support |

## What is not recorded

- Your location. The app asks for the Bluetooth permission in order to find the kettle; on some phones the operating system labels this as a location permission. The app does not read or send your position.
- Your altitude. Altitude mode works from the boiling point the kettle measures, and that figure stays on the kettle.
- Your Wi-Fi password. It goes from the phone to the kettle over an encrypted Bluetooth link and is never sent to the cloud.
- What you brewed. The kettle knows a temperature, not a tea.
- Anything heard or seen. The kettle has no microphone and no camera.

## How it is used

Your data is used to run the features you can see: syncing schedules between phones, showing history, sending notifications and handling warranty claims.

We also count things across all kettles, without identifying anyone, to find faults: for example, how often error E05 follows an update. That is how the clock-change fault in firmware 2.4.0 was found.

We do not sell data, share it with advertisers or use it to market other products to you.

## Who else handles it

Notifications pass through the push service run by the maker of your phone's operating system. Payments in the app are handled by a payment processor; we never see a card number. The cloud runs on rented servers in the region closest to where the kettle was first paired.

## See or export your data

Tap *Account > My data > Export*. Within 24 hours you receive a link to a ZIP file containing your account details, kettles, schedules (in the same JSON format as a [schedule export](/docs/app-schedules#export-and-import-schedules)), boil history and care record.

## Delete your data

- **One kettle's history:** *Kettle settings > History > Clear history*.
- **A kettle:** *Kettle settings > Remove kettle*. Its history is deleted from the cloud at once. If you are the owner, a factory reset is sent to the kettle.
- **Your account:** *Account > Delete account*. Everything linked to the account is deleted within 30 days. Kettles you own are factory reset; kettles shared with you are simply unlinked.

The care record is the one exception: it stays with the kettle's serial number, not your account, so that a later owner can make a warranty claim. It contains only dates.

## Use the kettle with no account

The button and the dial need no account and no app. In [Bluetooth-only mode](/docs/pairing#use-the-kettle-without-wi-fi) the kettle never connects to the internet; history and schedules stay on the phone and the kettle.

## Children

The app is not intended for children under 13 and we do not knowingly create accounts for them.

## Changes to this page

When what we record changes, this page is updated before the app is, and the app shows a notice the next time it is opened.
