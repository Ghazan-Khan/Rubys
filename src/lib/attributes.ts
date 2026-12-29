/** Extract structured "Key: Value" fields from supplier product descriptions. */
export function parseProductAttributes(description: string | null | undefined): Record<string, string> {
  if (!description) return {};
  const result: Record<string, string> = {};
  const parts = description.split(/\s*[·•|]\s*/);
  for (const part of parts) {
    const colon = part.indexOf(':');
    if (colon > 0) {
      const key = part.slice(0, colon).trim();
      const value = part.slice(colon + 1).trim();
      if (key && value && value.length <= 80) result[key] = value;
    }
  }
  return result;
}
