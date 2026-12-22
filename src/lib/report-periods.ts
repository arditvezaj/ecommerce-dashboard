import type { ReportGroup } from "@/services/reports-service";

const toDay = (date: Date) => date.toISOString().slice(0, 10);

/** The first day of the day, week (Monday) or month a UTC day is in, as the API groups them. */
function periodStart(day: string, groupBy: ReportGroup) {
  const date = new Date(`${day}T00:00:00.000Z`);
  if (groupBy === "week") {
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  } else if (groupBy === "month") {
    date.setUTCDate(1);
  }
  return date;
}

/** Every period of a report. The API leaves out those without orders, which would distort a chart. */
export function reportPeriods(from: string, to: string, groupBy: ReportGroup): string[] {
  const periods: string[] = [];
  const last = new Date(`${to}T00:00:00.000Z`);
  for (const date = periodStart(from, groupBy); date <= last; ) {
    periods.push(toDay(date));
    if (groupBy === "month") {
      date.setUTCMonth(date.getUTCMonth() + 1);
    } else {
      date.setUTCDate(date.getUTCDate() + (groupBy === "week" ? 7 : 1));
    }
  }
  return periods;
}
