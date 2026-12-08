// Service status of the Kettlebird cloud, served by /api/status.json and
// rendered in the browser on /status. A real site would read this from a
// monitoring system; here the data is fixed and only the timestamp changes.
export const components = [
  {
    id: 'app-api',
    name: 'App sign-in and settings',
    status: 'operational',
    note: 'Account sign-in, kettle list and settings sync.',
  },
  {
    id: 'schedule-service',
    name: 'Schedules',
    status: 'operational',
    note: 'Sends scheduled boils to kettles. Schedules already stored on a kettle run without it.',
  },
  {
    id: 'firmware-delivery',
    name: 'Firmware delivery',
    status: 'operational',
    note: 'Serves firmware 2.4.1 to kettles that ask for an update.',
  },
  {
    id: 'heron-relay-us-east',
    name: 'Remote control relay, Americas',
    status: 'operational',
    note: 'Carries commands from the app to kettles when the phone is away from home.',
  },
  {
    id: 'heron-relay-eu-west',
    name: 'Remote control relay, Europe',
    status: 'degraded',
    note: 'Commands sent from outside the home network may take up to 20 seconds to reach the kettle. Control over Bluetooth and the home Wi-Fi network is not affected.',
  },
  {
    id: 'heron-relay-ap-south',
    name: 'Remote control relay, Asia Pacific',
    status: 'operational',
    note: 'Carries commands from the app to kettles when the phone is away from home.',
  },
];

export const incidents = [
  {
    id: 'inc-0412',
    component: 'heron-relay-eu-west',
    title: 'Slow remote commands in Europe',
    state: 'monitoring',
    summary:
      'One of three relay hosts in heron-relay-eu-west was taken out of rotation after it began dropping connections. Capacity is reduced until its replacement is in service.',
  },
];
