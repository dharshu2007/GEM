import { useState, type ReactNode } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { isSafeHttpUrl } from '../shared/shortcuts.ts';

interface CodeBlockProps {
  language: string;
  code: string;
}

function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-2">
        <span className="font-mono text-xs text-slate-400">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-slate-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  // Matches **bold**, `code`, [label](url), *italic*, bare https URLs
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*[^*\n]+\*|https?:\/\/[^\s)<>]+)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key} className="font-semibold text-slate-900 dark:text-slate-50">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={key}
          className="rounded bg-slate-200/75 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[0.86em] text-slate-900 dark:text-blue-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      if (linkMatch && isSafeHttpUrl(linkMatch[2])) {
        tokens.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-baseline gap-1 font-medium text-blue-600 dark:text-blue-400 underline decoration-blue-500/40 underline-offset-2 hover:decoration-blue-500"
          >
            {linkMatch[1]}
            <ExternalLink className="h-3 w-3 shrink-0 self-center" />
          </a>
        );
      } else {
        tokens.push(token);
      }
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (isSafeHttpUrl(token)) {
      tokens.push(
        <a
          key={key}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-medium text-blue-600 dark:text-blue-400 underline decoration-blue-500/40 underline-offset-2 hover:decoration-blue-500"
        >
          {token}
        </a>
      );
    } else {
      tokens.push(token);
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

interface MarkdownContentProps {
  content: string;
}

export function MarkdownContent({ content }: MarkdownContentProps) {
  const blocks: ReactNode[] = [];
  const fenceSplit = content.split(/```(\w*)\n?([\s\S]*?)```/g);

  for (let i = 0; i < fenceSplit.length; i++) {
    if (i % 3 === 1) {
      const lang = fenceSplit[i] || '';
      const code = (fenceSplit[i + 1] ?? '').replace(/\n$/, '');
      blocks.push(<CodeBlock key={`code-${i}`} language={lang} code={code} />);
      i++; // skip code segment
      continue;
    }

    const segment = fenceSplit[i];
    if (!segment || !segment.trim()) continue;

    const lines = segment.split('\n');
    let j = 0;
    while (j < lines.length) {
      const line = lines[j];
      const trimmed = line.trim();

      if (!trimmed) {
        j++;
        continue;
      }

      // Headings
      const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2];
        const cls =
          level === 1
            ? 'mt-5 mb-2 font-display text-xl font-semibold text-slate-900 dark:text-white'
            : level === 2
              ? 'mt-5 mb-2 font-display text-lg font-semibold text-slate-900 dark:text-white'
              : 'mt-4 mb-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100';
        blocks.push(
          <h3 key={`h-${i}-${j}`} className={cls}>
            {renderInline(text, `h-${i}-${j}`)}
          </h3>
        );
        j++;
        continue;
      }

      // Horizontal rule
      if (/^---+$/.test(trimmed)) {
        blocks.push(<hr key={`hr-${i}-${j}`} className="my-4 border-slate-200 dark:border-slate-800" />);
        j++;
        continue;
      }

      // Simple Markdown table
      if (trimmed.includes('|') && j + 1 < lines.length && /^\|?[\s:|-]+\|[\s:|-]+\|?$/.test(lines[j + 1].trim())) {
        const parseRow = (row: string) =>
          row
            .trim()
            .replace(/^\||\|$/g, '')
            .split('|')
            .map((cell) => cell.trim());

        const headers = parseRow(trimmed);
        j += 2;
        const rows: string[][] = [];
        while (j < lines.length && lines[j].trim().includes('|')) {
          rows.push(parseRow(lines[j]));
          j++;
        }

        blocks.push(
          <div
            key={`tbl-${i}-${j}`}
            className="my-4 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800"
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100/80 dark:bg-slate-900/70">
                <tr>
                  {headers.map((head, hi) => (
                    <th
                      key={hi}
                      className="border-b border-slate-200 dark:border-slate-800 px-3.5 py-2 font-medium text-slate-700 dark:text-slate-300"
                    >
                      {renderInline(head, `th-${i}-${j}-${hi}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {rows.map((row, ri) => (
                  <tr key={ri} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                    {row.map((cell, ci) => (
                      <td
                        key={ci}
                        className="px-3.5 py-2 text-slate-700 dark:text-slate-300 tabular-nums"
                      >
                        {renderInline(cell, `td-${i}-${j}-${ri}-${ci}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      // Blockquote (subtle surface without thick left bar)
      if (trimmed.startsWith('>')) {
        const quoteLines: string[] = [];
        while (j < lines.length && lines[j].trim().startsWith('>')) {
          quoteLines.push(lines[j].trim().replace(/^>\s?/, ''));
          j++;
        }
        blocks.push(
          <blockquote
            key={`bq-${i}-${j}`}
            className="my-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/50 px-4 py-3 text-sm text-slate-700 dark:text-slate-300"
          >
            {renderInline(quoteLines.join(' '), `bq-${i}-${j}`)}
          </blockquote>
        );
        continue;
      }

      // Unordered list
      if (/^[-*•]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (j < lines.length && /^[-*•]\s+/.test(lines[j].trim())) {
          items.push(lines[j].trim().replace(/^[-*•]\s+/, ''));
          j++;
        }
        blocks.push(
          <ul key={`ul-${i}-${j}`} className="my-2.5 space-y-1.5 pl-5 list-disc marker:text-slate-400 dark:marker:text-slate-500">
            {items.map((item, li) => (
              <li key={li} className="leading-relaxed text-slate-800 dark:text-slate-200">
                {renderInline(item, `ul-${i}-${j}-${li}`)}
              </li>
            ))}
          </ul>
        );
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (j < lines.length && /^\d+\.\s+/.test(lines[j].trim())) {
          items.push(lines[j].trim().replace(/^\d+\.\s+/, ''));
          j++;
        }
        blocks.push(
          <ol key={`ol-${i}-${j}`} className="my-2.5 space-y-1.5 pl-5 list-decimal marker:text-slate-400 dark:marker:text-slate-500 marker:font-mono marker:text-xs">
            {items.map((item, li) => (
              <li key={li} className="leading-relaxed text-slate-800 dark:text-slate-200">
                {renderInline(item, `ol-${i}-${j}-${li}`)}
              </li>
            ))}
          </ol>
        );
        continue;
      }

      // Regular paragraph
      const paraLines: string[] = [trimmed];
      j++;
      while (
        j < lines.length &&
        lines[j].trim() &&
        !/^(#{1,4}\s+|[-*•]\s+|\d+\.\s+|>\s?|---+$)/.test(lines[j].trim()) &&
        !lines[j].trim().includes('|')
      ) {
        paraLines.push(lines[j].trim());
        j++;
      }

      blocks.push(
        <p key={`p-${i}-${j}`} className="my-2 leading-[1.65] text-slate-800 dark:text-slate-200">
          {renderInline(paraLines.join(' '), `p-${i}-${j}`)}
        </p>
      );
    }
  }

  return <div className="text-[15px] max-w-[72ch] break-words">{blocks}</div>;
}
