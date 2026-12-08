// Questions for the /support page. Answers are HTML strings so they can link
// to the page that covers the topic in full.
export const faq = [
  {
    group: 'Buying and delivery',
    items: [
      {
        q: 'Which version should I order, 230 V or 120 V?',
        a: 'Order the version that matches your mains supply. The 230 V kettle draws 1800 W and boils a full 1.5 liters in about four and a half minutes. The 120 V kettle draws 1500 W and takes about six minutes. The two bases are not interchangeable, and neither works through a travel voltage converter.',
      },
      {
        q: 'How long does delivery take?',
        a: 'Orders placed before 2 pm on a working day leave the warehouse the same day. Standard delivery takes three to five working days and is free on orders of $60 or more; below that it costs $6. You get a tracking link when the parcel is collected.',
      },
      {
        q: 'Can I return the kettle after I have used it?',
        a: 'Yes. You have 30 days from the delivery date to return a kettle, used or not, for a full refund. Descale it and dry it before you pack it. The details, including what cannot be returned, are in the <a href="/docs/returns">returns policy</a>.',
      },
    ],
  },
  {
    group: 'Setting up',
    items: [
      {
        q: 'Do I need the app to use the kettle?',
        a: 'No. The power button and the dial on the base do everything except schedules, Altitude mode and firmware updates. Turn the dial to a temperature and press power once. The kettle remembers the last temperature you used.',
      },
      {
        q: 'Why can the app not find my kettle?',
        a: 'Pairing starts over Bluetooth, so check that Bluetooth is on and the phone is within 3 m of the kettle. The kettle then joins Wi-Fi, which must be a 2.4 GHz network using WPA2 or WPA3; it cannot see 5 GHz networks. If it was paired before, hold the power button for 15 seconds until the ring blinks white to reset the network settings, then start again. The <a href="/docs/pairing">pairing guide</a> covers mesh routers and guest networks.',
      },
      {
        q: 'Can two people control the same kettle?',
        a: 'Yes. The person who paired the kettle can invite up to four other accounts from <em>Kettle settings &gt; Sharing</em>. Everyone sees the same eight schedules; there is not a separate set per person.',
      },
    ],
  },
  {
    group: 'Everyday use',
    items: [
      {
        q: 'How little water can I boil?',
        a: 'At least 0.3 liters, which is the MIN line inside the kettle. With less than that the temperature probe is not covered and the dry-boil guard may trip, which shows as the ring blinking red three times.',
      },
      {
        q: 'How long does keep warm last?',
        a: 'Up to 60 minutes, then the kettle switches off. Opening the lid or lifting the kettle off the base for more than two minutes ends keep warm early. See <a href="/docs/keep-warm">keep warm</a>.',
      },
      {
        q: 'Is the outside of the kettle hot to touch?',
        a: 'The body is double-walled, so the outside stays below 45 °C even with boiling water inside. The lid and the spout do get hot. Steam leaves through the spout, so keep your hand clear of it when you pour.',
      },
      {
        q: 'Will a schedule boil the kettle if I forgot to fill it?',
        a: 'No. A schedule only runs if the kettle was armed after it was last filled: press the power button twice, and the ring flashes green twice to confirm. Lifting the kettle off the base disarms it. This is explained in <a href="/docs/app-schedules">schedules in the app</a>.',
      },
    ],
  },
  {
    group: 'Care and faults',
    items: [
      {
        q: 'The ring is amber. Is the kettle broken?',
        a: 'No. Solid amber after a boil means the kettle has detected scale on the element and wants descaling. It keeps working in the meantime. Follow the <a href="/docs/descaling">descaling guide</a>: 30 g of citric acid in 500 ml of water at 60 °C for 20 minutes.',
      },
      {
        q: 'Can I descale with vinegar?',
        a: 'Please do not. Vinegar removes scale, but the lid seal absorbs the smell and gives it back to every kettle of water for weeks. If it has already happened, replace the seal (part number KB-L6).',
      },
      {
        q: 'The kettle switches off before the water boils.',
        a: 'Either the lid is not fully closed, or you live high enough that water boils before it reaches the target. Press the lid until it clicks. Above 1500 m, turn on <a href="/docs/altitude-mode">Altitude mode</a> in the app.',
      },
      {
        q: 'How do I make a warranty claim?',
        a: 'Open the app, go to <em>Support</em> and choose <em>Start a claim</em>. Have your proof of purchase ready. Most claims are answered within five working days. The K2 has a two-year limited warranty, and the heating element is covered for five years; the full terms are on the <a href="/docs/warranty">warranty page</a>.',
      },
    ],
  },
];
