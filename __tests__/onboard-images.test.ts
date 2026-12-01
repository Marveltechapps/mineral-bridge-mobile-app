import { onboardTiles } from '../src/lib/onboardImages';

const lot = (name: string, img: string, mineral = name) => ({ name, form: name, mineral, img });

const SHEET = [
  lot('Gold Dust', 'https://cdn.example/gold-dust.png', 'precious-metal-gold'),
  lot('Gold Bullion Bars', 'https://cdn.example/gold-bars.png', 'precious-metal-gold'),
  lot('Gold Dore Bars', 'https://cdn.example/dore.png', 'precious-metal-gold'),
  lot('Copper ore', 'https://cdn.example/copper-ore.png', 'critical-mineral-copper'),
  lot('Copper Metal', 'https://cdn.example/copper-metal.png', 'critical-mineral-copper'),
  lot('Lithium Carbonate Powder', 'https://cdn.example/carbonate.png', 'critical-mineral-lithium'),
  lot('Lithium Spodumene Ore', 'https://cdn.example/spodumene.png', 'critical-mineral-lithium'),
  lot('Emerald -Raw/Polished', 'https://cdn.example/emerald.png', 'gemstone-emerald'),
  lot('Quartz Powder', 'https://cdn.example/powder.png', 'industrial-mineral-quartz'),
  lot('Quartz Lumps', 'https://cdn.example/quartz.png', 'industrial-mineral-quartz'),
  lot('Cobalt Ore', 'https://cdn.example/cobalt-ore.png', 'critical-mineral-cobalt'),
  lot('Cobalt Hydroxide', 'https://cdn.example/cobalt.png', 'critical-mineral-cobalt'),
  lot('Gold Bullion', '/assets/m4/gold-bullion.png', 'gold-bullion'),
];

describe('onboarding sheet images', () => {
  it('uses the uploaded Master Sheet photo for each tile and skips bundled placeholders', () => {
    const tiles = onboardTiles(SHEET);
    expect(tiles.map((tile) => tile.url)).toEqual([
      'https://cdn.example/gold-bars.png',
      'https://cdn.example/copper-metal.png',
      'https://cdn.example/spodumene.png',
      'https://cdn.example/emerald.png',
      'https://cdn.example/quartz.png',
      'https://cdn.example/cobalt.png',
    ]);
  });

  it('prefers a cathode photo over copper metal when the sheet has one', () => {
    const tiles = onboardTiles([...SHEET, lot('Copper Cathode', 'https://cdn.example/cathode.png', 'copper')]);
    expect(tiles[1]?.url).toBe('https://cdn.example/cathode.png');
  });

  it('leaves a tile empty when that mineral has no uploaded image', () => {
    const tiles = onboardTiles(SHEET.filter((row) => !row.name.includes('Quartz Lumps')));
    expect(tiles[4]?.url).toBe('');
  });
});
