// lib/survey/inputMasking.ts

export type MaskType = 'none' | 'currency' | 'nik' | 'phone' | 'pattern';

/**
 * Format string/number to Indonesian Rupiah (e.g. 1500000 -> "Rp 1.500.000")
 */
export function formatCurrency(val: string | number | undefined, prefix = 'Rp '): string {
  if (val === undefined || val === null || val === '') return '';
  const str = String(val);
  const digits = str.replace(/\D/g, '');
  if (!digits) return '';
  const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${prefix}${formatted}`;
}

/**
 * Strip non-digit characters from currency string
 */
export function unformatCurrency(val: string): string {
  return val.replace(/\D/g, '');
}

/**
 * Format string to Indonesian NIK KTP (16 digits: e.g. 320101-120595-0001)
 */
export function formatNik(val: string | number | undefined): string {
  if (!val) return '';
  const digits = String(val).replace(/\D/g, '').slice(0, 16);
  if (digits.length <= 6) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 6)}-${digits.slice(6)}`;
  return `${digits.slice(0, 6)}-${digits.slice(6, 12)}-${digits.slice(12)}`;
}

/**
 * Format string to Indonesian Phone Number (e.g. 081234567890 -> "0812-3456-7890" or "+62 812-3456-7890")
 */
export function formatPhone(val: string | number | undefined): string {
  if (!val) return '';
  const str = String(val).trim();
  const isPlus62 = str.startsWith('+62');
  const digits = str.replace(/\D/g, '');

  if (isPlus62 || str.startsWith('62')) {
    const nationalDigits = digits.startsWith('62') ? digits.slice(2) : digits;
    const limited = nationalDigits.slice(0, 13);
    if (limited.length <= 3) return `+62 ${limited}`;
    if (limited.length <= 7) return `+62 ${limited.slice(0, 3)}-${limited.slice(3)}`;
    return `+62 ${limited.slice(0, 3)}-${limited.slice(3, 7)}-${limited.slice(7)}`;
  }

  const limited = digits.slice(0, 13);
  if (limited.length <= 4) return limited;
  if (limited.length <= 8) return `${limited.slice(0, 4)}-${limited.slice(4)}`;
  return `${limited.slice(0, 4)}-${limited.slice(4, 8)}-${limited.slice(8)}`;
}

/**
 * Format custom pattern (9 = digit, A = alpha, * = any)
 */
export function formatCustomPattern(val: string | number | undefined, pattern: string): string {
  if (!val || !pattern) return String(val || '');
  const raw = String(val).replace(/[^a-zA-Z0-9]/g, '');
  let result = '';
  let rawIdx = 0;

  for (let i = 0; i < pattern.length && rawIdx < raw.length; i++) {
    const p = pattern[i];
    if (p === '9') {
      while (rawIdx < raw.length && !/\d/.test(raw[rawIdx])) rawIdx++;
      if (rawIdx < raw.length) result += raw[rawIdx++];
    } else if (p === 'A' || p === 'a') {
      while (rawIdx < raw.length && !/[a-zA-Z]/.test(raw[rawIdx])) rawIdx++;
      if (rawIdx < raw.length) result += raw[rawIdx++];
    } else if (p === '*') {
      result += raw[rawIdx++];
    } else {
      result += p;
    }
  }

  return result;
}

/**
 * Apply general masking based on maskType
 */
export function applyMask(
  val: string | number | undefined,
  maskType?: MaskType,
  pattern?: string,
  prefix = 'Rp '
): string {
  if (!maskType || maskType === 'none') return String(val ?? '');
  switch (maskType) {
    case 'currency':
      return formatCurrency(val, prefix);
    case 'nik':
      return formatNik(val);
    case 'phone':
      return formatPhone(val);
    case 'pattern':
      return formatCustomPattern(val, pattern || '');
    default:
      return String(val ?? '');
  }
}

/**
 * Strip mask to get stored/clean value if saveMaskedValue is false
 */
export function getCleanValue(
  maskedVal: string,
  maskType?: MaskType
): string {
  if (!maskType || maskType === 'none') return maskedVal;
  switch (maskType) {
    case 'currency':
    case 'nik':
      return maskedVal.replace(/\D/g, '');
    case 'phone':
      return maskedVal.replace(/[^\d+]/g, '');
    case 'pattern':
      return maskedVal.replace(/[^a-zA-Z0-9]/g, '');
    default:
      return maskedVal;
  }
}
