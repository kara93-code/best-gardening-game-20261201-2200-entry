// Headless tests for Morrow's Terrace: the garden rules run with no browser.
// Run: node --test sim.mjs (from this directory).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from './game/src/random.js';
import { createGarden, EVENT_OVER, EVENT_WILT } from './game/src/garden.js';
import { CROPS, STAGES } from './game/src/config.js';
import { stageShot } from './game/src/shots.js';

function freshGarden(seed = 7) {
  return createGarden(createRandom(seed));
}

/** The same tended-day autopilot the screenshot scenes use. */
function tendDay(garden) {
  const state = garden.state;
  const seasonId = state.day <= 7 ? 'spring' : state.day <= 14 ? 'summer' : state.day <= 21 ? 'autumn' : 'winter';
  // Season crops first (fast), then off-season (slow but premium) — buy what is in stock.
  const candidates = [
    ...CROPS.filter((c) => c.season === seasonId),
    ...CROPS.filter((c) => c.season !== seasonId).sort((a, b) => a.seed - b.seed),
  ];
  for (let i = 0; i < 12; i += 1) {
    const bed = state.beds[i];
    if (bed.crop !== null && bed.stage === STAGES - 1) {
      state.tool = 'basket';
      garden.useTool(i);
    }
  }
  for (let i = 0; i < 12; i += 1) {
    if (state.beds[i].crop !== null) continue;
    const crop = candidates.find((c) => (state.seeds[c.id] ?? 0) > 0 || ((state.stock[c.id] ?? 0) > 0 && state.coins >= c.seed));
    if (!crop) continue;
    state.selectedCrop = crop.id;
    if ((state.seeds[crop.id] ?? 0) <= 0) garden.buySeed(crop.id);
    state.tool = 'trowel';
    garden.useTool(i);
  }
  state.tool = 'can';
  for (let i = 0; i < 12; i += 1) if (state.beds[i].crop !== null) garden.useTool(i);
  if (state.coins >= 40 && state.canLevel === 0) garden.buyCan(1);
  if (state.coins >= 90 && state.canLevel === 1) garden.buyCan(2);
  garden.endDay();
}

test('plant, water, grow and harvest: a spring radish ripens and sells', () => {
  const garden = freshGarden();
  const state = garden.state;
  state.selectedCrop = 'radish';
  state.tool = 'trowel';
  garden.useTool(0);
  assert.equal(state.beds[0].crop, 'radish');
  assert.equal(state.seeds.radish, 3);
  state.tool = 'can';
  garden.useTool(0);
  assert.ok(state.beds[0].water >= 30);
  garden.endDay();
  assert.equal(state.beds[0].stage, 3, 'in-season radish is budding after one watered day (1.5x growth)');
  garden.endDay();
  assert.equal(state.beds[0].stage, STAGES - 1, 'in-season radish is ripe after two watered days');
  const coinsBefore = state.coins;
  state.tool = 'basket';
  garden.useTool(0);
  assert.equal(state.beds[0].crop, null);
  assert.equal(state.harvestedTotal, 1);
  assert.ok(state.coins > coinsBefore, 'harvest pays at the market price');
});

test('a crop left dry wilts with a numbered diagnosis', () => {
  const garden = freshGarden();
  const state = garden.state;
  state.selectedCrop = 'radish';
  state.tool = 'trowel';
  garden.useTool(3);
  let wilted = false;
  for (let day = 0; day < 3; day += 1) {
    const events = garden.endDay();
    if (events & EVENT_WILT) wilted = true;
  }
  assert.ok(wilted, 'two dry days wilt the crop');
  assert.equal(state.beds[3].wilted, true);
  assert.ok(state.wiltLog.length >= 1);
  assert.match(state.wiltLog[0], /WILTED — DAWN RADISH: water \d+% < 25% for 2 days\. FIX:/);
});

test('the full 28-day campaign ends with a grade and a real harvest', () => {
  const garden = freshGarden();
  let over = false;
  for (let day = 0; day < 28; day += 1) {
    tendDay(garden);
    if (garden.state.over) {
      over = true;
      break;
    }
  }
  assert.ok(over, 'the campaign ends on day 28');
  assert.equal(garden.state.day, 29);
  assert.ok(garden.state.finalGrade !== null);
  assert.ok(garden.state.harvestedTotal >= 20, `harvested ${garden.state.harvestedTotal}, expected 20+`);
  assert.equal(garden.state.seasonGrades.length, 4, 'one grade per season');
  assert.ok(garden.state.earnedTotal > 0);
  assert.ok(garden.state.seasonGrades.some((g) => g.grade === 'S+'), `season grades ${JSON.stringify(garden.state.seasonGrades)} include S+`);
  assert.equal(garden.state.finalGrade, 'S+', 'near-optimal autopilot earns S+ overall');
});

test('the same seed gives the same campaign', () => {
  const run = () => {
    const garden = freshGarden(42);
    for (let day = 0; day < 28 && !garden.state.over; day += 1) tendDay(garden);
    return [garden.state.harvestedTotal, garden.state.earnedTotal, garden.state.coins, garden.state.finalGrade];
  };
  assert.deepEqual(run(), run());
});

test('every screenshot scene stages without throwing and shows beds growing', () => {
  for (const name of ['spring', 'summer', 'autumn', 'harvest']) {
    const garden = freshGarden(7);
    const scene = stageShot(name, garden);
    assert.ok(scene.screen, `${name} returns a screen`);
    const planted = garden.state.beds.filter((b) => b.crop !== null).length;
    assert.ok(planted >= 8, `${name}: ${planted} beds planted, expected 8+`);
    if (name === 'harvest') {
      assert.equal(garden.state.over, true);
      assert.ok(garden.state.wiltLog.length >= 1, 'harvest scene carries a wilt diagnosis');
    }
  }
});

test('season goals differ: spring counts harvests, summer counts coins', () => {
  const garden = freshGarden();
  const springGoal = garden.seasonGoal();
  assert.match(springGoal.text, /Harvest 16 crops/);
  for (let day = 0; day < 7; day += 1) tendDay(garden);
  assert.equal(garden.state.day, 8);
  const summerGoal = garden.seasonGoal();
  assert.match(summerGoal.text, /Earn 260 coins/);
});

test('market stock is limited per day and restocks tomorrow', () => {
  const garden = freshGarden();
  const state = garden.state;
  assert.equal(state.stock.radish, 2, 'in-season radish stock is 2');
  assert.equal(state.stock.carrot, 1, 'off-season carrot stock is 1');
  state.coins = 100;
  assert.equal(garden.buySeed('radish'), true);
  assert.equal(garden.buySeed('radish'), true);
  assert.equal(state.stock.radish, 0);
  assert.equal(garden.buySeed('radish'), false, 'third radish today is sold out');
  garden.endDay();
  assert.equal(state.stock.radish, 2, 'stock resets the next day');
});

test('off-season crops pay a premium, in-season crops pay less', () => {
  const garden = freshGarden();
  const state = garden.state;
  // Spring: radish in-season (×1), carrot off-season (×1.5), jitter 0.8–1.2, rounded.
  const radishRatio = state.market.radish / 8;
  const carrotRatio = state.market.carrot / 12;
  assert.ok(radishRatio >= 0.7 && radishRatio <= 1.3, `radish sells ×${radishRatio.toFixed(2)}`);
  assert.ok(carrotRatio >= 1.1 && carrotRatio <= 1.9, `carrot sells ×${carrotRatio.toFixed(2)}`);
});

test('the season projection reads days left, pace and a landing number', () => {
  const garden = freshGarden();
  const state = garden.state;
  const before = garden.projection();
  assert.equal(before.daysLeft, 7);
  assert.equal(before.unit, 'crops');
  assert.equal(before.target, 16, 'spring goal is 16 crops');
  assert.equal(before.projected, 0, 'nothing planted on day 1, nothing coming');
  for (let day = 0; day < 3; day += 1) tendDay(garden);
  const mid = garden.projection();
  assert.equal(mid.daysLeft, 4, `day 4 of spring: ${mid.daysLeft} days left`);
  assert.ok(mid.projected >= 8, `day 4 spring projection ${mid.projected} — planted beds ripening by day 7`);
  // Autumn projects pumpkins (the binding counter), not the harvest count.
  const autumnGarden = freshGarden();
  for (let day = 0; day < 17; day += 1) tendDay(autumnGarden);
  const autumnProj = autumnGarden.projection();
  assert.equal(autumnProj.unit, 'pumpkins');
  assert.equal(autumnProj.target, 4);
  assert.ok(autumnProj.projected >= 2, `day 18 autumn projection ${autumnProj.projected} pumpkins`);
});

test('grades separate the exceptional from the good: S+ above the goal, S at it', () => {
  const overachiever = freshGarden();
  overachiever.state.day = 7;
  overachiever.state.seasonHarvest = 24;
  overachiever.endDay();
  assert.equal(overachiever.state.seasonGrades[0].grade, 'S+', '24 of 16 crops is S+');
  const onTarget = freshGarden();
  onTarget.state.day = 7;
  onTarget.state.seasonHarvest = 16;
  onTarget.endDay();
  assert.equal(onTarget.state.seasonGrades[0].grade, 'S', '16 of 16 crops is S');
  const struggler = freshGarden();
  struggler.state.day = 7;
  struggler.state.seasonHarvest = 8;
  struggler.endDay();
  assert.equal(struggler.state.seasonGrades[0].grade, 'B', '8 of 16 crops is B');
});

test('R2 economy: no season goal finishes in the first half of its season', () => {
  const garden = freshGarden();
  const firstDone = {};
  for (let day = 1; day <= 28 && !garden.state.over; day += 1) {
    tendDay(garden);
    const seasonId = garden.state.day <= 7 ? 'spring' : garden.state.day <= 14 ? 'summer' : garden.state.day <= 21 ? 'autumn' : 'winter';
    const dayInSeason = ((day - 1) % 7) + 1;
    if (garden.seasonGoal().done && firstDone[seasonId] === undefined) {
      firstDone[seasonId] = dayInSeason;
    }
  }
  for (const season of ['spring', 'summer', 'autumn', 'winter']) {
    const doneDay = firstDone[season];
    assert.ok(doneDay === undefined || doneDay >= 4, `${season} goal finished on day ${doneDay} of the season — too early`);
  }
  // And the campaign is far leaner than R1's 3,364 coins with all-S grades.
  assert.ok(garden.state.earnedTotal < 2000, `earned ${garden.state.earnedTotal}, expected under 2,000`);
});
