/**
 * Format emission values for clean UI display without altering underlying precision.
 * Small non-zero numbers automatically expand decimals so they never display misleadingly as 0.
 */
export const formatEmission = (value: number | null | undefined, defaultDecimals = 2): string => {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  if (value === 0) return (0).toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: defaultDecimals });

  const abs = Math.abs(value);
  if (abs < 0.0001) {
    return value.toLocaleString('vi-VN', { maximumFractionDigits: 6 });
  }
  if (abs < 0.01 && defaultDecimals < 4) {
    return value.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  }
  return value.toLocaleString('vi-VN', {
    minimumFractionDigits: defaultDecimals,
    maximumFractionDigits: defaultDecimals,
  });
};

/**
 * Format exact value for tooltips / hover inspection.
 */
export const formatExact = (value: number | null | undefined): string => {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  if (value !== 0 && Math.abs(value) < 1e-12) {
    return value.toExponential(4);
  }
  return value.toLocaleString('vi-VN', { maximumFractionDigits: 12 });
};

/**
 * Format intensity values (tCO2e / m2, product, revenue) while preserving small non-zero numbers.
 */
export const formatIntensity = (value: number | null | undefined): string => {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs < 1e-12) return value.toExponential(4);
  if (abs < 0.001) return value.toLocaleString('vi-VN', { maximumFractionDigits: 6 });
  if (abs < 1) return value.toLocaleString('vi-VN', { maximumFractionDigits: 4 });
  return value.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
};

/**
 * Format percentage cleanly (1 decimal place).
 */
export const formatPercent = (value: number | null | undefined): string => {
  if (value === null || value === undefined || !Number.isFinite(value)) return '0%';
  return `${value.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 1 })}%`;
};

/**
 * Format general numeric quantity (kWh, liters, m2, etc.).
 */
export const formatQuantity = (value: number | null | undefined, maxDecimals = 2): string => {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toLocaleString('vi-VN', { maximumFractionDigits: maxDecimals });
};

/**
 * Format emission factor (EF) for clean technical display (max 6 decimals, no floating-point noise).
 * Preserves raw numeric precision in underlying state/calculations.
 */
export const formatEmissionFactor = (
  value: number | null | undefined,
  maxDecimals = 6
): string => {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs < Math.pow(10, -maxDecimals)) {
    return Number(value.toPrecision(4)).toString();
  }
  return Number(value.toFixed(maxDecimals)).toString();
};

/**
 * Format UTC ISO datetime explicitly in Vietnam timezone (Asia/Ho_Chi_Minh, UTC+7)
 * as dd/MM/yyyy HH:mm to match Excel Audit Trail exports.
 */
export const formatVietnamDateTime = (isoValue: string | null | undefined): string => {
  if (!isoValue) return '—';
  const normalized = /[zZ]|[+-]\d{2}:?\d{2}$/.test(isoValue) ? isoValue : `${isoValue}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return '—';

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')}`;
};

/**
 * Strip display-only "(Demo)" / "(DEMO)" / "- Demo" suffix from reporting period labels
 * without altering underlying database records or business identifiers (invoice codes, etc.).
 */
export const formatPeriodLabel = (label: string | null | undefined): string => {
  if (!label) return '—';
  const cleaned = label
    .replace(/\s*\(\s*demo\s*\)\s*/gi, ' ')
    .replace(/\s*[-–—]\s*demo\s*$/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || label.trim();
};
