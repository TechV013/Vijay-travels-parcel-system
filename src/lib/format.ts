const indiaDateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const indiaDateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const indiaIsoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const indiaShortDateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

/** Business dates are rendered in Asia/Kolkata, regardless of server region. */
export function formatIndiaDate(date: Date = new Date()): string {
  return indiaDateFormatter.format(date);
}

/** Formats a database `date` value (YYYY-MM-DD) as a full Indian date. */
export function formatIndiaDateOnly(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00+05:30`);

  return Number.isNaN(date.getTime())
    ? isoDate
    : indiaDateFormatter.format(date);
}

/** Formats a database `date` value (YYYY-MM-DD) as a compact Indian date. */
export function formatIndiaShortDateOnly(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00+05:30`);

  return Number.isNaN(date.getTime())
    ? isoDate
    : indiaShortDateFormatter.format(date);
}

/** Formats a timestamptz value in India Standard Time. */
export function formatIndiaDateTime(timestamp: string): string {
  const date = new Date(timestamp);

  return Number.isNaN(date.getTime())
    ? timestamp
    : indiaDateTimeFormatter.format(date);
}

/** Today's business date in Asia/Kolkata, shaped for `<input type="date">`. */
export function todayInIndia(): string {
  return indiaIsoDateFormatter.format(new Date());
}

/** Money is stored as numeric and displayed in INR with Indian grouping. */
export function formatInr(value: number): string {
  return inrFormatter.format(value);
}
