// Morrow's Terrace — every tuning number, colour, crop and season in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Real seconds of play in one garden day before it ends on its own (N ends it early). */
export const DAY_SECONDS = 40;

/** Days in one season; four seasons make the 28-day campaign. */
export const SEASON_DAYS = 7;
export const TOTAL_DAYS = 28;

/** Beds: 3 rows of 4, twelve plots the gardener works. */
export const BEDS = { cols: 4, rows: 3, count: 12 };

/** A crop grows one stage a day when watered and fed; in its season it grows 1.5x. */
export const STAGES = 5; // 0 sprout, 1 seedling, 2 bush, 3 budding, 4 ripe
export const WATER_NEED = 25; // below this a bed is too dry to grow
export const SOIL_NEED = 20; // below this a bed is too poor to grow
export const WATER_DRAIN = 12; // water lost per bed each day (summer +6, winter -4)
export const SOIL_DRAIN = 6; // soil lost per bed each day
export const DRY_DAYS_TO_WILT = 2; // dry days in a row before a crop wilts

export const START_COINS = 30;
export const COMPOST_COST = 18;
export const COMPOST_SOIL = 30;

/** Bram's stall: seeds are scarce — in-season stock 2 a day, off-season 1. */
export const STOCK_IN_SEASON = 2;
export const STOCK_OFF_SEASON = 1;
/** What a harvested crop sells for: in-season is plentiful (×1), off-season
 *  is scarce and pays a premium (×1.5) — so slow off-season crops are worth the wait. */
export const SELL_IN_SEASON = 1;
export const SELL_OFF_SEASON = 1.5;

/** The four seasons of the campaign. Each has its own goal, its bonus crops
 *  (they grow twice as fast and sell for double), and its own weather. */
export const SEASONS = [
  {
    id: 'spring', name: 'SPRING', title: 'Sprout Season',
    goal: 'Harvest 16 crops', goalCrops: 16, goalCoins: 0, goalPumpkins: 0,
    bonus: ['radish', 'pea', 'strawberry'], drain: 10,
    sky: ['#ffd9a0', '#fff3d6'], hill: '#8fae6b',
  },
  {
    id: 'summer', name: 'SUMMER', title: 'Sun Season',
    goal: 'Earn 260 coins', goalCrops: 0, goalCoins: 260, goalPumpkins: 0,
    bonus: ['carrot', 'tomato', 'berry'], drain: 18,
    sky: ['#ffb347', '#ffe9a8'], hill: '#6da054',
  },
  {
    id: 'autumn', name: 'AUTUMN', title: 'Harvest Moon',
    goal: 'Harvest 18 crops, incl. 4 Moon Pumpkins', goalCrops: 18, goalCoins: 0, goalPumpkins: 4,
    bonus: ['corn', 'pumpkin', 'bean'], drain: 12,
    sky: ['#e8965a', '#f7d9a0'], hill: '#a8763e',
  },
  {
    id: 'winter', name: 'WINTER', title: 'Frost Season',
    goal: 'Harvest 16 crops', goalCrops: 16, goalCoins: 0, goalPumpkins: 0,
    bonus: ['lettuce', 'turnip', 'squash'], drain: 8,
    sky: ['#bcd3e8', '#eef4fa'], hill: '#7d94a8',
  },
];

/**
 * The twelve crops. `days` is days to ripe when watered; `seed` is the shop price
 * of one seed; `price` is the base market price of one harvested crop; `season`
 * is the season it belongs to (its bonus season). `leaf`/`fruit` are the colours
 * the renderer draws at every stage, so each crop reads differently when ripe.
 */
export const CROPS = [
  { id: 'radish', name: 'DAWN RADISH', short: 'RADISH', days: 2, seed: 6, price: 8, season: 'spring', leaf: '#3f7d44', fruit: '#d93a4b', shape: 'root' },
  { id: 'lettuce', name: 'FROST LETTUCE', short: 'LETTUCE', days: 2, seed: 6, price: 7, season: 'winter', leaf: '#a8c686', fruit: '#cfe3a8', shape: 'ball' },
  { id: 'pea', name: 'DEW PEA', short: 'PEA', days: 3, seed: 8, price: 11, season: 'spring', leaf: '#4c9a4c', fruit: '#7bc47f', shape: 'vine' },
  { id: 'carrot', name: 'SUNBEAM CARROT', short: 'CARROT', days: 3, seed: 10, price: 12, season: 'summer', leaf: '#2f7d32', fruit: '#e87722', shape: 'root' },
  { id: 'tomato', name: 'EMBER TOMATO', short: 'TOMATO', days: 3, seed: 12, price: 14, season: 'summer', leaf: '#3a7d3a', fruit: '#e0392f', shape: 'cluster' },
  { id: 'bean', name: 'HARVEST BEAN', short: 'BEAN', days: 3, seed: 10, price: 13, season: 'autumn', leaf: '#4a8f3c', fruit: '#8fce6e', shape: 'vine' },
  { id: 'corn', name: 'GOLDEN CORN', short: 'CORN', days: 4, seed: 14, price: 18, season: 'autumn', leaf: '#5a9e3f', fruit: '#f2c230', shape: 'stalk' },
  { id: 'berry', name: 'MIST BERRY', short: 'BERRY', days: 4, seed: 16, price: 20, season: 'summer', leaf: '#4a6b3a', fruit: '#7b4ba8', shape: 'cluster' },
  { id: 'strawberry', name: 'FIRSTLIGHT STRAWBERRY', short: 'STRAWBRY', days: 4, seed: 16, price: 22, season: 'spring', leaf: '#3f7d44', fruit: '#e0304e', shape: 'cluster' },
  { id: 'turnip', name: 'SNOW TURNIP', short: 'TURNIP', days: 4, seed: 12, price: 16, season: 'winter', leaf: '#5d8a4a', fruit: '#efe6d8', shape: 'root' },
  { id: 'pumpkin', name: 'MOON PUMPKIN', short: 'PUMPKIN', days: 5, seed: 18, price: 26, season: 'autumn', leaf: '#4a7d33', fruit: '#e8862a', shape: 'pumpkin' },
  { id: 'squash', name: 'LANTERN SQUASH', short: 'SQUASH', days: 5, seed: 18, price: 24, season: 'winter', leaf: '#4a7d33', fruit: '#d97b1e', shape: 'pumpkin' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** The three watering cans. A better can pours more water and splashes wider:
 *  brass waters one bed, copper its neighbours too, silver a whole row. */
export const CANS = [
  { id: 'brass', name: 'BRASS CAN', water: 30, splash: 0, cost: 0 },
  { id: 'copper', name: 'COPPER CAN', water: 45, splash: 1, cost: 40 },
  { id: 'silver', name: 'SILVER CAN', water: 60, splash: 3, cost: 90 },
];

export const TOOLS = ['trowel', 'can', 'basket'];
export const TOOL_NAMES = { trowel: 'TROWEL · plant', can: 'CAN · water', basket: 'BASKET · harvest' };

/** The eight feats. Each is a named ribbon the garden earns once. */
export const FEATS = [
  { id: 'first-sprout', name: 'FIRST SPROUT', detail: 'Plant your first seed' },
  { id: 'green-thumb', name: 'GREEN THUMB', detail: '6 beds growing at once' },
  { id: 'full-bed', name: 'FULL TERRACE', detail: 'All 12 beds planted' },
  { id: 'hundred-coins', name: 'MARKET DAY', detail: 'Hold 100 coins' },
  { id: 'pumpkin-moon', name: 'PUMPKIN MOON', detail: 'Harvest a Moon Pumpkin' },
  { id: 'four-seasons', name: 'FOUR SEASONS', detail: 'Reach Winter' },
  { id: 'master-gardener', name: 'MASTER GARDENER', detail: 'Harvest 25 crops' },
  { id: 'rain-saver', name: 'RAIN SAVER', detail: 'End a day with every bed watered 50+' },
];

export const PALETTE = {
  skyTop: '#ffd9a0',
  skyBottom: '#fff3d6',
  hillFar: '#a8bd7d',
  hillNear: '#8fae6b',
  soil: '#6b4a2f',
  soilDark: '#54371f',
  soilLight: '#8a6238',
  bedWood: '#7a5230',
  bedWoodDark: '#5d3d22',
  path: '#d9c39a',
  text: '#2e2118',
  textLight: '#fff8ec',
  muted: '#7a6a58',
  panel: '#fff8ec',
  panelEdge: '#c9a86a',
  gold: '#b8860b',
  water: '#3a7bd5',
  red: '#c0392b',
  green: '#2e7d32',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'morrows-terrace.best';
