/**
 * Shared utility helper functions for AI Career Coach.
 */

/**
 * Clamps a numerical score to reside strictly within [min, max].
 */
export function scoreClamping(score: number, min = 0, max = 100): number {
  if (isNaN(score)) return min;
  return Math.min(Math.max(score, min), max);
}

/**
 * Normalizes a confidence rating to a standard 0-100 range.
 */
export function confidenceNormalization(conf: number): number {
  if (conf < 0) return 0;
  if (conf > 100) return 100;
  // If rating is single digit e.g. 1-10, scale it to 10-100
  if (conf > 0 && conf <= 10) return conf * 10;
  return scoreClamping(conf);
}

/**
 * Standardizes a date into a readable string or standard locale format.
 */
export function dateFormatting(date: Date | string | number): string {
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  } catch {
    return 'N/A';
  }
}

/**
 * Sanitizes input strings, removing trailing whitespaces and escaping dangerous HTML tags.
 */
export function stringSanitization(str: string): string {
  if (!str) return '';
  return str
    .trim()
    .replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, '')
    .replace(/<\/?[^>]+(>|$)/g, ''); // strip html tags for text-only requirements
}

/**
 * Filters and removes duplicate elements from a string array.
 */
export function removeDuplicateStrings(arr: readonly string[]): string[] {
  if (!Array.isArray(arr)) return [];
  const seen = new Set<string>();
  return arr
    .map(x => x?.trim())
    .filter(x => {
      if (!x) return false;
      const lower = x.toLowerCase();
      if (seen.has(lower)) return false;
      seen.add(lower);
      return true;
    });
}
