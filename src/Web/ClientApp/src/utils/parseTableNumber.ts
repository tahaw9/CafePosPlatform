const PERSIAN_DIGITS_OFFSET = 0x06f0; // ۰..۹
const ARABIC_DIGITS_OFFSET = 0x0660; // ٠..٩

function normalizeDigits(input: string): string {
  return input
    .replace(/[\u06F0-\u06F9]/g, (ch) =>
      String(ch.charCodeAt(0) - PERSIAN_DIGITS_OFFSET)
    )
    .replace(/[\u0660-\u0669]/g, (ch) =>
      String(ch.charCodeAt(0) - ARABIC_DIGITS_OFFSET)
    );
}

/**
 * Parses a raw table URL parameter into a positive integer (1–9999).
 * Trims whitespace, converts Persian/Arabic-Indic digits to Latin digits,
 * and returns null for any non-integer, zero, negative, or >4-digit input.
 */
export function parseTableNumber(raw: string | null | undefined): number | null {
  if (typeof raw !== 'string') {
    return null;
  }

  const normalized = normalizeDigits(raw.trim());

  if (!/^\d{1,4}$/.test(normalized)) {
    return null;
  }

  const parsed = Number.parseInt(normalized, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}
