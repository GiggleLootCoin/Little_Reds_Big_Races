/**
 * Cryptographically fair random utilities for unbiased winner selection
 * and lane shuffling. Uses crypto.getRandomValues with rejection sampling.
 */

export function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const maxUint32 = 0xffffffff;
  const limit = maxUint32 - ((maxUint32 + 1) % maxExclusive);
  const buf = new Uint32Array(1);

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    while (true) {
      crypto.getRandomValues(buf);
      const val = buf[0];
      if (val <= limit) {
        return val % maxExclusive;
      }
    }
  }

  return Math.floor(Math.random() * maxExclusive);
}

export function secureRandomFloat(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
}

export function secureShuffle<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function generateDrawCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += alphabet[secureRandomInt(alphabet.length)];
  }
  return out;
}

/**
 * Cleanly parses pasted or typed multi-name text (newlines, commas, semicolons, tabs).
 */
export function parseNamesInput(raw: string, avoidDuplicates: boolean): string[] {
  const tokens = raw
    .split(/[\r\n,;\t]+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length > 0)
    .map((s) => s.slice(0, 28));

  if (!avoidDuplicates) return tokens;

  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of tokens) {
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(name);
    }
  }
  return out;
}

export function dedupeNames(names: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of names) {
    const clean = raw.replace(/\s+/g, ' ').trim().slice(0, 28);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}
