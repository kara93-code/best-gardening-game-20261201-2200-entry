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
  const seasonCrops = CROPS.filter((c) => c.season === ({ spring: 'spring', summer: 'summer', autumn: 'autumn', winter: 'winter' })[state.day <= 7 ? 'spring' : state.day <= 14 ? 'summer' : state.day <= 21 ? 'autumn' : 'winter']);
  let pick = 0;
  for (let i = 0; i < 12; i += 1) {
    const bed = state.beds[i];
    if (bed.crop !== null && bed.stage === STAGES - 1) {
      state.tool = 'basket';
      garden.useTool(i);
    }
  }
  for (let i = 0; i < 12; i += 1) {
    if (state.beds[i].crop !== null) continue;
    const crop = seasonCrops[pick++ % seasonCrops.length];
    state.selectedCrop = crop.id;
    if ((state.seeds[crop.id] ?? 0) <= 0) garden.buySeed(crop.id);
    state.tool = 'trowel';
    garden.useTool(i);
  }
  state.tool = 'can';
  for (let i = 0; i < 12; i += 1) if (state.beds[i].crop !== null) garden.useTool(i);
  if (state.coins >= 40 && state.canLevel === 0) garden.buyCan(1);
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
  assert.equal(state.beds[0].stage, STAGES - 1, 'in-season radish is ripe after one watered day');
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
  assert.match(springGoal.text, /Harvest 6 crops/);
  for (let day = 0; day < 7; day += 1) tendDay(garden);
  assert.equal(garden.state.day, 8);
  const summerGoal = garden.seasonGoal();
  assert.match(summerGoal.text, /Earn 120 coins/);
});
