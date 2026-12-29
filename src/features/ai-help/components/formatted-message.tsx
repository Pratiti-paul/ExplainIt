"use client";

import { useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon } from "@/components/ui";
import {
  parseInlineSegments,
  parseMessageBlocks,
} from "../format-message";

function renderInline(text: string): ReactNode[] {
  return parseInlineSegments(text).map((segment, idx) => {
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
      default:
        return <span key={idx}>{segment.value}</span>;
    }
  });
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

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
    <div className="my-2 overflow-hidden rounded-md border border-border bg-surface-code">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-blush/35 px-3 py-1.5">
        <span className="font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-ink-muted">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Code copied" : "Copy code block"}
          className="inline-flex cursor-pointer items-center gap-1 rounded-xs px-2 py-0.5 font-mono text-[0.6875rem] text-primary transition-colors hover:bg-blush/70"
        >
          {copied ? (
            <>
              <CheckIcon className="size-3 text-success" />
              <span className="text-success">Copied</span>
            </>
          ) : (
            <>
              <CopyIcon className="size-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 text-[0.8125rem] leading-relaxed text-ink">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}

export interface FormattedMessageProps {
  content: string;
}

export function FormattedMessage({ content }: FormattedMessageProps) {
  const blocks = parseMessageBlocks(content);

  return (
    <div className="flex flex-col gap-2.5 text-body-sm leading-relaxed text-ink">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "heading":
            return (
              <h3
                key={index}
                className="mt-1 font-display text-[1.0625rem] font-bold leading-snug text-ink-heading"
              >
                {renderInline(block.text)}
              </h3>
            );
          case "code":
            return (
              <CodeBlock
                key={index}
                language={block.language}
                code={block.code}
              />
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
