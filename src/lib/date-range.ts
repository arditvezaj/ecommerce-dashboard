/** Days as the date inputs give them (YYYY-MM-DD); empty = open. */
export type DateRange = { from: string; to: string };

const localMidnight = (day: string, addDays = 0) => {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date + addDays);
};

/** Both days included, in the user's time zone. The API takes the end as exclusive. */
export function dateRangeToIso({ from, to }: DateRange): { from?: string; to?: string } {
  return {
    from: from ? localMidnight(from).toISOString() : undefined,
    to: to ? localMidnight(to, 1).toISOString() : undefined,
  };
}

/** A local day as the date inputs want it. */
export function toDateInput(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
