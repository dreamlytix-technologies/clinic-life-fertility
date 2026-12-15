/** Random ids, references and link tokens. Uses Web Crypto, so it runs in the browser and in the tests. */
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export const randomBytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));
export const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** Like crypto.randomUUID(), but also works on plain http addresses (e.g. a phone on the same Wi-Fi). */
export function randomId() {
  const b = randomBytes(16);
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = toHex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Human-friendly booking ID: PREFIX-YYMMDD-XXXXX (no I/L/O/U to avoid misreading over the phone). */
export function generateReference(prefix: string, dateISO: string) {
  const suffix = Array.from(randomBytes(5), (b) => CROCKFORD[b % CROCKFORD.length]).join('');
  return `${prefix}-${dateISO.slice(2).replaceAll('-', '')}-${suffix}`;
}

/** Token in the confirmation link. */
export const generateAccessToken = () => toHex(randomBytes(24));
