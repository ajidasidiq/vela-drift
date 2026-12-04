// The scanner and the survey: how the map answers back.
// A scan pulse reveals what hides nearby; flying in close and holding the
// survey lets the skiff read a site, bank its salvage, and log the find.

import { SCAN } from './config.js';
import { distance } from './random.js';
import { siteById } from './world.js';

export function makeScanner() {
  return {
    cooldownUntil: 0,
    pulse: null, // {x, y, age} while a ring is expanding
    surveying: null, // site id being surveyed, or null
    surveyProgress: 0,
    justSurveyed: null, // site, set for one frame when a survey lands
  };
}

export function canScan(scanner, now) {
  return now >= scanner.cooldownUntil;
}

export function fireScan(scanner, ship, now) {
  if (!canScan(scanner, now) || ship.fuel < SCAN.scanFuelCost) return false;
  ship.fuel = Math.max(0, ship.fuel - SCAN.scanFuelCost);
  scanner.cooldownUntil = now + SCAN.cooldownSeconds;
  scanner.pulse = { x: ship.x, y: ship.y, age: 0 };
  return true;
}

export function nearestSurveyableSite(world, ship) {
  let best = null;
  let bestDist = Infinity;
  for (const site of world.sites) {
    if (!site.revealed || site.surveyed) continue;
    const d = distance(ship.x, ship.y, site.x, site.y);
    if (d < SCAN.surveyRange && d < bestDist) {
      best = site;
      bestDist = d;
    }
  }
  return best;
}

// Advance the pulse and any survey in progress. Returns the site when a
// survey completes this tick, otherwise null.
export function updateScanner(scanner, world, ship, dt, now) {
  if (scanner.pulse) {
    scanner.pulse.age += dt;
    if (scanner.pulse.age > SCAN.ringLifetimeSeconds) scanner.pulse = null;
  }

  const target = nearestSurveyableSite(world, ship);
  if (target && scanner.surveying === target.id) {
    scanner.surveyProgress += dt / SCAN.surveySeconds;
    if (scanner.surveyProgress >= 1) {
      scanner.surveying = null;
      scanner.surveyProgress = 0;
      target.surveyed = true;
      if (target.reveals) {
        const hidden = siteById(world, target.reveals);
        if (hidden) hidden.revealed = true;
      }
      return target;
    }
  } else {
    scanner.surveying = target ? target.id : null;
    scanner.surveyProgress = 0;
  }
  return null;
}

// Which sites does the latest pulse catch? Called once, when the ring passes them.
export function sitesCaughtByPulse(world, pulse) {
  if (!pulse) return [];
  const radius = (pulse.age / SCAN.ringLifetimeSeconds) * SCAN.radius;
  return world.sites.filter(
    (s) => !s.revealed && distance(pulse.x, pulse.y, s.x, s.y) <= radius,
  );
}
