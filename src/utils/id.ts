/**
 * Generates a unique-enough ID for locally stored records, e.g. "mfx3k2a9-7h2kq9xz".
 *
 * Time prefix (base36 ms) + random suffix. This is not cryptographically
 * secure, and doesn't need to be: IDs only have to be unique on one device.
 * If data ever syncs to a server, switch to UUIDs (e.g. expo-crypto's
 * randomUUID) and let the server be the authority.
 */
export function createId(now: number = Date.now()): string {
  const time = now.toString(36);
  const random = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `${time}-${random}`;
}
