// Vela Drift — tuning constants and the star system's data.
// Every number that shapes how the game feels lives here, so balancing
// never means hunting through the simulation code.

export const WORLD_SIZE = 7200;
export const WORLD_CENTER = WORLD_SIZE / 2;

export const SHIP = {
  radius: 14,
  thrustAccel: 260,
  maxSpeed: 340,
  brakeAccel: 420,
  turnRate: 5.2,
  fuelBurnThrust: 5.5, // fuel per second while the main engine burns
  fuelBurnBrake: 2.0,
  rescueFuel: 40,
  rescueCost: 100,
  startFuel: 100,
  startCredits: 120,
  startHull: 100,
};

export const SCAN = {
  radius: 950,
  cooldownSeconds: 6,
  ringLifetimeSeconds: 1.6,
  surveyRange: 150,
  surveySeconds: 2.5,
  scanFuelCost: 2,
};

export const STATION = {
  refuelRange: 230,
  fuelPerCredit: 1, // 1 credit buys 1 fuel
  repairPerCredit: 1, // 1 credit repairs 1 hull
};

export const SCOOP = {
  range: 340, // distance from Tharos' edge where the scoop works
  fuelPerSecond: 4,
};

// The star system. Names, colours and stories are invented for this game.
export const STAR = { name: 'Vela Prime', radius: 260 };

export const PLANETS = [
  { name: 'Cinder', orbit: 760, size: 46, color: '#c65b33', ring: false, blurb: 'A scorched iron world, its day side glowing dull red.' },
  { name: 'Mirell', orbit: 1180, size: 62, color: '#4f9db8', ring: false, blurb: 'Shallow teal seas under a thin, restless sky.' },
  { name: 'Tharos', orbit: 1750, size: 128, color: '#d8a35a', ring: true, blurb: 'A banded gas giant. Its upper clouds can be scooped for fuel.' },
  { name: 'Kestrel Rock', orbit: 2280, size: 38, color: '#8a8f98', ring: false, blurb: 'A pitted mining rock, long since picked clean.' },
  { name: 'Iona', orbit: 2820, size: 74, color: '#7fb069', ring: false, blurb: 'Green continents, quiet oceans, no answer on any band.' },
  { name: 'Halcyon', orbit: 3260, size: 54, color: '#b9a7e6', ring: false, blurb: 'A violet ice world at the edge of the Reach.' },
];

// Survey sites. `wonder: true` marks the six Wonders — chart them all to win.
// `reveals` names a hidden site this discovery points at, so one find opens the next move.
export const SITES = [
  { id: 'meridian', name: 'SS Meridian Wreck', kind: 'derelict', x: 2980, y: 2520, salvage: 42, credits: 60, wonder: false, text: 'A colony freighter, split open like a seed pod. Her cargo pods are intact.' },
  { id: 'choir', name: 'The Hollow Choir', kind: 'ruin', x: 4520, y: 1980, salvage: 30, credits: 90, wonder: true, text: 'Stone arches hum in a key no instrument owns. Someone built a choir out of a moon.' },
  { id: 'lantern', name: 'Lantern Buoy', kind: 'beacon', x: 3560, y: 4860, salvage: 12, credits: 25, wonder: false, text: 'An old survey buoy, still blinking its patient green. Its log names three more sites.' , reveals: 'garden'},
  { id: 'garden', name: 'The Glass Garden', kind: 'ruin', x: 5100, y: 4420, salvage: 36, credits: 110, wonder: true, hidden: true, text: 'Crystalline growths bend starlight into slow rainbows. Nothing here grew by accident.' },
  { id: 'tithe', name: 'Tithe Vault', kind: 'derelict', x: 1870, y: 4710, salvage: 55, credits: 40, wonder: false, text: 'A sealed vault-ship, its manifest written in a dead trade tongue.' },
  { id: 'veil', name: 'The Veil', kind: 'anomaly', x: 6100, y: 3560, salvage: 20, credits: 150, wonder: true, text: 'A tear in the dark that shows a sky with two suns. It watches back.' },
  { id: 'comet', name: "Pilgrim's Comet", kind: 'comet', x: 2260, y: 1190, salvage: 18, credits: 35, wonder: false, text: 'Ice and old dust, trailing a tail of frozen prayers.' },
  { id: 'spire', name: 'The Drowned Spire', kind: 'ruin', x: 5300, y: 2900, salvage: 44, credits: 95, wonder: true, text: 'A tower rising out of nothing, its base below the map. Its doors count down.' },
  { id: 'harbor', name: 'Harbor of Echoes', kind: 'station', x: 1400, y: 2900, salvage: 25, credits: 70, wonder: false, text: 'A dockyard that still answers hails with yesterday’s traffic.' , reveals: 'orchard'},
  { id: 'orchard', name: 'The Ember Orchard', kind: 'anomaly', x: 900, y: 5600, salvage: 48, credits: 120, wonder: true, hidden: true, text: 'Trees of cooling plasma, fruiting light. The orchard keeper left a chair, still warm.' },
  { id: 'keel', name: 'Keel of Saint Brann', kind: 'derelict', x: 4680, y: 5900, salvage: 38, credits: 55, wonder: false, text: 'A warship’s keel, bent like a bow. Her name is the only thing unscarred.' },
  { id: 'well', name: 'The Singing Well', kind: 'anomaly', x: 3050, y: 6400, salvage: 26, credits: 130, wonder: true, text: 'A gravity well that sings in harmonics. The song spells coordinates — yours.' },
];

export const STATION_SITE = { name: 'Helios Station', x: 3560, y: 2360 };

export const ASTEROID_BELT = { inner: 1980, outer: 2140, count: 64 };

export const WONDERS_TO_WIN = 6;
