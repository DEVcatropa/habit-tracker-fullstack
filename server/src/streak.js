// Days in a row the habit was done, counting back from `today` (or from yesterday if today isn't checked yet).
export function currentStreak(days, today) {
  const done = new Set(days);
  const d = new Date(`${today}T00:00:00Z`);
  if (!done.has(today)) d.setUTCDate(d.getUTCDate() - 1);
  let streak = 0;
  while (done.has(d.toISOString().slice(0, 10))) {
    streak++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return streak;
}

export const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
