// Boot and the one loop. SWAPSMITH is turn-based — nothing moves until the
// player acts — so the loop simply drains the input queue, applies each
// action to the world, and repaints. The canvas is fitted to the window with
// the 1280x800 playfield scaled and centred; the renderer only ever sees
// logical coordinates.
//
// ?seed=N fixes the deal. ?shot=title|play|feedback|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { FIELD, PALETTE } from './config.js';
import { createRandom } from './random.js';
import { createDictionary } from './dictionary.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PASS, ACTION_PRESS, ACTION_RESTART, ACTION_TILE, createInput } from './input.js';
import { createRenderer, passButtonAt, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, tileIndexAt } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const view = { scale: 1, x: 0, y: 0 };

function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
  view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  view.x = (canvas.width - FIELD.width * view.scale) / 2;
  view.y = (canvas.height - FIELD.height * view.scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const deviceX = (clientX - rect.left) * (canvas.width / rect.width);
  const deviceY = (clientY - rect.top) * (canvas.height / rect.height);
  return { x: (deviceX - view.x) / view.scale, y: (deviceY - view.y) / view.scale };
}

const world = createWorld(createRandom(seed), createDictionary());
const renderer = createRenderer(ctx);

function paint(state, screen, best) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
  renderer.draw(state, screen, best);
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function frame() {
    paint(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

function runGame() {
  const input = createInput(canvas, toLogical);
  let screen = SCREEN_TITLE;
  let best = 0; // In memory only: the best score of this visit.

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce(world.state.banner.text);
  }

  function applySwap(index) {
    world.trySwap(index);
    announce(world.state.banner.text);
    if (world.state.over) {
      screen = SCREEN_OVER;
      best = Math.max(best, world.state.score);
      announce(`Game over. Score ${world.state.score}. A chain of ${world.state.chain.length} words.`);
    }
  }

  function handle(action) {
    if (screen === SCREEN_TITLE) {
      if (action.type === ACTION_CONFIRM || action.type === ACTION_PRESS) startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (action.type === ACTION_CONFIRM || action.type === ACTION_RESTART || action.type === ACTION_PRESS) startGame();
      return;
    }
    // Playing.
    if (action.type === ACTION_TILE) applySwap(action.index);
    else if (action.type === ACTION_PASS) {
      world.reroll();
      announce(world.state.banner.text);
    } else if (action.type === ACTION_PRESS) {
      const tile = tileIndexAt(action.x, action.y);
      if (tile >= 0) applySwap(tile);
      else if (passButtonAt(action.x, action.y)) {
        world.reroll();
        announce(world.state.banner.text);
      }
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    for (const action of input.takeActions()) handle(action);
    paint(world.state, screen, best);
  }

  announce('Swapsmith. Click or press Enter to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
