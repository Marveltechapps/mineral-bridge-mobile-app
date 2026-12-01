import type { Product } from '../types/mineralBridge';

/** One onboarding tile. Matches a Master Sheet product form and ignores bundled placeholder art. */
interface Slot {
  tint: string;
  /** White card, used for the gold bars photo. */
  light: boolean;
  label: string;
  test: (blob: string) => boolean;
  rank: (blob: string) => number;
}

const http = (url: string) => /^https?:\/\//i.test(url);

const SLOTS: Slot[] = [
  {
    tint: 'precious',
    light: true,
    label: 'Gold bars',
    test: (b) => b.includes('gold') && /bullion\s*bars?/.test(b),
    rank: () => 0,
  },
  {
    tint: 'base',
    light: false,
    label: 'Copper',
    test: (b) => b.includes('copper') && (b.includes('cathode') || (b.includes('metal') && !b.includes('ore'))),
    rank: (b) => (b.includes('cathode') ? 0 : 1),
  },
  {
    tint: 'critical',
    light: false,
    label: 'Lithium ore',
    test: (b) => b.includes('lithium') && /\bore\b/.test(b),
    rank: (b) => (b.includes('spodumene') ? 0 : 1),
  },
  {
    tint: 'gems',
    light: false,
    label: 'Emeralds',
    test: (b) => b.includes('emerald') && (b.includes('rough') || b.includes('raw')),
    rank: (b) => (b.includes('rough') ? 0 : 1),
  },
  {
    tint: 'industrial',
    light: false,
    label: 'Quartz',
    test: (b) => b.includes('quartz') && b.includes('lump'),
    rank: () => 0,
  },
  {
    tint: 'critical',
    light: false,
    label: 'Cobalt hydroxide',
    test: (b) => b.includes('cobalt') && b.includes('hydroxide'),
    rank: () => 0,
  },
];

export interface OnboardTile {
  tint: string;
  light: boolean;
  label: string;
  /** https URL of the uploaded Master Sheet image. Empty until the catalogue has that photo. */
  url: string;
}

const blobOf = (p: Pick<Product, 'name' | 'form' | 'mineral'>) => `${p.name} ${p.form} ${p.mineral}`.toLowerCase();

/** Six onboarding photos, in grid order, taken from catalogue lots that carry a real image URL. */
export function onboardTiles(products: Pick<Product, 'name' | 'form' | 'mineral' | 'img'>[]): OnboardTile[] {
  return SLOTS.map((slot) => {
    const hits = products
      .filter((p) => http(p.img) && slot.test(blobOf(p)))
      .sort((a, b) => slot.rank(blobOf(a)) - slot.rank(blobOf(b)) || a.name.localeCompare(b.name));
    return { tint: slot.tint, light: slot.light, label: slot.label, url: hits[0]?.img || '' };
  });
}
