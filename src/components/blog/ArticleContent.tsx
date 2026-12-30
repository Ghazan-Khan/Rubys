import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Small, safe renderer for journal content.
 * Supported markup: "## Heading", "### Subheading", "- bullet" lines,
 * **bold** and [label](/internal-path) or [label](https://external-url).
 * Everything is rendered as React nodes; raw HTML in content is shown as text.
 */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    if (match[1] !== undefined) {
      const label = match[1];
      const href = match[2];
      const safeHref = /^(\/(?!\/)|https?:\/\/)/i.test(href) ? href : null;
      if (!safeHref) {
        nodes.push(label);
      } else if (/^https?:\/\//i.test(safeHref)) {
        nodes.push(
          <a
            key={`${keyPrefix}-link-${index}`}
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-ruby-700 underline underline-offset-2 hover:text-ruby-800"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(
          <Link
            key={`${keyPrefix}-link-${index}`}
            href={safeHref}
            className="font-medium text-ruby-700 underline underline-offset-2 hover:text-ruby-800"
          >
            {label}
          </Link>
        );
      }
    } else {
      nodes.push(<strong key={`${keyPrefix}-bold-${index}`}>{match[3]}</strong>);
    }
    lastIndex = pattern.lastIndex;
    index += 1;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

type Block =
  | { type: 'h2' | 'h3' | 'p'; text: string }
  | { type: 'ul'; items: string[] };

function parseBlocks(content: string): Block[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let bullets: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: 'p', text: paragraph.join(' ').trim() });
      paragraph = [];
    }
  };
  const flushBullets = () => {
    if (bullets.length > 0) {
      blocks.push({ type: 'ul', items: [...bullets] });
      bullets = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushBullets();
      continue;
    }
    if (line.startsWith('### ')) {
      flushParagraph();
      flushBullets();
      blocks.push({ type: 'h3', text: line.slice(4).trim() });
      continue;
    }
    if (line.startsWith('## ')) {
      flushParagraph();
      flushBullets();
      blocks.push({ type: 'h2', text: line.slice(3).trim() });
      continue;
    }
    if (line.startsWith('- ')) {
      flushParagraph();
      bullets.push(line.slice(2).trim());
      continue;
    }
    flushBullets();
    paragraph.push(line);
  }
  flushParagraph();
  flushBullets();
  return blocks;
}

export default function ArticleContent({ content }: { content: string }) {
  const blocks = parseBlocks(content);

  return (
    <div className="space-y-5 text-base leading-8 text-charcoal-700">
      {blocks.map((block, blockIndex) => {
        const key = `block-${blockIndex}`;
        if (block.type === 'h2') {
          return (
            <h2
              key={key}
              className="pt-3 font-editorial text-2xl font-semibold leading-snug text-ink"
            >
              {renderInline(block.text, key)}
            </h2>
          );
        }
        if (block.type === 'h3') {
          return (
            <h3 key={key} className="pt-2 text-lg font-bold text-ink">
              {renderInline(block.text, key)}
            </h3>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={key} className="list-disc space-y-2 pl-5 marker:text-ruby-500">
              {block.items.map((item, itemIndex) => (
                <li key={`${key}-item-${itemIndex}`}>{renderInline(item, `${key}-item-${itemIndex}`)}</li>
              ))}
            </ul>
          );
        }
        return <p key={key}>{renderInline(block.text, key)}</p>;
      })}
    </div>
  );
}
