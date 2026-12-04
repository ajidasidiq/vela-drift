// Screenshot staging: four fixed scenes of the real game, built by putting
// the live game into a state a player could reach, then letting it render.
// Nothing here draws anything by hand — the renderer does all of it.

import { logEntry } from './log.js';
import { siteById } from './world.js';

function seedLog(game, lines) {
  for (const [clock, text, kind] of lines) logEntry(game.log, clock, text, kind || 'info');
}

function surveySite(game, id, clock) {
  const site = siteById(game.world, id);
  site.surveyed = true;
  game.ship.credits += site.credits;
  game.ship.salvage += site.salvage;
  logEntry(game.log, clock, `Surveyed ${site.name} (+${site.salvage} salvage, +${site.credits} cr).`, 'discovery');
  return site;
}

function placeShipNear(game, x, y, vx, vy, angle) {
  game.ship.x = x;
  game.ship.y = y;
  game.ship.vx = vx;
  game.ship.vy = vy;
  game.ship.angle = angle;
  game.camera.x = x;
  game.camera.y = y;
}

export function stageShot(game, name) {
  const { world, ship } = game;
  if (name === 'title') {
    game.mode = 'title';
    game.camera.x = 3600;
    game.camera.y = 3600;
    placeShipNear(game, world.station.x + 180, world.station.y + 120, 0, 0, -Math.PI / 2);
    return;
  }

  game.mode = 'playing';
  game.elapsed = 400; // mid-expedition: the clock reads SOL 1 · 16:40

  if (name === 'flight') {
    const tharos = world.planets.find((p) => p.name === 'Tharos');
    placeShipNear(game, tharos.x - 320, tharos.y - 180, 120, 60, -0.6);
    ship.fuel = 62;
    ship.hull = 88;
    ship.credits = 340;
    ship.salvage = 86;
    ship.thrusting = true;
    surveySite(game, 'meridian', 'SOL 1 · 09:12');
    surveySite(game, 'comet', 'SOL 1 · 11:47');
    seedLog(game, [
      ['SOL 1 · 08:03', 'Skiff away. The Reach is open.'],
      ['SOL 1 · 08:20', 'Scan pulse out. Listening for answers…'],
      ['SOL 1 · 08:21', 'Signal found: SS Meridian Wreck.'],
      ['SOL 1 · 14:05', 'Scooping hydrogen from Tharos’ clouds.'],
      ['SOL 1 · 16:31', 'Signal found: The Hollow Choir.'],
    ]);
    // A scan ring halfway out, and a course plotted to the Choir.
    game.scanner.pulse = { x: ship.x, y: ship.y, age: 0.2 };
    game.scanner.cooldownUntil = game.elapsed + 4;
    const choir = siteById(world, 'choir');
    ship.autopilot = { x: choir.x, y: choir.y };
    return;
  }

  if (name === 'discovery') {
    const choir = siteById(world, 'choir');
    placeShipNear(game, choir.x - 170, choir.y + 60, 12, -8, 0.4);
    ship.fuel = 47;
    ship.hull = 91;
    ship.credits = 415;
    ship.salvage = 128;
    surveySite(game, 'meridian', 'SOL 1 · 09:12');
    surveySite(game, 'comet', 'SOL 1 · 11:47');
    surveySite(game, 'choir', 'SOL 1 · 16:52');
    seedLog(game, [
      ['SOL 1 · 08:03', 'Skiff away. The Reach is open.'],
      ['SOL 1 · 08:21', 'Signal found: SS Meridian Wreck.'],
      ['SOL 1 · 11:47', "Surveyed Pilgrim's Comet."],
      ['SOL 1 · 16:40', 'Signal found: The Hollow Choir.'],
    ]);
    game.banner = {
      title: 'DISCOVERY — THE HOLLOW CHOIR',
      body: 'Stone arches hum in a key no instrument owns. Someone built a choir out of a moon.',
      until: game.elapsed + 30,
    };
    return;
  }

  if (name === 'victory') {
    game.mode = 'victory';
    game.elapsed = 1180; // SOL 3 · 01:10
    placeShipNear(game, 3940, 3400, 0, 0, -Math.PI / 2);
    ship.fuel = 34;
    ship.hull = 76;
    ship.credits = 980;
    ship.salvage = 214;
    for (const id of ['choir', 'garden', 'veil', 'spire', 'orchard', 'well']) {
      const site = siteById(world, id);
      site.surveyed = true;
      ship.credits += site.credits;
      ship.salvage += site.salvage;
    }
    seedLog(game, [
      ['SOL 1 · 09:12', 'Surveyed SS Meridian Wreck.'],
      ['SOL 1 · 16:52', 'Surveyed The Hollow Choir.'],
      ['SOL 2 · 07:30', 'Surveyed The Glass Garden.'],
      ['SOL 2 · 13:05', 'Surveyed The Veil.'],
      ['SOL 2 · 19:44', 'Surveyed The Drowned Spire.'],
      ['SOL 3 · 00:58', 'Surveyed The Singing Well.'],
      ['SOL 3 · 01:10', 'All six Wonders charted. The Reach is yours.'],
    ]);
    return;
  }

  throw new Error(`unknown shot: ${name}`);
}
