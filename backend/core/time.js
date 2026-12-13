function isValidDate(value) {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

function parseDate(value, errorMessage) {
  const date = value instanceof Date ? value : new Date(value);
  if (!isValidDate(date)) {
    throw new Error(errorMessage);
  }
  return date;
}

export function utcNowIso() {
  return new Date().toISOString();
}

export function toUtcIso(value) {
  return parseDate(value, `Invalid date value: ${value}`).toISOString();
}

export function toPhtDisplay(utcValue, timeZone = "Asia/Manila") {
  const date = parseDate(utcValue, `Invalid date value: ${utcValue}`);
  return new Intl.DateTimeFormat("en-PH", {
    timeZone,
    dateStyle: "medium",
    timeStyle: "long",
  }).format(date);
}

export function hoursBetween(olderUtcValue, newerUtcValue = new Date()) {
  const message = "Invalid date for hoursBetween()";
  const older = parseDate(olderUtcValue, message);
  const newer = parseDate(newerUtcValue, message);
  return Math.max(0, (newer.getTime() - older.getTime()) / (1000 * 60 * 60));
}
