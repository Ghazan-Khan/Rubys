/**
 * Splits a supplier product description into clean display parts:
 * prose paragraphs, highlight bullets, structured specs (Key: Value) and notes.
 * Nothing is invented — every part comes from the stored description text.
 */
export interface ProductContent {
  paragraphs: string[];
  highlights: string[];
  specs: Array<{ label: string; value: string }>;
  note: string | null;
  howToUse: string[];
}

const SPEC_KEYS = new Set([
  'material',
  'color',
  'colour',
  'fabric',
  'available sizes',
  'size',
  'product type',
  'power source',
  'base metal',
  'stone',
  'pattern',
  'style',
  'volume',
  'package includes',
  'package',
  'gender',
  'product feature',
  'product code',
  'sku',
  'brand',
  'dimensions',
  'weight',
  'capacity',
  'battery',
]);

function isSpecSegment(segment: string): boolean {
  const colon = segment.indexOf(':');
  if (colon <= 0 || colon > 40) return false;
  const key = segment.slice(0, colon).trim().toLowerCase();
  const value = segment.slice(colon + 1).trim();
  return Boolean(value) && value.length <= 160 && SPEC_KEYS.has(key);
}

function titleCase(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function parseProductContent(description: string | null | undefined): ProductContent {
  const paragraphs: string[] = [];
  const highlights: string[] = [];
  const specMap = new Map<string, string>();
  const howToUse: string[] = [];
  let note: string | null = null;

  if (!description) return { paragraphs, highlights, specs: [], note, howToUse };

  const blocks = description
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    // A block made mostly of "· Key: Value · ..." segments is a spec line.
    const segments = block.split(/\s*[·•|]\s*/).map((s) => s.trim()).filter(Boolean);
    if (segments.length > 1 && segments.filter(isSpecSegment).length >= Math.ceil(segments.length / 2)) {
      for (const segment of segments) {
        if (/^note\s*:/i.test(segment)) {
          note = segment.replace(/^note\s*:\s*/i, '').trim();
          continue;
        }
        if (!isSpecSegment(segment)) continue;
        const colon = segment.indexOf(':');
        const label = titleCase(segment.slice(0, colon));
        const value = segment.slice(colon + 1).trim();
        if (label && value && !specMap.has(label)) specMap.set(label, value);
      }
      continue;
    }

    // Only keep usage instructions that the supplier text really contains.
    const usageMatch = block.match(/^(how to use|directions for use|directions|usage|how to apply)\s*:?\s*([\s\S]+)$/i);
    if (usageMatch && /\n/.test(block)) {
      const steps = usageMatch[2]
        .split('\n')
        .map((line) => line.replace(/^[-•*\d.]+\s*/, '').trim())
        .filter(Boolean);
      if (steps.length > 0) {
        howToUse.push(...steps);
        continue;
      }
    }

    for (const line of lines) {
      if (/^note\s*:/i.test(line)) {
        note = line.replace(/^note\s*:\s*/i, '').trim();
        continue;
      }
      if (/^[-•*]\s+/.test(line)) {
        const item = line.replace(/^[-•*]\s+/, '').trim();
        if (item) highlights.push(item);
        continue;
      }
      paragraphs.push(line);
    }
  }

  return {
    paragraphs,
    highlights,
    specs: [...specMap.entries()].map(([label, value]) => ({ label, value })),
    note,
    howToUse,
  };
}
