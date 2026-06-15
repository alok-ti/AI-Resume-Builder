/**
 * Safe JSON response parser for AI Career Coach.
 */

/**
 * Parses a string response from Gemini, handling potential JSON parsing issues,
 * markdown wrapping, and recovering malformed JSON text when possible.
 */
export function safeParseGeminiResponse<T>(text: string, fallback: T): T {
  if (!text) return fallback;

  // 1. Clean markdown code blocks
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```json\s*/i, '');
  cleaned = cleaned.replace(/^```\s*/i, '');
  cleaned = cleaned.replace(/```$/, '');
  cleaned = cleaned.trim();

  // 2. Direct parse attempt
  try {
    return JSON.parse(cleaned) as T;
  } catch (err) {
    console.warn('Direct JSON parse failed. Attempting structural recovery...', err);
  }

  // 3. Fallback: Search for first '{' and last '}' to strip surrounding conversational text
  try {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      const braceWrapped = cleaned.substring(firstBrace, lastBrace + 1);
      return JSON.parse(braceWrapped) as T;
    }
  } catch (err) {
    console.error('Structural brace-wrapped JSON recovery failed:', err);
  }

  // 4. Fallback: Search for array patterns if target is questions or arrays
  try {
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
      const bracketWrapped = cleaned.substring(firstBracket, lastBracket + 1);
      return JSON.parse(bracketWrapped) as T;
    }
  } catch (err) {
    console.error('Structural bracket-wrapped array recovery failed:', err);
  }

  return fallback;
}
