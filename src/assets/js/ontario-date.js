/** Calendar dates for Peterborough, not the visitor’s clock zone. */

export function torontoToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const pick = (type) => parts.find((part) => part.type === type)?.value ?? "";
  const year = pick("year");
  const month = pick("month").padStart(2, "0");
  const day = pick("day").padStart(2, "0");
  if (!year || month.length !== 2 || day.length !== 2) return "";
  return `${year}-${month}-${day}`;
}

export function isoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? "").trim());
  if (!match) return "";
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return "";
  return `${match[1]}-${match[2]}-${match[3]}`;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parts(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month, day, label: `${MONTHS[month - 1]} ${day}, ${year}` };
}

/** One day, or the first day through the last day. */
export function formatWhen(start, end) {
  if (!start) return "";
  const last = end && end !== start ? end : "";
  const from = parts(start);
  if (!last) return from.label;
  const to = parts(last);
  if (from.year === to.year && from.month === to.month) {
    return `${MONTHS[from.month - 1]} ${from.day}–${to.day}, ${from.year}`;
  }
  if (from.year === to.year) {
    return `${MONTHS[from.month - 1]} ${from.day} – ${MONTHS[to.month - 1]} ${to.day}, ${from.year}`;
  }
  return `${from.label} – ${to.label}`;
}

/** Still upcoming on the last day itself. */
export function isUpcoming(end, today) {
  return Boolean(end && today && end >= today);
}
