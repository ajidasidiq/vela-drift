// Everything on screen: the starfield, the planets, the skiff, the HUD,
// the expedition log and the minimap. Drawn fresh every frame on one canvas.

import { SCAN, WONDERS_TO_WIN } from './config.js';
import { distance } from './random.js';
import { clockLabel, recentEntries } from './log.js';
import { sitesSurveyed, wondersCharted } from './world.js';

const VIEW_W = 1280;
const VIEW_H = 800;

const COLORS = {
  panel: 'rgba(8, 14, 26, 0.82)',
  panelEdge: 'rgba(120, 180, 255, 0.35)',
  text: '#dceafc',
  dim: '#8fa8c8',
  accent: '#ffd166',
  fuel: '#57c785',
  fuelLow: '#e4572e',
  hull: '#6ea8ff',
  wonder: '#ff9de2',
  site: '#7fe3c3',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, Math.max(0, w * frac), h, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

export function drawScene(ctx, game) {
  const { world, ship, scanner, log, elapsed, mode, banner, camera } = game;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawStarfield(ctx, world, camera, elapsed);
  drawStar(ctx, world, camera);
  drawOrbitRings(ctx, world, camera);
  drawPlanets(ctx, world, camera, elapsed);
  drawAsteroids(ctx, world, camera);
  drawStation(ctx, world, camera);
  drawSites(ctx, world, camera);
  drawScanPulse(ctx, scanner, camera);
  drawShip(ctx, ship, camera, elapsed);
  drawAutopilotTarget(ctx, ship, camera);

  if (mode === 'title') drawTitle(ctx, game);
  else drawHud(ctx, game);
  if (mode === 'victory') drawVictory(ctx, game);
  if (mode === 'stranded') drawStranded(ctx, game);
  if (banner && banner.until > elapsed) drawBanner(ctx, banner, elapsed);
}

function toScreen(camera, x, y) {
  return { x: x - camera.x + VIEW_W / 2, y: y - camera.y + VIEW_H / 2 };
}

function drawStarfield(ctx, world, camera, elapsed) {
  for (const star of world.stars) {
    const p = toScreen(camera, star.x, star.y);
    if (p.x < -4 || p.x > VIEW_W + 4 || p.y < -4 || p.y > VIEW_H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(elapsed * 1.6 + star.twinkle);
    ctx.globalAlpha = tw * (0.35 + star.layer * 0.25);
    ctx.fillStyle = star.layer === 2 ? '#cfe4ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, world, camera) {
  const p = toScreen(camera, world.star.x, world.star.y);
  const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, world.star.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
  glow.addColorStop(0.35, 'rgba(255, 170, 80, 0.18)');
  glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, world.star.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(p.x - 40, p.y - 40, 10, p.x, p.y, world.star.radius);
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.6, '#ffc46b');
  body.addColorStop(1, '#ff9a3d');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, world.star.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.star.name, p.x, p.y + world.star.radius + 20);
}

function drawOrbitRings(ctx, world, camera) {
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.16)';
  ctx.lineWidth = 1;
  for (const planet of world.planets) {
    const c = toScreen(camera, world.star.x, world.star.y);
    ctx.beginPath();
    ctx.arc(c.x, c.y, planet.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPlanets(ctx, world, camera, elapsed) {
  for (const planet of world.planets) {
    const p = toScreen(camera, planet.x, planet.y);
    if (p.x < -220 || p.x > VIEW_W + 220 || p.y < -220 || p.y > VIEW_H + 220) continue;
    if (planet.ring) {
      ctx.strokeStyle = 'rgba(216, 163, 90, 0.5)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, planet.size * 1.7, planet.size * 0.42, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    const shade = ctx.createRadialGradient(
      p.x - planet.size * 0.35, p.y - planet.size * 0.35, planet.size * 0.1,
      p.x, p.y, planet.size,
    );
    shade.addColorStop(0, lighten(planet.color));
    shade.addColorStop(0.7, planet.color);
    shade.addColorStop(1, darken(planet.color));
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(p.x, p.y, planet.size, 0, Math.PI * 2);
    ctx.fill();
    // Bands on the gas giant, speckle on the rest.
    if (planet.ring) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 5;
      for (const off of [-planet.size * 0.45, 0, planet.size * 0.45]) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + off, planet.size * 0.92, planet.size * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = COLORS.text;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(planet.name, p.x, p.y + planet.size + 20);
  }
}

function drawAsteroids(ctx, world, camera) {
  ctx.fillStyle = '#7d838f';
  for (const rock of world.asteroids) {
    const p = toScreen(camera, rock.x, rock.y);
    if (p.x < -40 || p.x > VIEW_W + 40 || p.y < -40 || p.y > VIEW_H + 40) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    ctx.moveTo(-rock.size, -rock.size * 0.4);
    ctx.lineTo(-rock.size * 0.3, -rock.size);
    ctx.lineTo(rock.size * 0.7, -rock.size * 0.6);
    ctx.lineTo(rock.size, rock.size * 0.3);
    ctx.lineTo(rock.size * 0.4, rock.size);
    ctx.lineTo(-rock.size * 0.6, rock.size * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (const c of rock.craters) {
      ctx.beginPath();
      ctx.arc(c.dx * rock.size, c.dy * rock.size, c.r * rock.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#7d838f';
  }
}

function drawStation(ctx, world, camera) {
  const p = toScreen(camera, world.station.x, world.station.y);
  ctx.strokeStyle = '#8fd0ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x - 34, p.y - 12, 68, 24);
  ctx.beginPath();
  ctx.moveTo(p.x - 46, p.y);
  ctx.lineTo(p.x - 34, p.y);
  ctx.moveTo(p.x + 34, p.y);
  ctx.lineTo(p.x + 46, p.y);
  ctx.stroke();
  ctx.fillStyle = '#8fd0ff';
  ctx.beginPath();
  ctx.arc(p.x - 50, p.y, 5, 0, Math.PI * 2);
  ctx.arc(p.x + 50, p.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.station.name, p.x, p.y + 34);
}

const SITE_ICONS = { derelict: '▣', ruin: '▲', beacon: '●', anomaly: '✦', comet: '☄', station: '▤' };

function drawSites(ctx, world, camera) {
  ctx.textAlign = 'center';
  for (const site of world.sites) {
    if (!site.revealed) continue;
    const p = toScreen(camera, site.x, site.y);
    if (p.x < -60 || p.x > VIEW_W + 60 || p.y < -60 || p.y > VIEW_H + 60) continue;
    const pulse = 0.6 + 0.4 * Math.sin(site.pulse);
    const color = site.wonder ? COLORS.wonder : COLORS.site;
    ctx.globalAlpha = 0.25 + 0.35 * pulse;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26 + 4 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = site.surveyed ? 'rgba(160,170,190,0.9)' : color;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(SITE_ICONS[site.kind] || '◆', p.x, p.y + 7);
    ctx.font = `${site.surveyed ? '400' : '600'} 12px system-ui, sans-serif`;
    ctx.fillStyle = site.surveyed ? '#9fb2cc' : COLORS.text;
    ctx.fillText(`${site.surveyed ? '✓ ' : ''}${site.name}`, p.x, p.y + 46);
  }
}

function drawScanPulse(ctx, scanner, camera) {
  if (!scanner.pulse) return;
  const p = toScreen(camera, scanner.pulse.x, scanner.pulse.y);
  const frac = scanner.pulse.age / SCAN.ringLifetimeSeconds;
  const radius = frac * SCAN.radius;
  ctx.strokeStyle = `rgba(127, 227, 195, ${0.9 * (1 - frac)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(127, 227, 195, ${0.45 * (1 - frac)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius * 0.66, 0, Math.PI * 2);
  ctx.stroke();
}

function drawShip(ctx, ship, camera, elapsed) {
  const p = toScreen(camera, ship.x, ship.y);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    const flick = 16 + Math.sin(elapsed * 42) * 6;
    const flame = ctx.createLinearGradient(0, 10, 0, 10 + flick + 14);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flick + 12);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f1ff';
  ctx.strokeStyle = '#5b7ba6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 12);
  ctx.lineTo(4, 8);
  ctx.lineTo(-4, 8);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, -4, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Survey progress ring around the ship.
  if (ship._surveyProgress > 0 && ship._surveyProgress < 1) {
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 30, -Math.PI / 2, -Math.PI / 2 + ship._surveyProgress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.text;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SURVEYING…', p.x, p.y - 40);
  }
}

function drawAutopilotTarget(ctx, ship, camera) {
  if (!ship.autopilot) return;
  const p = toScreen(camera, ship.autopilot.x, ship.autopilot.y);
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
  ctx.moveTo(p.x - 16, p.y);
  ctx.lineTo(p.x - 6, p.y);
  ctx.moveTo(p.x + 6, p.y);
  ctx.lineTo(p.x + 16, p.y);
  ctx.moveTo(p.x, p.y - 16);
  ctx.lineTo(p.x, p.y - 6);
  ctx.moveTo(p.x, p.y + 6);
  ctx.lineTo(p.x, p.y + 16);
  ctx.stroke();
}

function drawHud(ctx, game) {
  const { world, ship, scanner, log, elapsed } = game;
  const charted = sitesSurveyed(world);
  const wonders = wondersCharted(world);

  // Top bar.
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 12, 10, VIEW_W - 24, 56, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, 12, 10, VIEW_W - 24, 56, 10);
  ctx.stroke();

  ctx.fillStyle = COLORS.text;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('VELA DRIFT', 26, 34);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(clockLabel(elapsed), 26, 54);

  bar(ctx, 210, 22, 170, 16, ship.fuel / 100, ship.fuel < 25 ? COLORS.fuelLow : COLORS.fuel, `FUEL ${Math.ceil(ship.fuel)}`);
  bar(ctx, 210, 44, 170, 16, ship.hull / 100, COLORS.hull, `HULL ${Math.ceil(ship.hull)}`);

  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`◈ ${Math.floor(ship.credits)} cr`, 410, 35);
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`⬡ ${ship.salvage} salvage`, 520, 35);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`CHARTED ${charted}/12   WONDERS ${wonders}/${WONDERS_TO_WIN}`, 410, 55);

  // Scan button, top right — clickable.
  const scanReady = elapsed >= scanner.cooldownUntil;
  ctx.fillStyle = scanReady ? '#1d5c43' : 'rgba(255,255,255,0.08)';
  roundRect(ctx, VIEW_W - 178, 20, 150, 36, 8);
  ctx.fill();
  ctx.strokeStyle = scanReady ? COLORS.site : 'rgba(255,255,255,0.2)';
  roundRect(ctx, VIEW_W - 178, 20, 150, 36, 8);
  ctx.stroke();
  ctx.fillStyle = scanReady ? '#a9f2d4' : COLORS.dim;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(scanReady ? '◉ SCAN  [E]' : `SCAN ${Math.ceil(scanner.cooldownUntil - elapsed)}s`, VIEW_W - 103, 44);

  drawLogPanel(ctx, log);
  drawMinimap(ctx, game);
  drawHints(ctx, game);
}

function drawLogPanel(ctx, log) {
  const x = VIEW_W - 348;
  const y = 78;
  const w = 336;
  const entries = recentEntries(log, 7);
  const h = 34 + entries.length * 22 + 8;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EXPEDITION LOG', x + 12, y + 22);
  ctx.font = '12px system-ui, sans-serif';
  entries.forEach((entry, i) => {
    const ey = y + 44 + i * 22;
    ctx.fillStyle = entry.kind === 'discovery' ? '#ffd166' : entry.kind === 'warn' ? '#ff9d7a' : COLORS.dim;
    ctx.fillText(`#${entry.n} ${entry.clock}`, x + 12, ey);
    ctx.fillStyle = entry.kind === 'discovery' ? COLORS.text : '#b8c8de';
    const text = entry.text.length > 34 ? entry.text.slice(0, 33) + '…' : entry.text;
    ctx.fillText(text, x + 104, ey);
  });
  if (entries.length === 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.fillText('No discoveries yet. Scan, then fly close.', x + 12, y + 44);
  }
}

function drawMinimap(ctx, game) {
  const { world, ship } = game;
  const size = 168;
  const x = 14;
  const y = VIEW_H - size - 14;
  const scale = size / 7200;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, y, size, size, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  roundRect(ctx, x, y, size, size, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffc46b';
  ctx.beginPath();
  ctx.arc(x + world.star.x * scale, y + world.star.y * scale, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of world.planets) {
    ctx.fillStyle = planet.color;
    ctx.beginPath();
    ctx.arc(x + planet.x * scale, y + planet.y * scale, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const site of world.sites) {
    if (!site.revealed) continue;
    ctx.fillStyle = site.surveyed ? '#8fa8c8' : site.wonder ? COLORS.wonder : COLORS.site;
    ctx.beginPath();
    ctx.arc(x + site.x * scale, y + site.y * scale, site.surveyed ? 2 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#8fd0ff';
  ctx.fillRect(x + world.station.x * scale - 2, y + world.station.y * scale - 2, 4, 4);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + ship.x * scale, y + ship.y * scale, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(x + ship.x * scale, y + ship.y * scale, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.dim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE VELA REACH', x + 6, y + 14);
}

function drawHints(ctx, game) {
  const { ship, world } = game;
  const nearStation = distance(ship.x, ship.y, world.station.x, world.station.y) < 230;
  let hint = 'WASD / arrows thrust · SPACE brake · E scan · click to set course';
  if (nearStation) hint = 'At Helios Station — press R to refuel (1 cr = 1 fuel) and repair (1 cr = 1 hull)';
  else if (game._nearSite) hint = `Near ${game._nearSite.name} — hold position to survey it`;
  ctx.fillStyle = 'rgba(4, 8, 16, 0.72)';
  const w = ctx.measureText(hint).width + 24;
  roundRect(ctx, (VIEW_W - w) / 2, VIEW_H - 34, w, 24, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(hint, VIEW_W / 2, VIEW_H - 18);
}

function drawBanner(ctx, banner, elapsed) {
  const alpha = Math.min(1, (banner.until - elapsed) / 0.6);
  ctx.globalAlpha = alpha;
  const w = 640;
  const x = (VIEW_W - w) / 2;
  ctx.fillStyle = 'rgba(10, 18, 34, 0.92)';
  roundRect(ctx, x, 150, w, 108, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, 150, w, 108, 12);
  ctx.stroke();
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(banner.title, VIEW_W / 2, 184);
  ctx.fillStyle = COLORS.text;
  ctx.font = '15px system-ui, sans-serif';
  wrapText(ctx, banner.body, VIEW_W / 2, 208, w - 48, 21);
  ctx.globalAlpha = 1;
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, cx, y + i * lineHeight));
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(3, 6, 13, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('A SALVAGE EXPEDITION IN THE VELA REACH', VIEW_W / 2, 218);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '700 84px system-ui, sans-serif';
  ctx.fillText('VELA DRIFT', VIEW_W / 2, 306);
  ctx.fillStyle = '#b8c8de';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Chart six Wonders. Mind your fuel. Trust the scanner, not the dark.', VIEW_W / 2, 344);
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — thrust      SPACE — brake      E — scan      Click — set course', VIEW_W / 2, 396);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('— PRESS ENTER TO LAUNCH —', VIEW_W / 2, 452);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('6 planets · 12 survey sites · 6 Wonders · fuel, salvage and a log of everything found', VIEW_W / 2, 492);
}

function drawVictory(ctx, game) {
  const { ship, world, elapsed } = game;
  ctx.fillStyle = 'rgba(3, 6, 13, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('ALL SIX WONDERS CHARTED', VIEW_W / 2, 210);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '700 64px system-ui, sans-serif';
  ctx.fillText('THE REACH IS YOURS', VIEW_W / 2, 286);
  ctx.fillStyle = '#b8c8de';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('The expedition log is complete. Vela Prime keeps its last secret for the next crew.', VIEW_W / 2, 324);
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(
    `Sites charted ${sitesSurveyed(world)}/12   ·   Salvage ${ship.salvage}   ·   Credits ${Math.floor(ship.credits)}   ·   ${clockLabel(elapsed)}`,
    VIEW_W / 2, 380,
  );
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Press R to fly the Reach again.', VIEW_W / 2, 424);
}

function drawStranded(ctx, game) {
  ctx.fillStyle = 'rgba(10, 4, 6, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff9d7a';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('OUT OF FUEL · ADRIFT', VIEW_W / 2, 250);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '700 56px system-ui, sans-serif';
  ctx.fillText('THE DARK KEEPS YOU', VIEW_W / 2, 322);
  ctx.fillStyle = '#b8c8de';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('The skiff drifts, cold and quiet. A rescue tug costs 100 credits — spend them before you burn the last drop.', VIEW_W / 2, 360);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Press R to launch again.', VIEW_W / 2, 404);
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 70);
  const g = Math.min(255, ((n >> 8) & 255) + 70);
  const b = Math.min(255, (n & 255) + 70);
  return `rgb(${r},${g},${b})`;
}

function darken(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, ((n >> 16) & 255) - 60);
  const g = Math.max(0, ((n >> 8) & 255) - 60);
  const b = Math.max(0, (n & 255) - 60);
  return `rgb(${r},${g},${b})`;
}
