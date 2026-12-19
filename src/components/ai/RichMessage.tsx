import React, { useMemo, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { Check, Copy } from 'lucide-react';

interface RichMessageProps {
  content: string;
  streaming?: boolean;
}

const CODE_KEYWORDS = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'switch',
  'case', 'break', 'continue', 'class', 'extends', 'new', 'this', 'super', 'import', 'export',
  'from', 'default', 'async', 'await', 'try', 'catch', 'finally', 'throw', 'type', 'interface',
  'enum', 'def', 'elif', 'lambda', 'pass', 'with', 'as', 'in', 'not', 'and', 'or', 'True',
  'False', 'None', 'true', 'false', 'null', 'undefined', 'void', 'int', 'float', 'double',
  'char', 'bool', 'string', 'number', 'boolean', 'public', 'private', 'static', 'print',
  'console', 'Math', 'SELECT', 'FROM', 'WHERE', 'INSERT', 'UPDATE', 'DELETE', 'JOIN',
]);

function renderKatexMath(tex: string, displayMode: boolean): React.ReactNode {
  try {
    const html = katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      output: 'html',
    });
    return (
      <span
        className={
          displayMode
            ? 'my-3 block overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] px-4 py-3 text-center text-[15px]'
            : 'inline-block align-middle mx-0.5'
        }
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  } catch {
    return (
      <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--text-primary)]">
        {tex}
      </code>
    );
  }
}

function highlightCodeLine(line: string, lineKey: string): React.ReactNode {
  const tokens: React.ReactNode[] = [];
  // Simple safe single-pass tokenizer for comments, strings, numbers, identifiers
  const regex = /(\/\/.*$|#.*$|`[^`]*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/gm;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(line.slice(lastIndex, match.index));
    }
    const tok = match[0];
    const key = `${lineKey}-${idx++}`;
    if (tok.startsWith('//') || tok.startsWith('#')) {
      tokens.push(
        <span key={key} className="text-zinc-500 italic">
          {tok}
        </span>
      );
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) {
      tokens.push(
        <span key={key} className="text-emerald-400">
          {tok}
        </span>
      );
    } else if (/^\d/.test(tok)) {
      tokens.push(
        <span key={key} className="text-amber-300">
          {tok}
        </span>
      );
    } else if (CODE_KEYWORDS.has(tok)) {
      tokens.push(
        <span key={key} className="text-sky-300 font-medium">
          {tok}
        </span>
      );
    } else {
      tokens.push(tok);
    }
    lastIndex = match.index + tok.length;
  }

  if (lastIndex < line.length) {
    tokens.push(line.slice(lastIndex));
  }
  return tokens;
}

const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard denial
    }
  };

  const lines = code.replace(/\n$/, '').split('\n');

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#0c0c0e] text-[#f4f4f5] shadow-sm ss-keep-light">
      <div className="flex items-center justify-between border-b border-white/10 bg-[#141418] px-3.5 py-2 text-[11px]">
        <span className="font-mono uppercase tracking-[0.08em] text-zinc-400">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium text-zinc-300 hover:bg-white/10 hover:text-white transition-colors"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? 'Copied' : 'Copy code'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[12.5px] leading-[1.65] tabular-nums">
        <code>
          {lines.map((line, i) => (
            <div key={i} className="table-row">
              <span className="table-cell select-none pr-4 text-right text-zinc-600 text-[11px]">
                {i + 1}
              </span>
              <span className="table-cell whitespace-pre">{highlightCodeLine(line, `l${i}`)}</span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
};

function sanitizeHref(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {
    return null;
  }
  return null;
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches: inline math $...$, inline code `...`, bold **...**, italic *...*, strike ~~...~~, links [text](url)
  const pattern = /(\$[^$\n]+\$|`[^`\n]+`|\*\*[^*\n]+\*\*|~~[^~\n]+~~|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${i++}`;

    if (token.startsWith('$') && token.endsWith('$') && token.length > 2) {
      const inner = token.slice(1, -1).trim();
      // Heuristic: skip plain currency like "$50" if followed by nothing else or pure digits with no LaTeX
      if (/^\d[\d.,]*$/.test(inner)) {
        nodes.push(token);
      } else {
        nodes.push(<React.Fragment key={key}>{renderKatexMath(inner, false)}</React.Fragment>);
      }
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--text-primary)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold text-[var(--text-primary)]">
          {renderInline(token.slice(2, -2), `${key}b`)}
        </strong>
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      nodes.push(
        <del key={key} className="text-[var(--text-muted)] line-through">
          {token.slice(2, -2)}
        </del>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const safeUrl = sanitizeHref(linkMatch[2]);
        if (safeUrl) {
          nodes.push(
            <a
              key={key}
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[var(--border-strong)] underline-offset-2 text-[var(--text-primary)] hover:decoration-[var(--accent-primary)]"
            >
              {linkMatch[1]}
            </a>
          );
        } else {
          nodes.push(linkMatch[1]);
        }
      } else {
        nodes.push(token);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

type Block =
  | { type: 'code'; lang: string; content: string }
  | { type: 'math'; content: string }
  | { type: 'heading'; level: number; text: string }
  | { type: 'hr' }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'paragraph'; text: string };

function parseMarkdownBlocks(raw: string): Block[] {
  const normalized = raw.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fence = line.match(/^```([A-Za-z0-9_+-]*)\s*$/);
    if (fence) {
      const lang = fence[1] || '';
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        buf.push(lines[i++]);
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, content: buf.join('\n') });
      continue;
    }

    // Display math block $$ ... $$
    if (line.trim().startsWith('$$')) {
      const trimmed = line.trim();
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        blocks.push({ type: 'math', content: trimmed.slice(2, -2).trim() });
        i++;
        continue;
      }
      const buf: string[] = [];
      const afterStart = trimmed.slice(2);
      if (afterStart) buf.push(afterStart);
      i++;
      while (i < lines.length && !lines[i].trim().includes('$$')) {
        buf.push(lines[i++]);
      }
      if (i < lines.length) {
        const endPart = lines[i].replace(/\$\$.*$/, '');
        if (endPart.trim()) buf.push(endPart);
        i++;
      }
      blocks.push({ type: 'math', content: buf.join('\n').trim() });
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim())) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Headings
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].trim() });
      i++;
      continue;
    }

    // Table (header row + separator row)
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:|-]+\|[\s:|-]+\|?\s*$/.test(lines[i + 1])
    ) {
      const splitRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(splitRow(lines[i++]));
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', lines: qLines });
      continue;
    }

    // Unordered list
    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (absorb contiguous normal lines)
    const pLines: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^```/.test(lines[i]) &&
      !lines[i].trim().startsWith('$$') &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith('>') &&
      !/^(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i].trim())
    ) {
      if (
        lines[i].includes('|') &&
        i + 1 < lines.length &&
        /^\s*\|?[\s:|-]+\|[\s:|-]+\|?\s*$/.test(lines[i + 1])
      ) {
        break;
      }
      pLines.push(lines[i++]);
    }
    blocks.push({ type: 'paragraph', text: pLines.join('\n') });
  }

  return blocks;
}

export const RichMessage: React.FC<RichMessageProps> = ({ content, streaming = false }) => {
  const blocks = useMemo(() => parseMarkdownBlocks(content || ''), [content]);

  if (!content && streaming) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
        <span className="inline-block h-3.5 w-1.5 bg-[var(--accent-primary)] animate-pulse rounded-xs" />
        Thinking…
      </span>
    );
  }

  return (
    <div className="space-y-2.5 text-[13.5px] leading-[1.68] text-[var(--text-primary)] break-words">
      {blocks.map((block, idx) => {
        const key = `b-${idx}`;
        switch (block.type) {
          case 'code':
            return <CodeBlock key={key} language={block.lang} code={block.content} />;
          case 'math':
            return <React.Fragment key={key}>{renderKatexMath(block.content, true)}</React.Fragment>;
          case 'hr':
            return <hr key={key} className="my-3 border-[var(--border-hairline)]" />;
          case 'heading': {
            if (block.level === 1) {
              return (
                <h2 key={key} className="font-editorial pt-2 text-[22px] font-medium leading-snug text-[var(--text-primary)]">
                  {renderInline(block.text, key)}
                </h2>
              );
            }
            if (block.level === 2) {
              return (
                <h3 key={key} className="font-editorial pt-2 text-[19px] font-medium leading-snug text-[var(--text-primary)]">
                  {renderInline(block.text, key)}
                </h3>
              );
            }
            return (
              <h4 key={key} className="font-display pt-1.5 text-[14.5px] font-semibold text-[var(--text-primary)]">
                {renderInline(block.text, key)}
              </h4>
            );
          }
          case 'blockquote':
            return (
              <blockquote
                key={key}
                className="my-2 rounded-r-xl border border-[var(--border-hairline)] bg-[var(--bg-secondary)] px-4 py-2.5 text-[13px] italic text-[var(--text-secondary)]"
              >
                {block.lines.map((l, li) => (
                  <p key={`${key}-${li}`}>{renderInline(l, `${key}-q-${li}`)}</p>
                ))}
              </blockquote>
            );
          case 'table':
            return (
              <div key={key} className="my-3 overflow-x-auto rounded-xl border border-[var(--border-hairline)]">
                <table className="w-full min-w-[360px] text-left text-[12.5px]">
                  <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-secondary)]">
                    <tr>
                      {block.headers.map((h, hi) => (
                        <th key={hi} className="px-3 py-2 font-semibold text-[var(--text-primary)] whitespace-nowrap">
                          {renderInline(h, `${key}-th-${hi}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {block.rows.map((r, ri) => (
                      <tr key={ri} className="hover:bg-[var(--bg-elevated)]/50">
                        {r.map((cell, ci) => (
                          <td key={ci} className="px-3 py-2 text-[var(--text-secondary)]">
                            {renderInline(cell, `${key}-td-${ri}-${ci}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'ul':
            return (
              <ul key={key} className="ml-5 list-disc space-y-1.5 marker:text-[var(--text-muted)]">
                {block.items.map((item, ii) => (
                  <li key={`${key}-${ii}`}>{renderInline(item, `${key}-ul-${ii}`)}</li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={key} className="ml-5 list-decimal space-y-1.5 marker:font-mono marker:text-[12px] marker:text-[var(--text-muted)]">
                {block.items.map((item, ii) => (
                  <li key={`${key}-${ii}`}>{renderInline(item, `${key}-ol-${ii}`)}</li>
                ))}
              </ol>
            );
          case 'paragraph':
          default: {
            const pLines = block.text.split('\n');
            return (
              <p key={key} className="text-[var(--text-primary)]">
                {pLines.map((pl, pi) => (
                  <React.Fragment key={`${key}-p-${pi}`}>
                    {pi > 0 && <br />}
                    {renderInline(pl, `${key}-pl-${pi}`)}
                  </React.Fragment>
                ))}
              </p>
            );
          }
        }
      })}
      {streaming && (
        <span
          aria-hidden="true"
          className="inline-block h-3.5 w-1.5 bg-[var(--accent-primary)] align-middle rounded-xs"
        />
      )}
    </div>
  );
};
