/**
 * Escapes regex metacharacters so user-supplied strings can be safely
 * embedded in MongoDB `$regex` queries without unintended patterns or errors.
 */
export const escapeRegex = (input: string): string =>
  input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
