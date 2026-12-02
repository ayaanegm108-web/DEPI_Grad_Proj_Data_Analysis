import React from 'react';

interface ChatMarkdownProps {
  text: string;
}

function renderInlineBold(line: string, keyPrefix: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

export const ChatMarkdown: React.FC<ChatMarkdownProps> = ({ text }) => {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: Array<{ ordered: boolean; content: string }> = [];
  let blockIdx = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const Tag = isOrdered ? 'ol' : 'ul';
    const currentItems = listItems;
    const key = `list-${blockIdx++}`;
    blocks.push(
      <Tag
        key={key}
        className={`space-y-1 ps-4 ${
          isOrdered ? 'list-decimal' : 'list-disc'
        }`}
      >
        {currentItems.map((item, idx) => (
          <li key={`${key}-li-${idx}`} className="leading-relaxed">
            {renderInlineBold(item.content, `${key}-li-${idx}`)}
          </li>
        ))}
      </Tag>
    );
    listItems = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      continue;
    }

    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      flushList();
      const key = `h-${blockIdx++}`;
      const cleanHeading = headingMatch[1].replace(/^\*\*(.+)\*\*$/, '$1');
      blocks.push(
        <div
          key={key}
          className="font-bold text-[#0F172A] dark:text-white pt-1.5 first:pt-0"
        >
          {renderInlineBold(cleanHeading, key)}
        </div>
      );
      continue;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      if (listItems.length > 0 && listItems[0].ordered) {
        flushList();
      }
      listItems.push({ ordered: false, content: bulletMatch[1] });
      continue;
    }

    const orderedMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (orderedMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) {
        flushList();
      }
      listItems.push({ ordered: true, content: orderedMatch[1] });
      continue;
    }

    flushList();
    const key = `p-${blockIdx++}`;
    blocks.push(
      <p key={key} className="leading-relaxed">
        {renderInlineBold(trimmed, key)}
      </p>
    );
  }

  flushList();

  return <div className="space-y-2">{blocks}</div>;
};
