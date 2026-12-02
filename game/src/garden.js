// The garden's rules and state, with no drawing and no browser in it: twelve beds,
// twelve crops, four seasons, the market, the three cans, feats and the wilt
// diagnosis. tick() advances the day clock; endDay() grows every crop, drains
// water and soil, rolls the market and closes a season when its seventh day ends.
// Every number the HUD shows comes from here, and every one of them is a system:
// water and soil carry between days, the season rewards its own crops, and a
// wilted crop says exactly why it wilted and how to fix it.
import {
  BEDS, CANS, COMPOST_COST, COMPOST_SOIL, CROPS, CROP_BY_ID, DAY_SECONDS,
  DRY_DAYS_TO_WILT, FEATS, SEASONS, SEASON_DAYS, SELL_IN_SEASON,
  SELL_OFF_SEASON, SOIL_DRAIN, SOIL_NEED, STAGES, START_COINS,
  STOCK_IN_SEASON, STOCK_OFF_SEASON, TOTAL_DAYS, WATER_DRAIN, WATER_NEED,
} from './config.js';

export const EVENT_DAY = 1;
export const EVENT_SEASON = 2;
export const EVENT_OVER = 4;
export const EVENT_WILT = 8;
export const EVENT_FEAT = 16;
export const EVENT_HARVEST = 32;
export const EVENT_PLANT = 64;
export const EVENT_WATER = 128;

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / SEASON_DAYS))];
}

function gradeFor(ratio) {
  if (ratio >= 1.5) return 'S+';
  if (ratio >= 1) return 'S';
  if (ratio >= 0.75) return 'A';
  if (ratio >= 0.5) return 'B';
  return 'C';
}

const GRADE_POINTS = { 'S+': 5, S: 4, A: 3, B: 2, C: 1 };

export function createGarden(random) {
  const state = {
    day: 1, dayTime: 0, coins: START_COINS,
    seeds: {}, harvest: {}, beds: [],
    bedIndex: 0, tool: 'trowel', selectedCrop: 'radish', canLevel: 0,
    market: {}, stock: {}, feats: {}, featLog: [], wiltLog: [],
    harvestedTotal: 0, earnedTotal: 0, earnedToday: 0,
    seasonHarvest: 0, seasonEarned: 0, seasonPumpkins: 0,
    seasonGrades: [], seasonReport: null, over: false, finalGrade: null,
    log: [],
  };

  function freshBed() {
    return { crop: null, stage: 0, progress: 0, water: 0, soil: 70, dryDays: 0, wilted: false };
  }

  function rollMarket() {
    const season = seasonOf(state.day);
    for (const crop of CROPS) {
      const inSeason = crop.season === season.id;
      const jitter = 0.8 + random() * 0.4;
      // In-season is plentiful and cheap; off-season is scarce and pays 1.5x.
      state.market[crop.id] = Math.max(1, Math.round(crop.price * jitter * (inSeason ? SELL_IN_SEASON : SELL_OFF_SEASON)));
      state.stock[crop.id] = inSeason ? STOCK_IN_SEASON : STOCK_OFF_SEASON;
    }
  }

  function reset() {
    state.day = 1;
    state.dayTime = 0;
    state.coins = START_COINS;
    state.seeds = { radish: 4, pea: 4, carrot: 2, tomato: 2, lettuce: 2, strawberry: 2 };
    state.harvest = {};
    state.beds = [];
    for (let i = 0; i < BEDS.count; i += 1) state.beds.push(freshBed());
    state.bedIndex = 0;
    state.tool = 'trowel';
    state.selectedCrop = 'radish';
    state.canLevel = 0;
    state.market = {};
    state.stock = {};
    state.feats = {};
    state.featLog = [];
    state.wiltLog = [];
    state.harvestedTotal = 0;
    state.earnedTotal = 0;
    state.earnedToday = 0;
    state.seasonHarvest = 0;
    state.seasonEarned = 0;
    state.seasonPumpkins = 0;
    state.seasonGrades = [];
    state.seasonReport = null;
    state.over = false;
    state.finalGrade = null;
    state.log = ['Welcome to Morrow’s Terrace, Wren. Plant, water, harvest.'];
    rollMarket();
  }

  function say(message) {
    state.log.push(message);
    if (state.log.length > 6) state.log.shift();
  }

  function awardFeat(id) {
    if (state.feats[id]) return 0;
    state.feats[id] = true;
    const feat = FEATS.find((f) => f.id === id);
    state.featLog.push(feat.name);
    say(`Feat earned: ${feat.name} — ${feat.detail}.`);
    return EVENT_FEAT;
  }

  function checkFeats() {
    let events = 0;
    const planted = state.beds.filter((b) => b.crop !== null).length;
    if (planted >= 1) events |= awardFeat('first-sprout');
    if (planted >= 6) events |= awardFeat('green-thumb');
    if (planted >= 12) events |= awardFeat('full-bed');
    if (state.coins >= 100) events |= awardFeat('hundred-coins');
    if (state.harvestedTotal >= 25) events |= awardFeat('master-gardener');
    if (state.day > SEASON_DAYS * 3) events |= awardFeat('four-seasons');
    return events;
  }

  function moveSelection(dx, dy) {
    const col = state.bedIndex % BEDS.cols;
    const row = Math.floor(state.bedIndex / BEDS.cols);
    const nextCol = Math.min(BEDS.cols - 1, Math.max(0, col + dx));
    const nextRow = Math.min(BEDS.rows - 1, Math.max(0, row + dy));
    state.bedIndex = nextRow * BEDS.cols + nextCol;
  }

  function plantBed(index) {
    const bed = state.beds[index];
    if (bed.crop !== null) return 0;
    const crop = CROP_BY_ID[state.selectedCrop];
    if ((state.seeds[crop.id] ?? 0) <= 0) {
      say(`No ${crop.name} seeds left — buy more at Bram’s stall.`);
      return 0;
    }
    state.seeds[crop.id] -= 1;
    bed.crop = crop.id;
    bed.stage = 0;
    bed.progress = 0;
    bed.water = Math.max(bed.water, 30);
    bed.dryDays = 0;
    bed.wilted = false;
    say(`Planted ${crop.name}. Water it — dry soil grows nothing.`);
    return EVENT_PLANT | checkFeats();
  }

  function waterBed(index) {
    const bed = state.beds[index];
    if (bed.crop === null) {
      say('Nothing planted here yet — plant first, then water.');
      return 0;
    }
    const can = CANS[state.canLevel];
    const targets = [index];
    if (can.splash >= 1) {
      if (index % BEDS.cols > 0) targets.push(index - 1);
      if (index % BEDS.cols < BEDS.cols - 1) targets.push(index + 1);
    }
    if (can.splash >= 3) {
      const row = Math.floor(index / BEDS.cols);
      for (let c = 0; c < BEDS.cols; c += 1) {
        const other = row * BEDS.cols + c;
        if (!targets.includes(other)) targets.push(other);
      }
    }
    for (const target of targets) {
      const other = state.beds[target];
      other.water = Math.min(100, other.water + can.water);
      if (other.wilted && other.water >= 50) {
        other.wilted = false;
        other.dryDays = 0;
        say(`${CROP_BY_ID[other.crop].name} revived — watered back over 50%.`);
      }
    }
    const crop = CROP_BY_ID[bed.crop];
    say(`Watered ${crop.name} with the ${can.name} (+${can.water} water).`);
    let events = EVENT_WATER;
    if (state.beds.every((b) => b.crop === null || b.water >= 50)) events |= awardFeat('rain-saver');
    return events;
  }

  function harvestBed(index) {
    const bed = state.beds[index];
    if (bed.crop === null || bed.stage < STAGES - 1) return 0;
    const crop = CROP_BY_ID[bed.crop];
    const price = state.market[crop.id] ?? crop.price;
    state.coins += price;
    state.earnedTotal += price;
    state.earnedToday += price;
    state.seasonEarned += price;
    state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + 1;
    state.harvestedTotal += 1;
    state.seasonHarvest += 1;
    if (crop.id === 'pumpkin') {
      state.seasonPumpkins += 1;
      awardFeat('pumpkin-moon');
    }
    say(`Harvested ${crop.name} — sold for ${price} coins at Bram’s stall.`);
    state.beds[index] = freshBed();
    state.beds[index].soil = 70;
    return EVENT_HARVEST | checkFeats();
  }

  function useTool(index) {
    if (state.over) return 0;
    if (index !== undefined) state.bedIndex = index;
    if (state.tool === 'trowel') return plantBed(state.bedIndex);
    if (state.tool === 'can') return waterBed(state.bedIndex);
    return harvestBed(state.bedIndex);
  }

  function cycleSeed(direction) {
    const owned = CROPS.filter((c) => (state.seeds[c.id] ?? 0) > 0);
    if (owned.length === 0) return;
    const at = owned.findIndex((c) => c.id === state.selectedCrop);
    const next = owned[(at + direction + owned.length) % owned.length];
    state.selectedCrop = next.id;
  }

  function buySeed(cropId) {
    const crop = CROP_BY_ID[cropId];
    if ((state.stock[cropId] ?? 0) <= 0) {
      say(`${crop.name} seeds are sold out today — Bram’s stall restocks tomorrow.`);
      return false;
    }
    if (state.coins < crop.seed) {
      say(`Not enough coins for ${crop.name} seeds (${crop.seed} coins).`);
      return false;
    }
    state.coins -= crop.seed;
    state.stock[cropId] -= 1;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    say(`Bought 1 ${crop.name} seed for ${crop.seed} coins — ${state.stock[cropId]} left today.`);
    return true;
  }

  function buyCan(level) {
    const can = CANS[level];
    if (!can || level <= state.canLevel) return false;
    if (state.coins < can.cost) {
      say(`The ${can.name} costs ${can.cost} coins — save up at the market.`);
      return false;
    }
    state.coins -= can.cost;
    state.canLevel = level;
    say(`Bought the ${can.name} — water +${can.water}, splash ${can.splash === 0 ? '1 bed' : can.splash === 1 ? '3 beds' : 'a whole row'}.`);
    return true;
  }

  function buyCompost() {
    if (state.coins < COMPOST_COST) {
      say(`Compost costs ${COMPOST_COST} coins.`);
      return false;
    }
    state.coins -= COMPOST_COST;
    for (const bed of state.beds) bed.soil = Math.min(100, bed.soil + COMPOST_SOIL);
    say(`Compost spread — every bed +${COMPOST_SOIL} soil.`);
    return true;
  }

  function seasonGoal() {
    const season = seasonOf(state.day);
    if (season.goalCrops > 0 && season.goalPumpkins > 0) {
      return { text: season.goal, done: state.seasonHarvest >= season.goalCrops && state.seasonPumpkins >= season.goalPumpkins, ratio: Math.min(state.seasonHarvest / season.goalCrops, state.seasonPumpkins / season.goalPumpkins) };
    }
    if (season.goalCrops > 0) {
      return { text: season.goal, done: state.seasonHarvest >= season.goalCrops, ratio: state.seasonHarvest / season.goalCrops };
    }
    return { text: season.goal, done: state.seasonEarned >= season.goalCoins, ratio: state.seasonEarned / season.goalCoins };
  }

  /** How the season is going: days left, the pace the planted beds sustain,
   *  and where that pace lands by the season's last day — the tension the HUD
   *  shows. The landing number counts what is already banked plus every crop
   *  now growing that will ripen before the season ends (watered daily), so
   *  it reads from day one instead of waiting for the first harvest. */
  function projection() {
    const season = seasonOf(state.day);
    const elapsed = (state.day - 1) % SEASON_DAYS;
    const daysLeft = SEASON_DAYS - elapsed;
    const seasonStartDay = Math.floor((state.day - 1) / SEASON_DAYS) * SEASON_DAYS + 1;
    const seasonEndDay = seasonStartDay + SEASON_DAYS - 1;
    const ripeAt = (STAGES - 1) / STAGES;
    let ripening = 0;
    for (const bed of state.beds) {
      if (bed.crop === null || bed.wilted) continue;
      const crop = CROP_BY_ID[bed.crop];
      const rate = crop.season === season.id ? 1.5 : 0.5;
      const remaining = ripeAt - bed.progress;
      const daysToRipe = remaining <= 0 ? 0 : Math.ceil(remaining / (rate / crop.days));
      if (state.day + daysToRipe > seasonEndDay) continue;
      if (season.goalCoins > 0) ripening += state.market[crop.id] ?? crop.price;
      else if (season.goalPumpkins > 0) { if (crop.id === 'pumpkin') ripening += 1; }
      else ripening += 1;
    }
    if (season.goalCoins > 0) {
      const projected = state.seasonEarned + ripening;
      return { daysLeft, pace: projected / SEASON_DAYS, projected, unit: 'coins', target: season.goalCoins };
    }
    if (season.goalPumpkins > 0) {
      const projected = state.seasonPumpkins + ripening;
      return { daysLeft, pace: projected / SEASON_DAYS, projected, unit: 'pumpkins', target: season.goalPumpkins };
    }
    const projected = state.seasonHarvest + ripening;
    return { daysLeft, pace: projected / SEASON_DAYS, projected, unit: 'crops', target: season.goalCrops };
  }

  function endDay() {
    if (state.over) return 0;
    let events = EVENT_DAY;
    const season = seasonOf(state.day);
    const drain = season.drain;
    state.earnedToday = 0;
    for (const bed of state.beds) {
      if (bed.crop === null) continue;
      const crop = CROP_BY_ID[bed.crop];
      bed.water = Math.max(0, bed.water - drain);
      bed.soil = Math.max(0, bed.soil - SOIL_DRAIN);
      if (bed.wilted) continue;
      if (bed.water < WATER_NEED) {
        bed.dryDays += 1;
        if (bed.dryDays >= DRY_DAYS_TO_WILT) {
          bed.wilted = true;
          const why = `WILTED — ${crop.name}: water ${bed.water}% < ${WATER_NEED}% for ${bed.dryDays} days. FIX: water daily, buy the COPPER CAN.`;
          state.wiltLog.push(why);
          say(why);
          events |= EVENT_WILT;
        }
        continue;
      }
      bed.dryDays = 0;
      if (bed.soil < SOIL_NEED) continue;
      const rate = crop.season === season.id ? 1.5 : 0.5;
      bed.progress = Math.min(1, bed.progress + rate / crop.days);
      bed.stage = Math.min(STAGES - 1, Math.floor(bed.progress * STAGES));
    }
    events |= checkFeats();
    const seasonEnds = state.day % SEASON_DAYS === 0;
    // The goal belongs to the season that is ending — grade it before the day moves on.
    const closingGoal = seasonEnds ? seasonGoal() : null;
    state.day += 1;
    state.dayTime = 0;
    if (seasonEnds) {
      const grade = gradeFor(closingGoal.ratio);
      state.seasonGrades.push({ season: season.name, grade, harvest: state.seasonHarvest, earned: state.seasonEarned });
      state.seasonReport = { season: season.name, title: season.title, grade, goal: season.goal, harvest: state.seasonHarvest, earned: state.seasonEarned };
      state.seasonHarvest = 0;
      state.seasonEarned = 0;
      state.seasonPumpkins = 0;
      say(`${season.name} done — grade ${grade}. ${state.day <= TOTAL_DAYS ? `${seasonOf(state.day).title} begins.` : 'The harvest moon rises.'}`);
      events |= EVENT_SEASON;
    }
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      const points = state.seasonGrades.map((g) => GRADE_POINTS[g.grade] ?? 1);
      const mean = points.length > 0 ? points.reduce((a, b) => a + b, 0) / points.length : 1;
      state.finalGrade = mean >= 4.5 ? 'S+' : mean >= 3.5 ? 'S' : mean >= 2.5 ? 'A' : mean >= 1.5 ? 'B' : 'C';
      events |= EVENT_OVER;
      return events;
    }
    rollMarket();
    return events;
  }

  /** One fixed step of the day clock. Returns the event flags of what happened. */
  function tick(dt) {
    if (state.over) return 0;
    state.dayTime += dt;
    if (state.dayTime >= DAY_SECONDS) return endDay();
    return 0;
  }

  reset();
  return {
    state, reset, tick, endDay, useTool, plantBed, waterBed, harvestBed,
    moveSelection, cycleSeed, buySeed, buyCan, buyCompost, seasonGoal, projection,
  };
}
