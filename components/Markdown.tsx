"use client";

import React from "react";

interface MarkdownProps {
  content: string;
  className?: string;
}

/**
 * Small dependency-free markdown renderer for AI replies.
 *
 * The models answer in markdown (bold, bullet lists, numbered steps, headings),
 * so rendering the raw string showed "**text**" literally. This covers the
 * subset the assistant actually emits and keeps the bundle light for low-end
 * phones. Ordered lists keep their original markers so Bengali numerals
 * (১. ২. ৩.) are not renumbered to 1. 2. 3. by the browser.
 */
export default function Markdown({ content, className = "" }: MarkdownProps) {
  const blocks = React.useMemo(() => parseBlocks(content || ""), [content]);
  if (!blocks.length) return null;

  return (
    <div className={`space-y-2 ${className}`.trim()}>
      {blocks.map((block, idx) => renderBlock(block, `b-${idx}`))}
    </div>
  );
}

/** Renders only the inline formatting of a single line (no block wrapper). */
export function InlineMarkdown({ text }: { text: string }) {
  return <>{renderInline(text || "")}</>;
}

/** Strips markdown syntax, leaving readable plain text (previews, speech). */
export function stripMarkdown(text: string): string {
  if (!text) return "";
  return text
    // Strip markdown links, keeping only the link text: [Text](url) -> Text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Strip bold/italic wrappers: **text** -> text, *text* -> text
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    // Strip header markers: ### Header -> Header
    .replace(/#+\s+/g, "")
    // Strip backticks (code): `code` -> code
    .replace(/`([^`]+)`/g, "$1")
    // Strip blockquote symbols: > text -> text
    .replace(/^\s*>\s+/gm, "")
    // Strip bullet point markers at start of lines: * item -> item
    .replace(/^\s*[-*+]\s+/gm, "")
    // Remove any remaining raw markdown symbols
    .replace(/[*#_~`>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/* ------------------------------------------------------------------ */
/* Inline                                                              */
/* ------------------------------------------------------------------ */

const INLINE_PATTERN =
  /(\*\*|__)([\s\S]+?)\1|(\*|_)([\s\S]+?)\3|`([^`]+)`|~~([\s\S]+?)~~|\[([^\]]+)\]\(([^)\s]+)\)/;

// Only allow hrefs we know are safe — the text comes from a model.
function safeHref(url: string): string | null {
  const trimmed = (url || "").trim();
  return /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed) ? trimmed : null;
}

function renderInline(text: string, keyPrefix = "i"): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const re = new RegExp(INLINE_PATTERN.source, "g");
  let last = 0;
  let count = 0;
  let m: RegExpExecArray | null;

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const key = `${keyPrefix}-${count++}`;

    if (m[2] !== undefined) {
      nodes.push(
        <strong key={key} className="font-bold">
          {renderInline(m[2], key)}
        </strong>
      );
    } else if (m[4] !== undefined) {
      nodes.push(<em key={key}>{renderInline(m[4], key)}</em>);
    } else if (m[5] !== undefined) {
      nodes.push(
        <code key={key} className="rounded bg-black/10 px-1 py-0.5 text-[0.9em]">
          {m[5]}
        </code>
      );
    } else if (m[6] !== undefined) {
      nodes.push(<s key={key}>{renderInline(m[6], key)}</s>);
    } else {
      const href = safeHref(m[8]);
      nodes.push(
        href ? (
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            {renderInline(m[7], key)}
          </a>
        ) : (
          <React.Fragment key={key}>{renderInline(m[7], key)}</React.Fragment>
        )
      );
    }

    last = m.index + m[0].length;
    // Guard against a zero-length match stalling the loop.
    if (m[0].length === 0) re.lastIndex++;
  }

  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/* ------------------------------------------------------------------ */
/* Blocks                                                              */
/* ------------------------------------------------------------------ */

interface ListItem {
  marker: string;
  text: string;
  children: ListBlock | null;
}

interface ListBlock {
  type: "list";
  ordered: boolean;
  items: ListItem[];
}

type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; lines: string[] }
  | { type: "quote"; lines: string[] }
  | { type: "code"; text: string }
  | { type: "hr" }
  | ListBlock;

const HEADING_RE = /^(#{1,6})\s+(.*)$/;
const UL_RE = /^([-*+])\s+(.*)$/;
// Latin or Bengali digits followed by "." or ")" — e.g. "1." or "১)"
const OL_RE = /^((?:[0-9]{1,3}|[০-৯]{1,3})[.)])\s+(.*)$/;
const QUOTE_RE = /^>\s?(.*)$/;
const HR_RE = /^\s*(?:[-*_]\s*){3,}$/;
const FENCE_RE = /^```/;

interface RawItem {
  indent: number;
  ordered: boolean;
  marker: string;
  text: string;
}

function matchItem(line: string): RawItem | null {
  if (HR_RE.test(line)) return null;
  const indent = line.length - line.trimStart().length;
  const body = line.trim();

  const ol = body.match(OL_RE);
  if (ol) return { indent, ordered: true, marker: ol[1], text: ol[2] };

  const ul = body.match(UL_RE);
  if (ul) return { indent, ordered: false, marker: ul[1], text: ul[2] };

  return null;
}

function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];

  const flush = () => {
    if (paragraph.length) {
      blocks.push({ type: "paragraph", lines: paragraph });
      paragraph = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd();

    if (!line.trim()) {
      flush();
      continue;
    }

    if (FENCE_RE.test(line.trim())) {
      flush();
      const body: string[] = [];
      i++;
      while (i < lines.length && !FENCE_RE.test(lines[i].trim())) body.push(lines[i++]);
      blocks.push({ type: "code", text: body.join("\n") });
      continue;
    }

    if (HR_RE.test(line)) {
      flush();
      blocks.push({ type: "hr" });
      continue;
    }

    const heading = line.trim().match(HEADING_RE);
    if (heading) {
      flush();
      blocks.push({ type: "heading", level: heading[1].length, text: heading[2] });
      continue;
    }

    const quote = line.trim().match(QUOTE_RE);
    if (quote) {
      flush();
      const quoted = [quote[1]];
      while (i + 1 < lines.length) {
        const next = lines[i + 1].trim().match(QUOTE_RE);
        if (!next) break;
        quoted.push(next[1]);
        i++;
      }
      blocks.push({ type: "quote", lines: quoted });
      continue;
    }

    if (matchItem(line)) {
      flush();
      const { block, next } = consumeList(lines, i);
      blocks.push(block);
      i = next - 1;
      continue;
    }

    paragraph.push(line.trim());
  }

  flush();
  return blocks;
}

function consumeList(lines: string[], start: number): { block: ListBlock; next: number } {
  const raw: RawItem[] = [];
  let i = start;

  while (i < lines.length) {
    const line = lines[i].trimEnd();

    if (!line.trim()) {
      // A blank line only ends the list if no further item follows it.
      if (!(i + 1 < lines.length && matchItem(lines[i + 1].trimEnd()))) break;
      i++;
      continue;
    }

    const item = matchItem(line);
    if (item) {
      raw.push(item);
      i++;
      continue;
    }

    // Indented plain text continues the previous item.
    if (raw.length && /^\s+\S/.test(line)) {
      raw[raw.length - 1].text += " " + line.trim();
      i++;
      continue;
    }

    break;
  }

  return { block: nestItems(raw), next: i };
}

/** Groups a flat run of list lines into one list with a single level of nesting. */
function nestItems(raw: RawItem[]): ListBlock {
  const baseIndent = raw[0].indent;
  const ordered = raw[0].ordered;
  const items: ListItem[] = [];

  for (const entry of raw) {
    const parent = items[items.length - 1];
    // An indented line, or a switch of marker type at the same level (bullets
    // written under a numbered step), belongs to the item above it.
    const isChild = parent && (entry.indent > baseIndent + 1 || entry.ordered !== ordered);

    if (isChild) {
      if (!parent.children) {
        parent.children = { type: "list", ordered: entry.ordered, items: [] };
      }
      parent.children.items.push({ marker: entry.marker, text: entry.text, children: null });
    } else {
      items.push({ marker: entry.marker, text: entry.text, children: null });
    }
  }

  return { type: "list", ordered, items };
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

const HEADING_SIZE: Record<number, string> = {
  1: "text-[1.2em]",
  2: "text-[1.1em]",
  3: "text-[1.05em]",
};

function renderBlock(block: Block, key: string): React.ReactNode {
  switch (block.type) {
    case "heading":
      return (
        <p key={key} className={`font-bold ${HEADING_SIZE[block.level] || ""}`.trim()}>
          {renderInline(block.text, key)}
        </p>
      );

    case "paragraph":
      return (
        <p key={key}>
          {block.lines.map((line, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <br />}
              {renderInline(line, `${key}-${idx}`)}
            </React.Fragment>
          ))}
        </p>
      );

    case "quote":
      return (
        <blockquote key={key} className="border-l-2 border-current/30 pl-3 opacity-90">
          {block.lines.map((line, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <br />}
              {renderInline(line, `${key}-${idx}`)}
            </React.Fragment>
          ))}
        </blockquote>
      );

    case "code":
      return (
        <pre key={key} className="overflow-x-auto rounded-xl bg-black/10 p-3 text-[0.9em]">
          <code>{block.text}</code>
        </pre>
      );

    case "hr":
      return <hr key={key} className="border-current/20" />;

    case "list":
      return renderList(block, key);
  }
}

function renderList(list: ListBlock, key: string): React.ReactNode {
  // Ordered lists render their own markers so Bengali numerals survive.
  if (list.ordered) {
    return (
      <ol key={key} className="list-none space-y-1">
        {list.items.map((item, idx) => (
          <li key={idx} className="flex gap-2">
            <span className="shrink-0 font-semibold">{item.marker}</span>
            <span className="min-w-0 flex-1">
              {renderInline(item.text, `${key}-${idx}`)}
              {item.children && renderList(item.children, `${key}-${idx}-c`)}
            </span>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <ul key={key} className="list-disc space-y-1 pl-5 marker:opacity-70">
      {list.items.map((item, idx) => (
        <li key={idx}>
          {renderInline(item.text, `${key}-${idx}`)}
          {item.children && renderList(item.children, `${key}-${idx}-c`)}
        </li>
      ))}
    </ul>
  );
}
