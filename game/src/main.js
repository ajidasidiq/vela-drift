// Vela Drift — the game loop: boot, update, and the state machine.
// Title → playing → victory / stranded, with the scanner, the survey,
// refuelling, scooping, collisions and the rescue tug in between.

import { SCOOP, SHIP, STATION, WONDERS_TO_WIN } from './config.js';
import { clamp, distance } from './random.js';
import { bindInput, makeInput } from './input.js';
import { clockLabel, logEntry, makeLog } from './log.js';
import { buildWorld, planetByName, sitesSurveyed, updateWorld, wondersCharted } from './world.js';
import { damageShip, makeShip, updateShip } from './ship.js';
import { canScan, fireScan, makeScanner, nearestSurveyableSite, updateScanner } from './scan.js';
import { drawScene } from './render.js';
import { playClick, playDiscoveryChime, playScanPing, playThud, makeSound, setThrustHum, unlockSound } from './audio.js';
import { stageShot } from './shots.js';

const VIEW_W = 1280;
const VIEW_H = 800;
const SEED = 20261204;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

export function newGame() {
  const world = buildWorld(SEED);
  updateWorld(world, 0);
  const ship = makeShip(world.station.x + 180, world.station.y + 120);
  const game = {
    world,
    ship,
    scanner: makeScanner(),
    log: makeLog(),
    sound: makeSound(),
    elapsed: 0,
    mode: 'title',
    banner: null,
    camera: { x: ship.x, y: ship.y },
    _nearSite: null,
    _scoopLogged: false,
  };
  logEntry(game.log, clockLabel(0), 'Expedition launched from Helios Station.', 'info');
  return game;
}

const game = newGame();
const input = makeInput();
bindInput(input, canvas, () => unlockSound(game.sound));
window.__game = game; // for play-testing from the console

// The shot query (?shot=title|flight|discovery|victory) stages one fixed
// scene of the real game for screenshots. It is the same code path as play.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) stageShot(game, shotName);

let lastTime = performance.now();

function showBanner(game, title, body, seconds = 5) {
  game.banner = { title, body, until: game.elapsed + seconds };
}

function handleClick(game) {
  if (!input.click) return;
  const { x, y } = input.click;
  input.click = null;
  playClick(game.sound);

  if (game.mode === 'title') {
    game.mode = 'playing';
    logEntry(game.log, clockLabel(game.elapsed), 'Skiff away. The Reach is open.', 'info');
    return;
  }
  if (game.mode === 'victory' || game.mode === 'stranded') return;

  // The scan button, top right.
  if (x >= VIEW_W - 178 && x <= VIEW_W - 28 && y >= 20 && y <= 56) {
    tryScan(game);
    return;
  }

  // Otherwise: set an autopilot course to the clicked point in the world.
  const wx = game.camera.x + (x - VIEW_W / 2);
  const wy = game.camera.y + (y - VIEW_H / 2);
  let target = { x: wx, y: wy };
  for (const site of game.world.sites) {
    if (site.revealed && distance(wx, wy, site.x, site.y) < 60) {
      target = { x: site.x, y: site.y };
      break;
    }
  }
  game.ship.autopilot = target;
}

function tryScan(game) {
  if (!canScan(game.scanner, game.elapsed)) return;
  if (fireScan(game.scanner, game.ship, game.elapsed)) {
    playScanPing(game.sound);
    logEntry(game.log, clockLabel(game.elapsed), 'Scan pulse out. Listening for answers…', 'info');
  }
}

function tryRefuel(game) {
  const { ship, world } = game;
  if (distance(ship.x, ship.y, world.station.x, world.station.y) >= STATION.refuelRange) return;
  let bought = 0;
  while (ship.fuel < 100 && ship.credits >= 1) {
    ship.fuel = Math.min(100, ship.fuel + 1);
    ship.credits -= 1;
    bought += 1;
  }
  let repaired = 0;
  while (ship.fuel >= 100 && ship.hull < 100 && ship.credits >= 1) {
    ship.hull = Math.min(100, ship.hull + 1);
    ship.credits -= 1;
    repaired += 1;
  }
  if (bought > 0 || repaired > 0) {
    playClick(game.sound);
    logEntry(game.log, clockLabel(game.elapsed), `Helios Station: +${bought} fuel, +${repaired} hull.`, 'info');
  }
}

function updatePlaying(game, dt) {
  const { world, ship, scanner, log } = game;

  updateWorld(world, dt);
  updateShip(ship, input, dt, game.elapsed);
  setThrustHum(game.sound, ship.thrusting);

  // Scan pulse reveals hidden sites as its ring passes them.
  if (scanner.pulse) {
    const radius = (scanner.pulse.age / 1.6) * 950;
    for (const site of world.sites) {
      if (!site.revealed && distance(scanner.pulse.x, scanner.pulse.y, site.x, site.y) <= radius) {
        site.revealed = true;
        logEntry(log, clockLabel(game.elapsed), `Signal found: ${site.name}.`, 'info');
      }
    }
  }

  const surveyed = updateScanner(scanner, world, ship, dt, game.elapsed);
  if (surveyed) {
    ship.credits += surveyed.credits;
    ship.salvage += surveyed.salvage;
    playDiscoveryChime(game.sound);
    logEntry(log, clockLabel(game.elapsed), `Surveyed ${surveyed.name} (+${surveyed.salvage} salvage, +${surveyed.credits} cr).`, 'discovery');
    showBanner(game, `DISCOVERY — ${surveyed.name.toUpperCase()}`, surveyed.text);
    if (surveyed.reveals) {
      const hidden = world.sites.find((s) => s.id === surveyed.reveals);
      if (hidden) logEntry(log, clockLabel(game.elapsed), `New signal detected: ${hidden.name}.`, 'info');
    }
    if (wondersCharted(world) >= WONDERS_TO_WIN) {
      game.mode = 'victory';
      logEntry(log, clockLabel(game.elapsed), 'All six Wonders charted. The Reach is yours.', 'discovery');
      return;
    }
  }

  game._nearSite = nearestSurveyableSite(world, ship);

  // Scooping fuel from the gas giant's upper clouds.
  const tharos = planetByName(world, 'Tharos');
  const scoopDist = distance(ship.x, ship.y, tharos.x, tharos.y) - tharos.size;
  if (scoopDist < SCOOP.range && ship.fuel < 100) {
    ship.fuel = Math.min(100, ship.fuel + SCOOP.fuelPerSecond * dt);
    if (!game._scoopLogged) {
      game._scoopLogged = true;
      logEntry(log, clockLabel(game.elapsed), 'Scooping hydrogen from Tharos’ clouds.', 'info');
    }
  } else if (scoopDist >= SCOOP.range + 60) {
    game._scoopLogged = false;
  }

  // Collisions: asteroids, planets, and the star itself.
  for (const rock of world.asteroids) {
    if (distance(ship.x, ship.y, rock.x, rock.y) < rock.size + 12) {
      if (damageShip(ship, 8, game.elapsed)) {
        playThud(game.sound);
        logEntry(log, clockLabel(game.elapsed), 'Hull struck an asteroid (−8).', 'warn');
        const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
        ship.vx += Math.cos(push) * 160;
        ship.vy += Math.sin(push) * 160;
      }
    }
  }
  for (const planet of world.planets) {
    if (distance(ship.x, ship.y, planet.x, planet.y) < planet.size + 14) {
      if (damageShip(ship, 10, game.elapsed)) {
        playThud(game.sound);
        logEntry(log, clockLabel(game.elapsed), `Grazed ${planet.name} (−10 hull).`, 'warn');
        const push = Math.atan2(ship.y - planet.y, ship.x - planet.x);
        ship.vx += Math.cos(push) * 220;
        ship.vy += Math.sin(push) * 220;
      }
    }
  }
  if (distance(ship.x, ship.y, world.star.x, world.star.y) < world.star.radius + 16) {
    if (damageShip(ship, 20, game.elapsed)) {
      playThud(game.sound);
      logEntry(log, clockLabel(game.elapsed), 'Too close to Vela Prime! (−20 hull).', 'warn');
      const push = Math.atan2(ship.y - world.star.y, ship.x - world.star.x);
      ship.vx += Math.cos(push) * 320;
      ship.vy += Math.sin(push) * 320;
    }
  }

  if (ship.hull <= 0) {
    game.mode = 'stranded';
    logEntry(log, clockLabel(game.elapsed), 'Hull breached. The skiff is dead in the dark.', 'warn');
    return;
  }

  // Stranded: rescue if the crew can pay, otherwise the run ends here.
  if (ship.stranded) {
    if (ship.credits >= SHIP.rescueCost) {
      ship.credits -= SHIP.rescueCost;
      ship.fuel = SHIP.rescueFuel;
      ship.stranded = false;
      logEntry(log, clockLabel(game.elapsed), `Rescue tug refuelled the skiff (−${SHIP.rescueCost} cr).`, 'warn');
      showBanner(game, 'RESCUE TUG', 'A tug found you drifting and sold you fuel at tug prices. Fly careful.', 4);
    } else {
      game.mode = 'stranded';
      logEntry(log, clockLabel(game.elapsed), 'Out of fuel, out of credits. The dark keeps us.', 'warn');
    }
  }

  // Camera follows the ship, clamped inside the world.
  game.camera.x = clamp(ship.x, VIEW_W / 2 - 400, 7200 - VIEW_W / 2 + 400);
  game.camera.y = clamp(ship.y, VIEW_H / 2 - 400, 7200 - VIEW_H / 2 + 400);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  game.elapsed += dt;

  handleClick(game);

  if (input.scanPressed) {
    input.scanPressed = false;
    if (game.mode === 'playing') tryScan(game);
  }
  if (input.refuelPressed) {
    input.refuelPressed = false;
    if (game.mode === 'playing') tryRefuel(game);
    else if (game.mode === 'victory' || game.mode === 'stranded') {
      // R relaunches the expedition.
      const fresh = newGame();
      Object.assign(game, fresh);
    }
  }

  if (game.mode === 'title') {
    // Slow drift over the Reach behind the title.
    game.camera.x = 3600 + Math.cos(game.elapsed * 0.05) * 500;
    game.camera.y = 3600 + Math.sin(game.elapsed * 0.04) * 350;
    updateWorld(game.world, dt);
    if (input.launchPressed || input.up || input.down || input.left || input.right) {
      input.launchPressed = false;
      game.mode = 'playing';
      logEntry(game.log, clockLabel(game.elapsed), 'Skiff away. The Reach is open.', 'info');
    }
  } else if (game.mode === 'playing') {
    updatePlaying(game, dt);
  }

  game.ship._surveyProgress = game.scanner.surveyProgress;
  drawScene(ctx, game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
