const TIME_ZONE = "America/Bogota";
const DAY_MS = 86_400_000;

export function bogotaDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (key: string) => parts.find(({ type }) => type === key)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function bogotaDayRange(day: unknown, now = new Date()) {
  const today = bogotaDay(now);
  function midnight(value: string) {
    return new Date(`${value}T00:00:00-05:00`);
  }
  const start = typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && day <= today ? midnight(day) : null;
  const valid = start && !Number.isNaN(start.getTime()) && start.toISOString().slice(0, 10) === day;
  const gte = valid ? start : midnight(today);
  return { day: gte.toISOString().slice(0, 10), today, gte, lt: new Date(gte.getTime() + DAY_MS) };
}
