import { HymnSection } from '../types';

/**
 * Predefined sections/themes for grouping hymns.
 * Developers can add/remove sections here.
 */
export const sections: HymnSection[] = [
  {
    id: 'worship',
    name: 'Worship & Praise',
    description: 'Hymns of adoration and worship',
    order: 1,
  },
  {
    id: 'sabbath',
    name: 'Sabbath',
    description: 'Hymns for Sabbath worship',
    order: 2,
  },
  {
    id: 'second-coming',
    name: 'Second Coming',
    description: 'Hymns about the return of Christ',
    order: 3,
  },
  {
    id: 'faith-trust',
    name: 'Faith & Trust',
    description: 'Hymns about trusting in God',
    order: 4,
  },
  {
    id: 'prayer',
    name: 'Prayer',
    description: 'Hymns of prayer and devotion',
    order: 5,
  },
  {
    id: 'grace-mercy',
    name: 'Grace & Mercy',
    description: 'Hymns about God\'s grace',
    order: 6,
  },
  {
    id: 'morning',
    name: 'Morning Worship',
    description: 'Hymns for morning devotion',
    order: 7,
  },
  {
    id: 'evening',
    name: 'Evening Worship',
    description: 'Hymns for evening devotion',
    order: 8,
  },
  {
    id: 'communion',
    name: 'Communion',
    description: 'Hymns for the Lord\'s Supper',
    order: 9,
  },
  {
    id: 'closing',
    name: 'Closing Hymns',
    description: 'Hymns for closing worship',
    order: 10,
  },
];

/** Quick lookup map */
export const sectionMap = new Map(sections.map(s => [s.id, s]));
