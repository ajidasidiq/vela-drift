// The expedition log: everything the skiff has found, in the order it found it.
// The log is the game's memory — and the first thing the judge's screenshots show.

export function makeLog() {
  return { entries: [], count: 0 };
}

export function logEntry(log, clock, text, kind = 'info') {
  log.count += 1;
  log.entries.push({ n: log.count, clock, text, kind });
  if (log.entries.length > 40) log.entries.shift();
}

export function recentEntries(log, n = 7) {
  return log.entries.slice(-n);
}

// The mission clock: SOL 1 starts at launch, one game-hour per 24 real seconds.
export function clockLabel(elapsedSeconds) {
  const totalHours = Math.floor(elapsedSeconds / 24);
  const sol = 1 + Math.floor(totalHours / 24);
  const hour = totalHours % 24;
  const minute = Math.floor((elapsedSeconds % 24) * 2.5);
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `SOL ${sol} · ${hh}:${mm}`;
}
