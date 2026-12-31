"use client";

import { useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon } from "@/components/ui";
import { tokenizeCode, type CodeTokenType } from "@/features/ai-help/highlight-code";
import {
  parseRichInlineSegments,
  parseRichMarkdownBlocks,
} from "@/lib/markdown";

const TOKEN_CLASSES: Record<CodeTokenType, string> = {
  plain: "text-ink",
  keyword: "font-medium text-primary",
  string: "text-success",
  comment: "italic text-ink-subtle",
  number: "text-warning",
};

function renderInline(text: string): ReactNode[] {
  return parseRichInlineSegments(text).map((segment, idx) => {
    switch (segment.type) {
      case "code":
        return (
          <code
            key={idx}
            className="rounded-xs border border-border-subtle bg-surface-code px-1.5 py-0.5 font-mono text-[0.8125rem] text-primary"
          >
            {segment.value}
          </code>
        );
      case "bold":
        return (
          <strong key={idx} className="font-semibold text-ink-heading">
            {segment.value}
          </strong>
        );
      case "italic":
        return (
          <em key={idx} className="italic text-ink-muted">
            {segment.value}
          </em>
        );
      case "link": {
        const isExternal =
          segment.href.startsWith("http://") ||
          segment.href.startsWith("https://");
        return (
          <a
            key={idx}
            href={segment.href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className="font-medium text-secondary underline decoration-tertiary underline-offset-2 transition-colors hover:text-primary"
          >
            {segment.label}
          </a>
        );
      }
      default:
        return <span key={idx}>{segment.value}</span>;
    }
  });
}

function HighlightedCodeBlock({
  language,
  code,
}: {
  language: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);
  const tokens = tokenizeCode(code, language);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border bg-surface-code">
      <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-blush/30 px-3.5 py-2">
        <span className="font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-ink-muted">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Code copied" : "Copy code block"}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-2 py-0.5 font-mono text-[0.6875rem] text-primary transition-colors hover:bg-blush/65"
        >
          {copied ? (
            <>
              <CheckIcon className="size-3 text-success" />
              <span className="text-success">Copied</span>
            </>
          ) : (
            <>
              <CopyIcon className="size-3" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[0.8125rem] leading-relaxed">
        <code className="font-mono">
          {tokens.map((token, idx) => (
            <span key={idx} className={TOKEN_CLASSES[token.type]}>
              {token.value}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

export interface MarkdownContentProps {
  content: string;
  className?: string;
}

/**
 * Pure React JSX Markdown renderer — zero dangerouslySetInnerHTML, safe links,
 * tables, and syntax-highlighted fenced code blocks with Copy buttons.
 */
export function MarkdownContent({ content, className }: MarkdownContentProps) {
  const blocks = parseRichMarkdownBlocks(content);

  return (
    <div
      className={
        className ??
        "flex flex-col gap-3.5 text-body-sm leading-[1.75] text-ink sm:text-[0.9375rem]"
      }
    >
      {blocks.map((block, index) => {
        switch (block.type) {
          case "heading": {
            if (block.level === 1) {
              return (
                <h2
                  key={index}
                  className="mt-4 font-display text-display-md font-bold leading-tight text-ink-heading first:mt-0"
                >
                  {renderInline(block.text)}
                </h2>
              );
            }
            if (block.level === 2) {
              return (
                <h3
                  key={index}
                  className="mt-5 border-b border-border-subtle pb-1.5 font-display text-display-sm font-bold leading-snug text-ink-heading first:mt-0"
                >
                  {renderInline(block.text)}
                </h3>
              );
            }
            return (
              <h4
                key={index}
                className="mt-3 font-display text-[1.0625rem] font-bold leading-snug text-ink-heading first:mt-0"
              >
                {renderInline(block.text)}
              </h4>
            );
          }
          case "code":
            return (
              <HighlightedCodeBlock
                key={index}
                language={block.language}
                code={block.code}
              />
            );
          case "table":
            return (
              <div
                key={index}
                className="my-2 overflow-x-auto rounded-xl border border-border bg-surface-elevated"
              >
                <table className="w-full min-w-[26rem] border-collapse text-start text-caption sm:text-body-sm">
                  <thead>
                    <tr className="border-b border-border bg-blush/35">
                      {block.headers.map((header, hIdx) => (
                        <th
                          key={hIdx}
                          className="px-3.5 py-2.5 text-start font-mono text-[0.6875rem] font-medium uppercase tracking-[0.04em] text-primary"
                        >
                          {renderInline(header)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-surface/80">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3.5 py-2.5 text-ink">
                            {renderInline(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "unordered-list":
            return (
              <ul
                key={index}
                className="ms-5 flex list-disc flex-col gap-1.5 marker:text-secondary"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInline(item)}</li>
                ))}
              </ul>
            );
          case "ordered-list":
            return (
              <ol
                key={index}
                className="ms-5 flex list-decimal flex-col gap-1.5 marker:font-mono marker:text-caption marker:text-secondary"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInline(item)}</li>
                ))}
              </ol>
            );
          default:
            return (
              <p key={index} className="whitespace-pre-wrap break-words">
                {renderInline(block.text)}
              </p>
            );
        }
      })}
    </div>
  );
}
