import type { ReactNode } from "react";

/**
 * Markdown mini yang aman: hanya subset tebal/miring/kode/tautan/heading/daftar.
 * Tidak pernah merender HTML mentah — semua output berupa elemen React.
 */

const INLINE_PATTERN = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;

export function safeHref(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  if (url.startsWith("/")) return url;
  if (/^https?:\/\//i.test(url)) return url;
  return null;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(INLINE_PATTERN).filter((part) => part !== "");
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return <strong key={key}>{renderInline(part.slice(2, -2), key)}</strong>;
    }
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={key}
          className="rounded bg-black/10 px-1 py-0.5 font-mono text-[0.9em] dark:bg-white/10"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      return <em key={key}>{renderInline(part.slice(1, -1), key)}</em>;
    }
    const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (linkMatch) {
      const href = safeHref(linkMatch[2]);
      if (!href) return linkMatch[1];
      return (
        <a
          key={key}
          href={href}
          target={href.startsWith("http") ? "_blank" : undefined}
          rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
          className="font-medium underline underline-offset-2"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return part;
  });
}

export function MarkdownLite({ text, className }: { text: string; className?: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];

  let buffer: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let listItems: string[] = [];

  const flushParagraph = () => {
    if (buffer.length === 0) return;
    blocks.push(
      <p key={`p-${blocks.length}`} className="whitespace-pre-line">
        {renderInline(buffer.join("\n"), `p-${blocks.length}`)}
      </p>,
    );
    buffer = [];
  };

  const flushList = () => {
    if (listItems.length === 0) {
      listType = null;
      return;
    }
    const items = listItems.map((item, index) => (
      <li key={`li-${blocks.length}-${index}`}>{renderInline(item, `li-${blocks.length}-${index}`)}</li>
    ));
    if (listType === "ol") {
      blocks.push(
        <ol key={`list-${blocks.length}`} className="list-decimal space-y-1 pl-5">
          {items}
        </ol>,
      );
    } else {
      blocks.push(
        <ul key={`list-${blocks.length}`} className="list-disc space-y-1 pl-5">
          {items}
        </ul>,
      );
    }
    listItems = [];
    listType = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (line.trim() === "") {
      flushParagraph();
      flushList();
      continue;
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      const level = heading[1].length;
      const content = renderInline(heading[2], `h-${blocks.length}`);
      if (level === 1) {
        blocks.push(
          <h3 key={`h-${blocks.length}`} className="text-base font-bold">
            {content}
          </h3>,
        );
      } else if (level === 2) {
        blocks.push(
          <h4 key={`h-${blocks.length}`} className="text-sm font-bold">
            {content}
          </h4>,
        );
      } else {
        blocks.push(
          <h5 key={`h-${blocks.length}`} className="text-xs font-semibold uppercase tracking-wide">
            {content}
          </h5>,
        );
      }
      continue;
    }

    const bullet = /^\s*[-*]\s+(.+)$/.exec(line);
    if (bullet) {
      flushParagraph();
      if (listType === "ol") flushList();
      listType = "ul";
      listItems.push(bullet[1]);
      continue;
    }

    const numbered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
    if (numbered) {
      flushParagraph();
      if (listType === "ul") flushList();
      listType = "ol";
      listItems.push(numbered[1]);
      continue;
    }

    flushList();
    buffer.push(line);
  }

  flushParagraph();
  flushList();

  if (blocks.length === 0) return null;
  return <div className={className ?? "space-y-1.5"}>{blocks}</div>;
}
