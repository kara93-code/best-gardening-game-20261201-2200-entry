// Drawing only: the garden's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. The beds are the hero — big, centre-left, each one
// showing its crop at its true stage, its water and soil as numbers, and a wilt
// exactly when the rules say it wilted. The right panel is the season calendar,
// the goal, the market and the feats; the bottom bar is seeds, tools and the
// harvest. No emoji: every icon is a drawn shape.
import { BEDS, CANS, COMPOST_COST, CROPS, CROP_BY_ID, DAY_SECONDS, FIELD, FONT, PALETTE, SEASON_DAYS, SEASONS, STAGES, TOTAL_DAYS } from './config.js';
import { seasonOf } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SEASON = 'season';
export const SCREEN_OVER = 'over';

const BED = { x: 36, y: 84, w: 196, h: 140, gapX: 12, gapY: 12 };
const PANEL = { x: 880, y: 84, w: 364, h: 464 };
const BOTTOM = { x: 36, y: 560, w: 1208, h: 140 };

function bedRect(index) {
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  return {
    x: BED.x + col * (BED.w + BED.gapX),
    y: BED.y + row * (BED.h + BED.gapY),
    w: BED.w,
    h: BED.h,
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function leaf(x, y, size, color, angle) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  /** One crop at one growth stage, drawn at (cx, cy) — the soil line — at scale s. */
  function drawCrop(crop, stage, cx, cy, s) {
    const leafColor = crop.leaf;
    const fruitColor = crop.fruit;
    if (stage === 0) {
      leaf(cx - 6 * s, cy, 12 * s, leafColor, -0.5);
      leaf(cx + 6 * s, cy, 12 * s, leafColor, 0.5);
      return;
    }
    if (stage === 1) {
      leaf(cx - 10 * s, cy, 16 * s, leafColor, -0.7);
      leaf(cx + 10 * s, cy, 16 * s, leafColor, 0.7);
      leaf(cx, cy - 4 * s, 16 * s, leafColor, 0);
      return;
    }
    if (stage === 2) {
      leaf(cx - 14 * s, cy, 20 * s, leafColor, -0.8);
      leaf(cx + 14 * s, cy, 20 * s, leafColor, 0.8);
      leaf(cx, cy - 8 * s, 22 * s, leafColor, 0);
      leaf(cx - 5 * s, cy - 12 * s, 14 * s, leafColor, -0.3);
      leaf(cx + 5 * s, cy - 12 * s, 14 * s, leafColor, 0.3);
      context.fillStyle = fruitColor;
      context.beginPath();
      context.arc(cx, cy - 16 * s, 4 * s, 0, Math.PI * 2);
      context.fill();
      return;
    }
    const bush = () => {
      leaf(cx - 16 * s, cy, 22 * s, leafColor, -0.9);
      leaf(cx + 16 * s, cy, 22 * s, leafColor, 0.9);
      leaf(cx - 8 * s, cy - 10 * s, 22 * s, leafColor, -0.4);
      leaf(cx + 8 * s, cy - 10 * s, 22 * s, leafColor, 0.4);
      leaf(cx, cy - 16 * s, 22 * s, leafColor, 0);
    };
    if (crop.shape === 'root') {
      bush();
      context.fillStyle = fruitColor;
      context.beginPath();
      if (crop.id === 'carrot') {
        context.moveTo(cx - 9 * s, cy - 6 * s);
        context.lineTo(cx + 9 * s, cy - 6 * s);
        context.lineTo(cx, cy + 16 * s);
      } else {
        context.ellipse(cx, cy + 4 * s, 11 * s, 12 * s, 0, 0, Math.PI * 2);
      }
      context.fill();
      if (stage === 4) {
        context.fillStyle = '#ffffff';
        context.beginPath();
        context.arc(cx - 4 * s, cy + 2 * s, 2 * s, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    if (crop.shape === 'ball') {
      context.fillStyle = fruitColor;
      context.beginPath();
      context.ellipse(cx, cy - 10 * s, 20 * s, 16 * s, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = leafColor;
      context.lineWidth = 2 * s;
      context.beginPath();
      context.ellipse(cx, cy - 10 * s, 13 * s, 10 * s, 0, 0, Math.PI * 2);
      context.stroke();
      leaf(cx - 18 * s, cy - 18 * s, 14 * s, leafColor, -0.6);
      leaf(cx + 18 * s, cy - 18 * s, 14 * s, leafColor, 0.6);
      return;
    }
    if (crop.shape === 'vine') {
      context.strokeStyle = leafColor;
      context.lineWidth = 3 * s;
      context.beginPath();
      context.moveTo(cx, cy + 2 * s);
      context.quadraticCurveTo(cx - 10 * s, cy - 18 * s, cx + 4 * s, cy - 34 * s);
      context.stroke();
      leaf(cx - 8 * s, cy - 12 * s, 14 * s, leafColor, -0.7);
      leaf(cx + 8 * s, cy - 22 * s, 14 * s, leafColor, 0.7);
      context.fillStyle = fruitColor;
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.ellipse(cx - 8 * s + i * 8 * s, cy - 8 * s - i * 6 * s, 4 * s, 8 * s, 0.3, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    if (crop.shape === 'stalk') {
      context.strokeStyle = leafColor;
      context.lineWidth = 4 * s;
      context.beginPath();
      context.moveTo(cx, cy + 2 * s);
      context.lineTo(cx, cy - 40 * s);
      context.stroke();
      leaf(cx - 12 * s, cy - 16 * s, 20 * s, leafColor, -0.9);
      leaf(cx + 12 * s, cy - 24 * s, 20 * s, leafColor, 0.9);
      context.fillStyle = fruitColor;
      context.beginPath();
      context.ellipse(cx + 8 * s, cy - 20 * s, 7 * s, 13 * s, 0.3, 0, Math.PI * 2);
      context.fill();
      if (stage === 4) {
        context.fillStyle = '#fff3b0';
        context.beginPath();
        context.ellipse(cx + 8 * s, cy - 20 * s, 4 * s, 9 * s, 0.3, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    if (crop.shape === 'pumpkin') {
      bush();
      context.fillStyle = fruitColor;
      context.beginPath();
      context.ellipse(cx, cy - 4 * s, 22 * s, 17 * s, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = 'rgba(120, 50, 0, 0.45)';
      context.lineWidth = 2 * s;
      for (const dx of [-11, 0, 11]) {
        context.beginPath();
        context.ellipse(cx + dx * s, cy - 4 * s, 6 * s, 16 * s, 0, 0, Math.PI * 2);
        context.stroke();
      }
      context.strokeStyle = '#4a7d33';
      context.lineWidth = 3 * s;
      context.beginPath();
      context.moveTo(cx, cy - 20 * s);
      context.lineTo(cx + 3 * s, cy - 28 * s);
      context.stroke();
      return;
    }
    // cluster: tomato, berry, strawberry
    bush();
    context.fillStyle = fruitColor;
    const spots = [[-12, -8], [10, -14], [0, -4], [-4, -18], [14, -2]];
    const count = stage === 3 ? 3 : 5;
    for (let i = 0; i < count; i += 1) {
      context.beginPath();
      context.arc(cx + spots[i][0] * s, cy + spots[i][1] * s, (crop.id === 'strawberry' ? 5 : 6) * s, 0, Math.PI * 2);
      context.fill();
    }
    if (crop.id === 'strawberry') {
      context.fillStyle = '#fff8ec';
      for (let i = 0; i < count; i += 1) {
        context.beginPath();
        context.arc(cx + spots[i][0] * s, cy + (spots[i][1] - 12) * s, 3 * s, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  /** Wren the gardener, standing at the selected bed, can in hand. */
  function drawGardener(x, y, tool, canLevel) {
    const s = 1;
    // shadow
    context.fillStyle = 'rgba(46, 33, 24, 0.25)';
    context.beginPath();
    context.ellipse(x, y + 2, 26, 6, 0, 0, Math.PI * 2);
    context.fill();
    // body: dawn apron
    context.fillStyle = '#c96f3b';
    roundRect(x - 13, y - 34, 26, 32, 8);
    context.fill();
    // head + straw hat
    context.fillStyle = '#e8b98a';
    context.beginPath();
    context.arc(x, y - 42, 11, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d9a441';
    context.beginPath();
    context.ellipse(x, y - 50, 20, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(x - 9, y - 58, 18, 9);
    // the tool in hand
    if (tool === 'can') {
      const can = CANS[canLevel];
      context.fillStyle = canLevel === 0 ? '#b08d3e' : canLevel === 1 ? '#b87333' : '#c0c0c0';
      roundRect(x + 12, y - 30, 18, 14, 4);
      context.fill();
      context.strokeStyle = '#8a6d2f';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x + 28, y - 26);
      context.lineTo(x + 40, y - 34);
      context.stroke();
      // water drops falling on the bed
      context.fillStyle = '#3a7bd5';
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.arc(x + 36 + i * 5, y - 18 + i * 8, 2.5, 0, Math.PI * 2);
        context.fill();
      }
    } else if (tool === 'trowel') {
      context.fillStyle = '#8a8f98';
      context.beginPath();
      context.moveTo(x + 14, y - 28);
      context.lineTo(x + 26, y - 16);
      context.lineTo(x + 20, y - 12);
      context.lineTo(x + 10, y - 22);
      context.closePath();
      context.fill();
    } else {
      context.strokeStyle = '#8a6d3f';
      context.lineWidth = 3;
      context.beginPath();
      context.ellipse(x + 22, y - 20, 12, 8, 0, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawBed(state, index) {
    const bed = state.beds[index];
    const r = bedRect(index);
    const selected = index === state.bedIndex;
    // wooden frame
    context.fillStyle = selected ? '#a8763e' : PALETTE.bedWood;
    roundRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8);
    context.fill();
    // soil with speckles (seeded by bed index so it never shimmers)
    context.fillStyle = bed.wilted ? '#7d7468' : PALETTE.soil;
    context.fillRect(r.x, r.y, r.w, r.h);
    context.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let i = 0; i < 14; i += 1) {
      const px = r.x + ((index * 37 + i * 53) % (r.w - 10)) + 5;
      const py = r.y + ((index * 29 + i * 41) % (r.h - 10)) + 5;
      context.fillRect(px, py, 3, 2);
    }
    if (bed.crop !== null) {
      const crop = CROP_BY_ID[bed.crop];
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h - 34;
      drawCrop(crop, bed.stage, cx, cy, bed.stage === 4 ? 1.05 : 0.95);
      if (bed.stage === STAGES - 1) {
        context.fillStyle = '#fff3b0';
        text('RIPE', r.x + r.w - 8, r.y + 18, 13, '#fff3b0', 'right', true);
      }
      text(crop.short, r.x + 8, r.y + 18, 12, '#fff8ec', 'left', true);
    } else {
      text('EMPTY', r.x + r.w / 2, r.y + r.h / 2 - 6, 14, 'rgba(255,248,236,0.55)', 'center', true);
      text('plant a seed', r.x + r.w / 2, r.y + r.h / 2 + 12, 11, 'rgba(255,248,236,0.45)', 'center');
    }
    if (bed.wilted) {
      context.fillStyle = 'rgba(60, 50, 40, 0.45)';
      context.fillRect(r.x, r.y, r.w, r.h);
      text('WILTED', r.x + r.w / 2, r.y + 30, 16, '#ffd9a0', 'center', true);
      text('water me', r.x + r.w / 2, r.y + 48, 11, '#ffd9a0', 'center');
    }
    // water + soil bars with numbers — every bed is a system, not decoration
    const barY = r.y + r.h - 22;
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.fillRect(r.x + 8, barY, 82, 12);
    context.fillStyle = PALETTE.water;
    context.fillRect(r.x + 8, barY, Math.round(82 * bed.water / 100), 12);
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.fillRect(r.x + 106, barY, 82, 12);
    context.fillStyle = '#a8763e';
    context.fillRect(r.x + 106, barY, Math.round(82 * bed.soil / 100), 12);
    text(`W ${Math.round(bed.water)}`, r.x + 10, barY + 10, 10, '#ffffff', 'left', true);
    text(`S ${Math.round(bed.soil)}`, r.x + 108, barY + 10, 10, '#ffffff', 'left', true);
    if (selected) {
      context.strokeStyle = '#ffd94d';
      context.lineWidth = 3;
      roundRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8);
      context.stroke();
    }
  }

  function drawHud(state, goal) {
    const season = seasonOf(state.day);
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, 0, FIELD.width, 64);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, 64, FIELD.width, 3);
    text('MORROW’S TERRACE', 24, 30, 26, PALETTE.text, 'left', true);
    text('4 seasons · 12 crops · 3 cans · 1 harvest moon', 24, 52, 13, PALETTE.muted, 'left');
    const shownDay = Math.min(state.day, TOTAL_DAYS);
    text(`DAY ${shownDay} / 28`, 560, 30, 22, PALETTE.text, 'center', true);
    text(`${season.name} — ${season.title}`, 560, 52, 13, PALETTE.muted, 'center');
    // day progress bar
    context.fillStyle = 'rgba(0,0,0,0.15)';
    context.fillRect(460, 58, 200, 4);
    context.fillStyle = PALETTE.gold;
    context.fillRect(460, 58, Math.round(200 * state.dayTime / DAY_SECONDS), 4);
    text(`${state.coins} coins`, 1060, 30, 22, PALETTE.gold, 'right', true);
    text(`Goal: ${goal.text}`, 1060, 52, 13, goal.done ? PALETTE.green : PALETTE.muted, 'right');
    text(`GRADE ${state.finalGrade ?? '—'}`, 1244, 30, 22, PALETTE.text, 'right', true);
    const feats = Object.keys(state.feats).length;
    text(`Feats ${feats}/8`, 1244, 52, 13, PALETTE.muted, 'right');
  }

  function drawRightPanel(state, goal) {
    const season = seasonOf(state.day);
    context.fillStyle = PALETTE.panel;
    roundRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 10);
    context.stroke();
    let y = PANEL.y + 26;
    text('SEASON CALENDAR', PANEL.x + 16, y, 14, PALETTE.text, 'left', true);
    y += 30;
    for (let i = 0; i < SEASONS.length; i += 1) {
      const s = SEASONS[i];
      const active = i === Math.floor((state.day - 1) / 7);
      const chipX = PANEL.x + 16 + i * 86;
      context.fillStyle = active ? s.sky[0] : '#efe6d2';
      roundRect(chipX, y, 78, 30, 6);
      context.fill();
      text(s.name, chipX + 39, y + 20, 12, active ? PALETTE.text : PALETTE.muted, 'center', true);
    }
    y += 46;
    // the seven days of this season, today ringed
    const dayInSeason = ((Math.min(state.day, TOTAL_DAYS) - 1) % 7) + 1;
    for (let d = 1; d <= 7; d += 1) {
      const dotX = PANEL.x + 30 + (d - 1) * 48;
      context.fillStyle = d < dayInSeason ? PALETTE.green : d === dayInSeason ? PALETTE.gold : '#d8c9a8';
      context.beginPath();
      context.arc(dotX, y + 8, d === dayInSeason ? 11 : 8, 0, Math.PI * 2);
      context.fill();
      text(`D${d}`, dotX, y + 30, 10, PALETTE.muted, 'center');
    }
    y += 52;
    text(`${season.title} goal`, PANEL.x + 16, y, 13, PALETTE.muted, 'left', true);
    y += 20;
    text(goal.text, PANEL.x + 16, y, 15, PALETTE.text, 'left', true);
    y += 26;
    context.fillStyle = 'rgba(0,0,0,0.15)';
    context.fillRect(PANEL.x + 16, y, PANEL.w - 32, 10);
    context.fillStyle = goal.done ? PALETTE.green : PALETTE.gold;
    context.fillRect(PANEL.x + 16, y, Math.round((PANEL.w - 32) * Math.min(1, goal.ratio)), 10);
    text(goal.done ? 'GOAL DONE' : `${Math.round(goal.ratio * 100)}%`, PANEL.x + PANEL.w - 16, y - 6, 12, goal.done ? PALETTE.green : PALETTE.text, 'right', true);
    y += 34;
    const proj = projectionOf(state);
    const paceText = proj.pace % 1 === 0 ? String(proj.pace) : proj.pace.toFixed(1);
    text(`${proj.daysLeft} DAYS LEFT · PACE ${paceText}/day · PROJ ~${proj.projected}/${proj.target} ${proj.unit}`, PANEL.x + 16, y, 12, PALETTE.muted, 'left');
    y += 20;
    text('BRAM’S MARKET — G buys seed', PANEL.x + 16, y, 13, PALETTE.text, 'left', true);
    y += 22;
    const marketCrops = CROPS.filter((c) => c.season === season.id).concat(CROPS.filter((c) => c.season !== season.id).slice(0, 3));
    for (const crop of marketCrops) {
      const inSeason = crop.season === season.id;
      const stock = state.stock?.[crop.id] ?? 0;
      text(crop.name, PANEL.x + 16, y, 13, PALETTE.text, 'left');
      const stockText = stock > 0 ? `${stock} left` : 'SOLD OUT';
      text(`${state.market[crop.id] ?? crop.price}c ${inSeason ? '×1' : '×1.5'} · ${stockText}`, PANEL.x + PANEL.w - 16, y, 13, stock > 0 ? (inSeason ? PALETTE.gold : PALETTE.muted) : PALETTE.red, 'right', true);
      y += 20;
    }
    y += 8;
    text(`FEATS ${Object.keys(state.feats).length}/8 — ${state.featLog.slice(-2).join(' · ') || 'none yet'}`, PANEL.x + 16, y, 12, PALETTE.muted, 'left');
    y += 20;
    text('SOL the scarecrow keeps watch over the terrace.', PANEL.x + 16, y, 12, PALETTE.muted, 'left');
  }

  function drawBottomBar(state) {
    context.fillStyle = PALETTE.panel;
    roundRect(BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h, 10);
    context.stroke();
    let y = BOTTOM.y + 24;
    text('SEED INVENTORY — Q/E cycle, G buy seed at Bram’s stall', BOTTOM.x + 16, y, 13, PALETTE.text, 'left', true);
    const harvestNames = Object.entries(state.harvest).map(([id, n]) => `${CROP_BY_ID[id].short} ${n}`).join(' · ');
    const harvestText = harvestNames.length > 60
      ? `HARVEST: ${state.harvestedTotal} crops · ${Object.keys(state.harvest).length} kinds`
      : `HARVEST: ${harvestNames || 'nothing yet'}`;
    text(harvestText, BOTTOM.x + BOTTOM.w - 16, y, 13, PALETTE.text, 'right');
    y += 30;
    let x = BOTTOM.x + 16;
    for (const crop of CROPS) {
      const count = state.seeds[crop.id] ?? 0;
      const selected = state.selectedCrop === crop.id;
      const inSeason = crop.season === seasonOf(state.day).id;
      context.fillStyle = selected ? '#ffe9a8' : count > 0 ? '#efe6d2' : '#e2d9c4';
      roundRect(x, y, 82, 30, 6);
      context.fill();
      if (selected) {
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 2;
        roundRect(x, y, 82, 30, 6);
        context.stroke();
      }
      text(`${crop.short} ${count}`, x + 41, y + 20, 11, count > 0 ? PALETTE.text : PALETTE.muted, 'center', true);
      if (inSeason) text('×1.5', x + 74, y + 11, 9, PALETTE.gold, 'right', true);
      x += 90;
    }
    y += 44;
    text(`TOOLS: [1] TROWEL · plant  [2] CAN · water  [3] BASKET · harvest — now: ${state.tool.toUpperCase()}`, BOTTOM.x + 16, y, 13, PALETTE.text, 'left');
    const nextCan = CANS[state.canLevel + 1];
    text(nextCan ? `[B] buy ${nextCan.name} ${nextCan.cost}c` : `${CANS[state.canLevel].name} owned — best can`, BOTTOM.x + 660, y, 13, PALETTE.text, 'left');
    text(`[C] compost ${COMPOST_COST}c (+30 soil)`, BOTTOM.x + 980, y, 13, PALETTE.text, 'left');
    y += 24;
    const latest = state.log[state.log.length - 1] ?? '';
    text(latest, BOTTOM.x + 16, y, 13, PALETTE.muted, 'left');
    text('Arrows move · Space use tool · N end day · P pause', BOTTOM.x + BOTTOM.w - 16, y, 12, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt, accent, panelWidth) {
    const width = panelWidth ?? 640;
    const height = 150 + lines.length * 30;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(46, 33, 24, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 12);
    context.fill();
    context.strokeStyle = accent || PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x, y, width, height, 12);
    context.stroke();
    text(title, FIELD.width / 2, y + 62, 40, PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 108 + i * 30, 17, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 18, PALETTE.gold, 'center', true);
  }

  function drawField(state) {
    const season = seasonOf(state.day);
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, season.sky[0]);
    gradient.addColorStop(1, season.sky[1]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // hills behind the beds
    context.fillStyle = season.hill;
    context.beginPath();
    context.moveTo(0, 560);
    context.quadraticCurveTo(320, 480, 640, 540);
    context.quadraticCurveTo(960, 590, 1280, 520);
    context.lineTo(1280, 720);
    context.lineTo(0, 720);
    context.closePath();
    context.fill();
    // path between the beds
    context.fillStyle = PALETTE.path;
    context.fillRect(0, 548, 872, 12);
    for (let i = 0; i < BEDS.count; i += 1) drawBed(state, i);
    const selected = bedRect(state.bedIndex);
    drawGardener(selected.x + selected.w / 2, selected.y + selected.h + 6, state.tool, state.canLevel);
  }

  /** Paint one frame: the field, the panels, then the screen overlay. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#2e2118';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const goal = { text: '', done: false, ratio: 0 };
    if (state && state.day !== undefined) {
      const g = seasonGoalOf(state);
      goal.text = g.text;
      goal.done = g.done;
      goal.ratio = g.ratio;
    }
    drawField(state);
    drawHud(state, goal);
    drawRightPanel(state, goal);
    drawBottomBar(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('MORROW’S TERRACE', [
        '4 seasons · 12 crops · 3 cans · 1 harvest moon',
        'Plant in season, water daily, sell at Bram’s stall.',
        'G buys the selected seed — Bram’s stock is limited daily.',
        'A dry bed wilts in 2 days — the garden tells you why.',
        best > 0 ? `Best harvest: ${best} crops` : 'Wren’s first spring starts now.',
      ], 'Press Space or click to start', PALETTE.gold);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The beds will wait for you.', 'Water does not drain while paused.'], 'Press P to resume');
      return;
    }
    if (screen === SCREEN_SEASON && state.seasonReport) {
      const report = state.seasonReport;
      drawPanel(`${report.season} — GRADE ${report.grade}`, [
        `${report.title}: ${report.goal}`,
        `Harvested ${report.harvest} crops · earned ${report.earned} coins`,
        `Season grades so far: ${state.seasonGrades.map((g) => `${g.season} ${g.grade}`).join(' · ')}`,
      ], 'Press Space to start the next season', PALETTE.gold);
      return;
    }
    if (screen === SCREEN_OVER) {
      const wilt = state.wiltLog[state.wiltLog.length - 1];
      const lines = [
        `Harvested ${state.harvestedTotal} crops · earned ${state.earnedTotal} coins · feats ${Object.keys(state.feats).length}/8`,
        `Seasons: ${state.seasonGrades.map((g) => `${g.season} ${g.grade}`).join(' · ')}`,
        ...(wilt ? [wilt.split('. FIX:')[0] + '.', 'FIX: water daily — a dry bed wilts in 2 days.'] : ['No crop wilted — every bed stayed watered.']),
      ];
      drawPanel(`HARVEST MOON — GRADE ${state.finalGrade ?? '—'}`, lines, 'Press Space to plant again', PALETTE.gold, 860);
    }
  }

  // The goal needs the garden's counters; reimplemented here so the renderer
  // never mutates state (the garden module owns seasonGoal()).
  function seasonGoalOf(state) {
    const season = seasonOf(state.day);
    if (season.goalCrops > 0 && season.goalPumpkins > 0) {
      return { text: season.goal, done: state.seasonHarvest >= season.goalCrops && state.seasonPumpkins >= season.goalPumpkins, ratio: Math.min(state.seasonHarvest / season.goalCrops, state.seasonPumpkins / season.goalPumpkins) };
    }
    if (season.goalCrops > 0) {
      return { text: season.goal, done: state.seasonHarvest >= season.goalCrops, ratio: state.seasonHarvest / season.goalCrops };
    }
    return { text: season.goal, done: state.seasonEarned >= season.goalCoins, ratio: state.seasonEarned / season.goalCoins };
  }

  // Same mirror as seasonGoalOf: the season projection the HUD shows.
  // It counts what is banked plus every crop now growing that will ripen
  // before the season ends (watered daily), so it reads from day one.
  function projectionOf(state) {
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

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    /** The bed under a point in field coordinates, or -1. */
    bedAt(fx, fy) {
      for (let i = 0; i < BEDS.count; i += 1) {
        const r = bedRect(i);
        if (fx >= r.x && fx < r.x + r.w && fy >= r.y && fy < r.y + r.h) return i;
      }
      return -1;
    },
    /** Client pixels (a mouse click) into field coordinates. */
    toField(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left - view.x) / view.scale,
        y: (clientY - rect.top - view.y) / view.scale,
      };
    },
  };
}
