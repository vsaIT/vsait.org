import { ApiResponseType } from '@/types';

export const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    const message = `An error has occured: ${response.status}`;
    throw new Error(message);
  }
  const json = await response.json();
  return json;
};

export const postFetcher = async <T>(
  url: string,
  data: unknown
): Promise<T> => {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  const json = await response.json();
  if (!response.ok) {
    throw new Error(json.message);
  }
  return json;
};

export async function putFetcher<T>(url: string, data: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  const json: T = await response.json();
  if (!response.ok) {
    throw new Error((json as ApiResponseType).message);
  }
  return json;
}

export async function deleteFetcher(url: string): Promise<ApiResponseType> {
  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  const json: ApiResponseType = await response.json();
  if (!response.ok) {
    throw new Error(json.message);
  }
  return json;
}

// For user-typed text placed inside HTML.
export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  return String(error);
};

const MEMBERSHIP_YEAR_START_MONTH = 8;

export const getMembershipYear = () => {
  const [year, month] = getOsloDateString(new Date()).split('-').map(Number);
  return month < MEMBERSHIP_YEAR_START_MONTH ? year - 1 : year;
};

const MONTH = [
  'jan.',
  'feb.',
  'mar.',
  'apr.',
  'mai',
  'jun.',
  'jul.',
  'aug.',
  'sep.',
  'okt.',
  'nov.',
  'des.',
];

export const getLocaleDatetimeString = (cdate: Date) => {
  const date = new Date(cdate);
  return `${String(date.getDate()).padStart(2, '0')}. ${
    MONTH[date.getMonth()]
  } ${date.getFullYear()}, ${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes()
  ).padStart(2, '0')}`;
};

export const normalize = (value: string) => {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
};
export const getLocaleDateString = (cdate: Date) => {
  const date = new Date(cdate);
  return `${String(date.getDate()).padStart(2, '0')}. ${
    MONTH[date.getMonth()]
  } ${date.getFullYear()}`;
};

export const getLocaleTimeString = (cdate: Date) => {
  const date = new Date(cdate);
  return `${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes()
  ).padStart(2, '0')}`;
};

export function exclude<T>(obj: T | null, keys: string[]) {
  if (!obj) return null;
  return Object.fromEntries(
    Object.entries(obj).filter(([key]) => !keys.includes(key))
  );
}

/**
 * Converts an ISO datetime string to a 'YYYY-MM-DDTHH:MM' string
 * in the 'Europe/Oslo' timezone.
 * @param {Date} date - The input ISO datetime string (e.g., '2018-06-12T17:30:00.000Z').
 * @returns {string} The formatted datetime string (e.g., '2018-06-12T19:30').
 */
export function isoToOsloTimestring(date: Date) {
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23', // Use 24-hour format
    timeZone: 'Europe/Oslo',
  };

  // Use a Norwegian locale ('no-NO') for ISO-like date order (dd.mm.yyyy)
  // The goal is an ISO-like output, so we need to process the locale-specific parts
  const formattedString = new Intl.DateTimeFormat('sv-SE', options).format(
    date
  );

  // The 'sv-SE' (Swedish) locale is used as it produces a format close to
  // 'YYYY-MM-DD HH:MM', which we can then easily adapt.
  // Example: '2018-06-12 19:30' -> '2018-06-12T19:30'
  return formattedString.replace(' ', 'T');
}

export function getOsloDateString(date: Date | string) {
  return isoToOsloTimestring(new Date(date)).split('T')[0];
}

// True while an event is ongoing
export function isEventOngoing(
  startTime: Date | string,
  endTime: Date | string,
  now: Date = new Date()
) {
  return new Date(startTime) <= now && new Date(endTime) > now;
}

export function isEventDay(
  startTime: Date | string,
  endTime: Date | string,
  now: Date = new Date()
) {
  // 'YYYY-MM-DD' strings sort chronologically, so they can be compared directly
  const today = getOsloDateString(now);
  return (
    today >= getOsloDateString(startTime) && today <= getOsloDateString(endTime)
  );
}

const osloPartsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Oslo',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

// Returns Oslo's UTC offset (in ms) at the given instant: +1h in winter (CET), +2h in summer (CEST).
function getOsloOffsetMs(date: Date) {
  const parts = osloPartsFormatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  const osloWallClockAsUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second')
  );
  return osloWallClockAsUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * Converts a datetime string from the 'Europe/Oslo' timezone to a UTC ISO string.
 * Handles daylight saving time, so the offset is +01:00 in winter and +02:00 in summer.
 * @param osloTimeString - A datetime string in the format 'YYYY-MM-DDTHH:MM' representing time in the 'Europe/Oslo' timezone.
 * @returns The corresponding UTC ISO string.
 */
export function osloTimeStringToUtcIso(osloTimeString: string) {
  const [datePart, timePart = '00:00'] = osloTimeString.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  if (Number.isNaN(wallClockAsUtc)) {
    throw new RangeError(`Invalid Oslo datetime string: ${osloTimeString}`);
  }

  // First guess using the offset at the wall-clock time, then re-check with the offset at the resulting instant so dates around DST switches come out right.
  let utcMs = wallClockAsUtc - getOsloOffsetMs(new Date(wallClockAsUtc));
  utcMs = wallClockAsUtc - getOsloOffsetMs(new Date(utcMs));
  return new Date(utcMs).toISOString();
}
