const fullNumberFormatter = new Intl.NumberFormat('pl-PL', {
  maximumFractionDigits: 4,
});

const oneDecimalFormatter = new Intl.NumberFormat('pl-PL', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const twoDecimalFormatter = new Intl.NumberFormat('pl-PL', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactAxisFormatter = new Intl.NumberFormat('pl-PL', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const standardAxisFormatter = new Intl.NumberFormat('pl-PL', {
  maximumFractionDigits: 2,
});

export function formatNumericValue(value: number): string {
  return fullNumberFormatter.format(value);
}

export function formatOneDecimal(value: number): string {
  return oneDecimalFormatter.format(value);
}

export function formatTwoDecimals(value: number): string {
  return twoDecimalFormatter.format(value);
}

export function formatSignedPP(value: number | null): string {
  if (value === null) {
    return 'Brak danych r/r';
  }
  if (Math.abs(value) < 0.005) {
    return '0,0 pp';
  }
  const absFormatted = oneDecimalFormatter.format(Math.abs(value));
  return value > 0 ? `+${absFormatted} pp` : `−${absFormatted} pp`;
}

export function formatValueWithUnit(value: number | null, unit: string): string {
  if (value === null) {
    return 'Brak danych';
  }
  const formatted = formatNumericValue(value);
  return unit ? `${formatted} ${unit}` : formatted;
}

export function formatAxisTick(value: number): string {
  if (!Number.isFinite(value)) {
    return '';
  }
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return compactAxisFormatter.format(value);
  }
  if (abs > 0 && abs < 0.01) {
    return value.toExponential(1).replace('.', ',');
  }
  return standardAxisFormatter.format(value);
}

export function pluralizePolish(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  const abs = Math.abs(count);
  const mod10 = abs % 10;
  const mod100 = abs % 100;

  if (abs === 1) {
    return `${count} ${one}`;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} ${few}`;
  }
  return `${count} ${many}`;
}

export function formatYearSpan(fromYear: number, toYear: number): string {
  return fromYear === toYear ? String(fromYear) : `${fromYear}–${toYear}`;
}

/**
 * Formats Eurostat JSON-stat `updated` timestamp (e.g. "2026-12-01T11:00:00+0100")
 * into readable Polish date/time without fragile Date timezone shifts when possible.
 */
export function formatEurostatUpdated(raw: string | null): string {
  if (!raw) {
    return 'brak daty';
  }
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(raw.trim());
  if (isoMatch) {
    const [, year, month, day, hour, minute] = isoMatch;
    if (hour && minute) {
      return `${day}.${month}.${year}, ${hour}:${minute}`;
    }
    return `${day}.${month}.${year}`;
  }
  return raw;
}
