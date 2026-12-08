// The people who write The Steep. All of them are invented.
export const authors = [
  {
    slug: 'juniper-quillfeather',
    name: 'Juniper Quillfeather',
    role: 'Tea editor',
    bio: 'Juniper Quillfeather runs the tasting table at Kettlebird, where every tea in the brewing guide was brewed at nine temperatures and scored blind. She writes about leaf, water and time, and drinks more oolong than is sensible.',
  },
  {
    slug: 'barnaby-thistlewick',
    name: 'Barnaby Thistlewick',
    role: 'Firmware engineer',
    bio: 'Barnaby Thistlewick writes the software inside the K2 and the release notes that go with it. Before kettles he worked on thermostats, which he describes as kettles that take all day.',
  },
  {
    slug: 'odalys-fernwright',
    name: 'Odalys Fernwright',
    role: 'Water and materials',
    bio: 'Odalys Fernwright is a chemist by training and looks after everything at Kettlebird that touches water: steel, seals, scale and the test rig that boils kettles around the clock.',
  },
  {
    slug: 'pip-marlowe-sedge',
    name: 'Pip Marlowe-Sedge',
    role: 'Coffee and buying guides',
    bio: 'Pip Marlowe-Sedge spent years behind a coffee bar before joining Kettlebird support. Pip writes the coffee recipes and the buying guides, and answers a good share of the messages sent from the app.',
  },
];

export const authorBySlug = (slug) => authors.find((a) => a.slug === slug);
