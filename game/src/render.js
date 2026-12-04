// Drawing only: the world's state and the current screen in, pixels out.
// The renderer is given a 2D context and paints in the fixed 1280x800 logical
// area; whoever owns the canvas (the browser boot, or the headless screenshot
// maker) sets the transform first. Nothing here touches the DOM, the window
// or any canvas API beyond plain 2D calls, so the same code renders in a
// browser and under @napi-rs/canvas.
import { ANVIL_TILE, FIELD, FONT, PASS_BUTTON, PALETTE, SPARKS, TILES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TILE_ROW_WIDTH = TILES.size * 5 + TILES.gap * 4;
const TILE_ROW_X = (FIELD.width - TILE_ROW_WIDTH) / 2;
const ANVIL_X = (FIELD.width - ANVIL_TILE.size) / 2;

/** The tile index (0-4) at logical point (x, y), or -1 when it is on no tile. */
export function tileIndexAt(x, y) {
  if (y < TILES.top || y > TILES.top + TILES.size) return -1;
  const rel = x - TILE_ROW_X;
  if (rel < 0 || rel > TILE_ROW_WIDTH) return -1;
  const index = Math.floor(rel / (TILES.size + TILES.gap));
  return rel - index * (TILES.size + TILES.gap) <= TILES.size ? index : -1;
}

/** True when logical point (x, y) is on the reroll button. */
export function passButtonAt(x, y) {
  return x >= PASS_BUTTON.x && x <= PASS_BUTTON.x + PASS_BUTTON.width
    && y >= PASS_BUTTON.y && y <= PASS_BUTTON.y + PASS_BUTTON.height;
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function createRenderer(ctx) {
  const fonts = new Map();
  function setFont(size, weight) {
    const key = `${weight} ${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`);
    ctx.font = fonts.get(key);
  }

  function text(value, x, y, size, color, align, weight = '') {
    setFont(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }

  /** Fixed ember specks in the charcoal, the same in every frame and render. */
  function drawEmbers() {
    for (let index = 0; index < 42; index += 1) {
      const x = (index * 197 + 60) % FIELD.width;
      const y = (index * 131 + 40) % FIELD.height;
      ctx.globalAlpha = 0.12 + (index % 4) * 0.05;
      ctx.fillStyle = PALETTE.ember;
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + (index % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSpark(cx, cy, size, lit) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + size * 0.62, cy);
    ctx.lineTo(cx, cy + size);
    ctx.lineTo(cx - size * 0.62, cy);
    ctx.closePath();
    if (lit) {
      ctx.fillStyle = PALETTE.ember;
      ctx.fill();
    } else {
      ctx.strokeStyle = PALETTE.emberDim;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  function drawHeader(state) {
    ctx.textBaseline = 'alphabetic';
    text(`SCORE ${state.score}`, 48, 64, 34, PALETTE.text, 'left', 'bold');
    text(`CHAIN ${state.chain.length}`, FIELD.width / 2, 64, 34, PALETTE.text, 'center', 'bold');
    text('SPARKS', 1046, 64, 26, PALETTE.muted, 'right');
    for (let index = 0; index < SPARKS; index += 1) {
      drawSpark(1086 + index * 52, 52, 17, index < state.sparks);
    }
  }

  function drawTiles(state) {
    ctx.textBaseline = 'middle';
    for (let index = 0; index < state.word.length; index += 1) {
      const x = TILE_ROW_X + index * (TILES.size + TILES.gap);
      roundedRect(ctx, x, TILES.top, TILES.size, TILES.size, 14);
      ctx.fillStyle = PALETTE.tile;
      ctx.fill();
      ctx.strokeStyle = PALETTE.tileEdge;
      ctx.lineWidth = 3;
      ctx.stroke();
      text(state.word[index].toUpperCase(), x + TILES.size / 2, TILES.top + TILES.size / 2 + 4, 68, PALETTE.tileText, 'center', 'bold');
      text(String(index + 1), x + TILES.size / 2, TILES.top - 18, 22, PALETTE.muted, 'center');
    }
  }

  function drawAnvil(state) {
    ctx.textBaseline = 'alphabetic';
    text('ON THE ANVIL', FIELD.width / 2, ANVIL_TILE.top - 18, 26, PALETTE.muted, 'center');
    roundedRect(ctx, ANVIL_X, ANVIL_TILE.top, ANVIL_TILE.size, ANVIL_TILE.size, 14);
    ctx.fillStyle = PALETTE.anvil;
    ctx.fill();
    ctx.strokeStyle = PALETTE.anvilEdge;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    text(state.anvil.toUpperCase(), FIELD.width / 2, ANVIL_TILE.top + ANVIL_TILE.size / 2 + 4, 58, PALETTE.anvilText, 'center', 'bold');
    ctx.textBaseline = 'alphabetic';
    text('Click a tile — or press 1 to 5 — to swap this letter in', FIELD.width / 2, ANVIL_TILE.top + ANVIL_TILE.size + 44, 24, PALETTE.muted, 'center');
  }

  function drawBanner(state) {
    const fills = { good: PALETTE.bannerGood, bad: PALETTE.bannerBad, info: PALETTE.bannerInfo };
    roundedRect(ctx, 40, 606, FIELD.width - 80, 58, 10);
    ctx.fillStyle = fills[state.banner.kind] ?? PALETTE.bannerInfo;
    ctx.fill();
    ctx.textBaseline = 'middle';
    text(state.banner.text, FIELD.width / 2, 606 + 31, 25, PALETTE.text, 'center');
    ctx.textBaseline = 'alphabetic';
  }

  function drawTrail(state) {
    const shown = state.chain.slice(-6);
    const label = state.chain.length > shown.length ? 'CHAIN … ' : 'CHAIN ';
    const trail = shown.map((word) => word.toUpperCase()).join(' → ');
    text(label + trail, 48, 716, 24, PALETTE.muted, 'left');
    text('Rare letters pay bonus points: K V +3 · J Q X Z +5', 48, 752, 22, PALETTE.muted, 'left');
  }

  function drawPassButton(state) {
    roundedRect(ctx, PASS_BUTTON.x, PASS_BUTTON.y, PASS_BUTTON.width, PASS_BUTTON.height, 12);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    text('REROLL', PASS_BUTTON.x + PASS_BUTTON.width / 2, PASS_BUTTON.y + 32, 30, PALETTE.text, 'center', 'bold');
    text(state.rerolls > 0 ? `${state.rerolls} left · key P` : 'none left', PASS_BUTTON.x + PASS_BUTTON.width / 2, PASS_BUTTON.y + 62, 22, PALETTE.muted, 'center');
    ctx.textBaseline = 'alphabetic';
  }

  function drawPlay(state) {
    drawHeader(state);
    drawTiles(state);
    drawAnvil(state);
    drawBanner(state);
    drawTrail(state);
    drawPassButton(state);
  }

  function drawTitle() {
    ctx.textBaseline = 'alphabetic';
    text('SWAPSMITH', FIELD.width / 2, 196, 96, PALETTE.ember, 'center', 'bold');
    text('the one-letter forge', FIELD.width / 2, 248, 32, PALETTE.muted, 'center');

    const rules = [
      'A letter lands on the anvil. Swap it into any tile of your word.',
      'Forge a real word to grow your chain and score.',
      'Miss and a spark dies. Three sparks, two rerolls — spend them well.',
    ];
    for (let index = 0; index < rules.length; index += 1) {
      text(rules[index], FIELD.width / 2, 330 + index * 46, 28, PALETTE.text, 'center');
    }

    roundedRect(ctx, 190, 486, FIELD.width - 380, 76, 12);
    ctx.fillStyle = PALETTE.bannerGood;
    ctx.fill();
    ctx.textBaseline = 'middle';
    text('EVERY ANVIL LETTER FITS — a swap that works always exists.', FIELD.width / 2, 525, 28, PALETTE.text, 'center', 'bold');
    ctx.textBaseline = 'alphabetic';

    text('Click a tile or press 1–5 to swap · P rerolls the anvil letter', FIELD.width / 2, 622, 26, PALETTE.muted, 'center');
    text('Click or press Enter to start', FIELD.width / 2, 692, 32, PALETTE.ember, 'center', 'bold');
  }

  function drawOver(state, best) {
    ctx.globalAlpha = 0.3;
    drawPlay(state);
    ctx.globalAlpha = 1;

    const panel = { x: 190, y: 124, width: FIELD.width - 380, height: 520 };
    roundedRect(ctx, panel.x, panel.y, panel.width, panel.height, 18);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textBaseline = 'alphabetic';
    const heading = state.completed ? 'THE CHAIN IS COMPLETE' : 'THE FORGE GOES COLD';
    text(heading, FIELD.width / 2, panel.y + 92, 56, PALETTE.ember, 'center', 'bold');
    text(`Final score ${state.score}`, FIELD.width / 2, panel.y + 162, 44, PALETTE.text, 'center', 'bold');
    text(`A chain of ${state.chain.length} word${state.chain.length === 1 ? '' : 's'} · Best ${best}`, FIELD.width / 2, panel.y + 214, 28, PALETTE.muted, 'center');

    // The whole chain, four words to a line; a very long chain is cut with a
    // count of what is left, so it never spills off the panel.
    const perLine = 4;
    const lines = [];
    for (let start = 0; start < state.chain.length; start += perLine) {
      const line = state.chain.slice(start, start + perLine).map((word) => word.toUpperCase()).join(' → ');
      lines.push(start + perLine < state.chain.length ? `${line} →` : line);
    }
    if (lines.length > 5) {
      const shown = 4 * 5;
      lines.length = 5;
      lines[4] = `… and ${state.chain.length - shown} more words`;
    }
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, panel.y + 282 + index * 42, 27, PALETTE.text, 'center');
    }

    text('Press R or click to play again', FIELD.width / 2, panel.y + panel.height - 44, 30, PALETTE.ember, 'center', 'bold');
  }

  /** Paint one frame of the named screen over a fresh charcoal field. */
  function draw(state, screen, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawEmbers();
    if (screen === SCREEN_TITLE) drawTitle();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else drawPlay(state);
  }

  return { draw };
}
