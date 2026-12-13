/**
 * Mobile number fields: only digits can be typed, at most 10.
 * A pasted "+91 98765-43210" or "098765 43210" is trimmed to the 10-digit number.
 * The server still validates with phoneSchema (src/core/validation.ts).
 */
export function cleanPhone(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.length > 10 && d.startsWith('91')) d = d.slice(2);
  if (d.length > 10 && d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
}

/** Spread onto a mobile number <input>: numeric keypad on phones, autofill-friendly. */
export const PHONE_INPUT = { type: 'tel', inputMode: 'numeric', pattern: '[0-9]{10}' } as const;

/** onChange helper for uncontrolled inputs: rewrites the value in place before anything reads it. */
export function sanitizePhoneEvent(e: { currentTarget: HTMLInputElement }) {
  const el = e.currentTarget;
  const clean = cleanPhone(el.value);
  if (clean !== el.value) el.value = clean;
}
