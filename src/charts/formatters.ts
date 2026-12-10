const fullNumberFormatter = new Intl.NumberFormat('pl-PL', {
  maximumFractionDigits: 4,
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
