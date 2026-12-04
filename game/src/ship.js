// The salvage skiff: thrust, drift, fuel and hull.
// The ship never stops dead — kill the engine and it keeps its velocity,
// so every burn is a decision about where you will end up.

import { SHIP } from './config.js';
import { angleDifference, clamp } from './random.js';

export function makeShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.startFuel,
    hull: SHIP.startHull,
    credits: SHIP.startCredits,
    salvage: 0,
    thrusting: false,
    braking: false,
    autopilot: null, // {x, y} target, or null
    invulnerableUntil: 0,
    stranded: false,
  };
}

// `keys` is the live input state; `now` is seconds since the run started.
export function updateShip(ship, keys, dt, now) {
  ship.thrusting = false;
  ship.braking = false;

  let thrustX = 0;
  let thrustY = 0;

  if (keys.up || keys.down || keys.left || keys.right) {
    ship.autopilot = null;
    if (keys.up) thrustY -= 1;
    if (keys.down) thrustY += 1;
    if (keys.left) thrustX -= 1;
    if (keys.right) thrustX += 1;
  } else if (ship.autopilot) {
    const dx = ship.autopilot.x - ship.x;
    const dy = ship.autopilot.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (dist < 46 || (dist < 160 && speed < 24)) {
      ship.autopilot = null;
    } else {
      // Burn toward the target, easing off as we close in.
      const want = Math.atan2(dy, dx);
      const turn = angleDifference(ship.angle, want);
      ship.angle += clamp(turn, -SHIP.turnRate * dt, SHIP.turnRate * dt);
      const approach = Math.min(1, dist / 320);
      thrustX = Math.cos(ship.angle) * approach;
      thrustY = Math.sin(ship.angle) * approach;
    }
  }

  const mag = Math.hypot(thrustX, thrustY);
  if (mag > 0 && ship.fuel > 0) {
    const nx = thrustX / mag;
    const ny = thrustY / mag;
    ship.vx += nx * SHIP.thrustAccel * dt;
    ship.vy += ny * SHIP.thrustAccel * dt;
    ship.angle = Math.atan2(ny, nx);
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnThrust * dt);
    ship.thrusting = true;
  }

  if (keys.brake && ship.fuel > 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const nx = ship.vx / speed;
      const ny = ship.vy / speed;
      const cut = Math.min(speed, SHIP.brakeAccel * dt);
      ship.vx -= nx * cut;
      ship.vy -= ny * cut;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnBrake * dt);
      ship.braking = true;
    }
  }

  // Gentle drag keeps drift honest without ever stopping the ship for you.
  ship.vx *= Math.pow(0.995, dt * 60);
  ship.vy *= Math.pow(0.995, dt * 60);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = clamp(ship.x, 60, 7140);
  ship.y = clamp(ship.y, 60, 7140);

  // Out of fuel and barely moving: the expedition is stranded.
  ship.stranded = ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 6;
}

export function damageShip(ship, amount, now) {
  if (now < ship.invulnerableUntil) return false;
  ship.hull = Math.max(0, ship.hull - amount);
  ship.invulnerableUntil = now + 1.2;
  return true;
}
