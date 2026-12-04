// The star system: where everything sits, and what the scanner knows.
// Planets ride slow orbits around Vela Prime; survey sites stay fixed in
// space; the asteroid belt drifts between Tharos and Kestrel Rock.

import { ASTEROID_BELT, PLANETS, SITES, STAR, STATION_SITE, WORLD_CENTER } from './config.js';
import { makeRng, range } from './random.js';

export function buildWorld(seed) {
  const rng = makeRng(seed);

  const star = { ...STAR, x: WORLD_CENTER, y: WORLD_CENTER };

  const planets = PLANETS.map((p, i) => ({
    ...p,
    angle: range(rng, 0, Math.PI * 2),
    orbitSpeed: (0.02 + rng() * 0.02) * (i % 2 === 0 ? 1 : -1),
    x: 0,
    y: 0,
  }));

  const sites = SITES.map((s) => ({
    ...s,
    revealed: !s.hidden,
    surveyed: false,
    pulse: range(rng, 0, Math.PI * 2),
  }));

  const station = { ...STATION_SITE };

  const asteroids = [];
  for (let i = 0; i < ASTEROID_BELT.count; i++) {
    const angle = range(rng, 0, Math.PI * 2);
    const radius = range(rng, ASTEROID_BELT.inner, ASTEROID_BELT.outer);
    asteroids.push({
      x: WORLD_CENTER + Math.cos(angle) * radius,
      y: WORLD_CENTER + Math.sin(angle) * radius,
      size: range(rng, 8, 26),
      angle: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.4, 0.4),
      drift: range(rng, 4, 14),
      driftAngle: angle + Math.PI / 2,
      craters: Array.from({ length: 3 }, () => ({
        dx: range(rng, -0.5, 0.5),
        dy: range(rng, -0.5, 0.5),
        r: range(rng, 0.15, 0.35),
      })),
    });
  }

  // The background stars: fixed points in world space, three depths.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = 260 - layer * 70;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: range(rng, 0, 7200),
        y: range(rng, 0, 7200),
        r: range(rng, 0.6, 1.6 + layer * 0.5),
        twinkle: range(rng, 0, Math.PI * 2),
        layer,
      });
    }
  }

  return { star, planets, sites, station, asteroids, stars, seed };
}

// Advance the slow things: planet orbits and asteroid drift.
export function updateWorld(world, dt) {
  for (const planet of world.planets) {
    planet.angle += planet.orbitSpeed * dt;
    planet.x = WORLD_CENTER + Math.cos(planet.angle) * planet.orbit;
    planet.y = WORLD_CENTER + Math.sin(planet.angle) * planet.orbit;
  }
  for (const rock of world.asteroids) {
    rock.x += Math.cos(rock.driftAngle) * rock.drift * dt;
    rock.y += Math.sin(rock.driftAngle) * rock.drift * dt;
    rock.angle += rock.spin * dt;
  }
  for (const site of world.sites) site.pulse += dt * 1.4;
}

export function planetByName(world, name) {
  return world.planets.find((p) => p.name === name);
}

export function siteById(world, id) {
  return world.sites.find((s) => s.id === id);
}

export function wondersCharted(world) {
  return world.sites.filter((s) => s.wonder && s.surveyed).length;
}

export function sitesSurveyed(world) {
  return world.sites.filter((s) => s.surveyed).length;
}
