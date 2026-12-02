// The screenshot scenes behind ?shot=spring|summer|autumn|harvest. Each one plays
// the real rules forward from a fresh garden for a fixed number of days, steered
// by a simple autopilot (harvest the ripe, plant the season's crops, water every
// bed, end the day), so the frame is what a real game really looks like and the
// same seed always gives the same frame. No scene is a mockup: every bed, price
// and wilt in it came out of garden.js.
import { CROPS, STAGES } from './config.js';
import { seasonOf } from './garden.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** One tended day: harvest the ripe, plant the season's crops in empty beds, water all. */
function tendDay(garden, skipWater, noShop) {
  const state = garden.state;
  const season = seasonOf(state.day);
  // Season crops first (fast), then off-season (slow but premium) — buy what is in stock.
  const candidates = [
    ...CROPS.filter((c) => c.season === season.id),
    ...CROPS.filter((c) => c.season !== season.id).sort((a, b) => a.seed - b.seed),
  ];
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    if (bed.crop !== null && bed.stage === STAGES - 1) {
      state.tool = 'basket';
      garden.useTool(i);
    }
  }
  for (let i = 0; i < state.beds.length; i += 1) {
    if (state.beds[i].crop !== null) continue;
    const crop = candidates.find((c) => (state.seeds[c.id] ?? 0) > 0 || ((state.stock[c.id] ?? 0) > 0 && state.coins >= c.seed));
    if (!crop) continue;
    state.selectedCrop = crop.id;
    if ((state.seeds[crop.id] ?? 0) <= 0) garden.buySeed(crop.id);
    state.tool = 'trowel';
    garden.useTool(i);
  }
  state.tool = 'can';
  for (let i = 0; i < state.beds.length; i += 1) {
    if (state.beds[i].crop === null || i === skipWater) continue;
    garden.useTool(i);
  }
  if (!noShop) {
    if (state.coins >= 40 && state.canLevel === 0) garden.buyCan(1);
    if (state.coins >= 90 && state.canLevel === 1) garden.buyCan(2);
  }
  garden.endDay();
}

/** Play forward until the garden reaches `day` (its day counter is that day). */
function playUntil(garden, day, skipWaterOn, noShop) {
  let guard = 0;
  while (garden.state.day < day && guard < 40) {
    const skip = skipWaterOn !== undefined && garden.state.day >= skipWaterOn ? 11 : undefined;
    tendDay(garden, skip, noShop);
    guard += 1;
  }
}

/**
 * Set `garden` to the named scene (spring, summer, autumn, harvest; any other
 * name is spring) and return the screen to draw over it and the best harvest
 * to show.
 */
export function stageShot(name, garden) {
  garden.reset();
  const state = garden.state;
  if (name === 'summer') {
    playUntil(garden, 10);
    state.tool = 'can';
    state.bedIndex = 5;
    return { screen: SCREEN_PLAY, best: state.harvestedTotal };
  }
  if (name === 'autumn') {
    playUntil(garden, 18);
    state.tool = 'basket';
    state.bedIndex = 2;
    return { screen: SCREEN_PLAY, best: state.harvestedTotal };
  }
  if (name === 'harvest') {
    // Bed 11 is left unwatered from day 15 on, so one crop wilts and the
    // end screen carries its numbered WHY IT WILTED diagnosis. No shop here:
    // a better can would splash water onto bed 11 and save it.
    playUntil(garden, 29, 15, true);
    return { screen: SCREEN_OVER, best: state.harvestedTotal };
  }
  if (name === 'title') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  // spring (the cover): plant in three waves over two days, watering every
  // day, so the beds show sprouts, seedlings and bushes side by side.
  const spring = CROPS.filter((c) => c.season === 'spring');
  const waves = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]];
  for (let wave = 0; wave < waves.length; wave += 1) {
    for (const bedIndex of waves[wave]) {
      // Bed 11 takes a radish, not a second strawberry: with 14 coins left
      // the 16-coin strawberry is unaffordable, and the cover shows all 12
      // beds planted — a radish is exactly what a player with 14 coins buys.
      const crop = bedIndex === 11 ? spring[0] : spring[bedIndex % spring.length];
      state.selectedCrop = crop.id;
      if ((state.seeds[crop.id] ?? 0) <= 0) garden.buySeed(crop.id);
      state.tool = 'trowel';
      garden.useTool(bedIndex);
    }
    state.tool = 'can';
    for (const bedIndex of waves[wave]) garden.useTool(bedIndex);
    if (wave < waves.length - 1) garden.endDay();
  }
  state.tool = 'can';
  state.bedIndex = 1;
  return { screen: SCREEN_PLAY, best: 0 };
}
