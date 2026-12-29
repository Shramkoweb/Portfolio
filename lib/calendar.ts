interface CalendarDuration {
  years: number;
  months: number;
  days: number;
}

function daysInUTCMonth(year: number, monthIndex: number): number {
  const dayBeforeNextMonth = new Date(Date.UTC(year, monthIndex + 1, 0));
  return dayBeforeNextMonth.getUTCDate();
}

export function calendarDurationBetween(
  start: Date,
  end: Date,
): CalendarDuration {
  let years = end.getUTCFullYear() - start.getUTCFullYear();
  let months = end.getUTCMonth() - start.getUTCMonth();

  const anchorDay = Math.min(
    start.getUTCDate(),
    daysInUTCMonth(end.getUTCFullYear(), end.getUTCMonth()),
  );
  let days = end.getUTCDate() - anchorDay;

  if (days < 0) {
    months -= 1;
    const prevMonthDays = daysInUTCMonth(
      end.getUTCFullYear(),
      end.getUTCMonth() - 1,
    );
    days =
      end.getUTCDate() +
      prevMonthDays -
      Math.min(start.getUTCDate(), prevMonthDays);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return { years, months, days };
}
