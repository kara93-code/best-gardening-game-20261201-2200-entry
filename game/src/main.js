// Boot and the one loop: input is read every frame, the garden advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play,
// paused, season report and harvest-moon (game over).
//
// ?seed=N fixes the market and the garden. ?shot=spring|summer|autumn|harvest
// (with &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, DAY_SECONDS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGarden, EVENT_FEAT, EVENT_OVER, EVENT_SEASON, EVENT_WILT } from './garden.js';
import {
  ACTION_BUY_CAN, ACTION_BUY_COMPOST, ACTION_BUY_SEED, ACTION_CONFIRM, ACTION_END_DAY,
  ACTION_PAUSE, ACTION_SEED_NEXT, ACTION_SEED_PREV, ACTION_TOOL_1,
  ACTION_TOOL_2, ACTION_TOOL_3, ACTION_USE, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SEASON,
  SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** How fast the selection repeats while a steering key is held, in seconds. */
const STEER_REPEAT = 0.16;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best harvest then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, garden);
  let painted = 0;
  function paint() {
    renderer.draw(garden.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let steerTimer = 0;
  let lastSteer = { x: 0, y: 0 };

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    garden.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant, water, harvest. N ends the day.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (garden.state.harvestedTotal > best) {
      best = garden.state.harvestedTotal;
      saveBest(best);
    }
    announce(`Harvest Moon. Final grade ${garden.state.finalGrade}. ${garden.state.harvestedTotal} crops harvested.`);
  }

  function handleEvents(events) {
    if (events & EVENT_WILT) audio.wilt();
    if (events & EVENT_FEAT) audio.harvest();
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_SEASON) {
      screen = SCREEN_SEASON;
      audio.day();
      announce(`${garden.state.seasonReport.season} done, grade ${garden.state.seasonReport.grade}.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_TOOL_1) garden.state.tool = 'trowel';
    if (actions & ACTION_TOOL_2) garden.state.tool = 'can';
    if (actions & ACTION_TOOL_3) garden.state.tool = 'basket';
    if (actions & ACTION_SEED_NEXT) garden.cycleSeed(1);
    if (actions & ACTION_SEED_PREV) garden.cycleSeed(-1);
    if (actions & ACTION_BUY_CAN) garden.buyCan(garden.state.canLevel + 1);
    if (actions & ACTION_BUY_COMPOST) garden.buyCompost();
    if (actions & ACTION_BUY_SEED) garden.buySeed(garden.state.selectedCrop);
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (screen === SCREEN_SEASON) {
      if (actions & ACTION_CONFIRM) {
        garden.state.seasonReport = null;
        screen = SCREEN_PLAY;
      }
      return;
    }
    if (actions & ACTION_PAUSE) {
      screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_END_DAY) {
      handleEvents(garden.endDay());
      return;
    }
    if (actions & ACTION_USE) {
      const events = garden.useTool();
      if (garden.state.tool === 'can') audio.water();
      else if (garden.state.tool === 'basket') audio.harvest();
      else audio.plant();
      handleEvents(events);
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (click === null || screen !== SCREEN_PLAY) return;
    const point = renderer.toField(click.x, click.y);
    const bed = renderer.bedAt(point.x, point.y);
    if (bed < 0) return;
    const events = garden.useTool(bed);
    if (garden.state.tool === 'can') audio.water();
    else if (garden.state.tool === 'basket') audio.harvest();
    else audio.plant();
    handleEvents(events);
  }

  function handleSteer(dt) {
    const steer = input.steer();
    if (steer.x === 0 && steer.y === 0) {
      steerTimer = 0;
      lastSteer = { x: 0, y: 0 };
      return;
    }
    steerTimer -= dt;
    if (steerTimer <= 0 && (steer.x !== lastSteer.x || steer.y !== lastSteer.y)) {
      garden.moveSelection(steer.x, steer.y);
      steerTimer = STEER_REPEAT;
      lastSteer = steer;
    }
  }

  function step(dt) {
    handleEvents(garden.tick(dt));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    if (screen === SCREEN_PLAY) {
      handleSteer(accumulator);
      while (accumulator >= STEP) {
        step(STEP);
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY) {
          accumulator = 0;
          break;
        }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(garden.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting a day end unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Morrow’s Terrace. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// The day clock: one garden day is DAY_SECONDS of play. (Kept as a named export
// for the headless tests, which drive the garden without a browser.)
export { DAY_SECONDS };
