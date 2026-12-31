import * as cheerio from "cheerio";
import type { Element } from "domhandler";

type LexicalChild = Record<string, unknown>;

function textNode(text: string, format = 0): LexicalChild {
  return { type: "text", text, format, version: 1 };
}

function inlineChildren($: cheerio.CheerioAPI, el: Element): LexicalChild[] {
  const out: LexicalChild[] = [];
  $(el)
    .contents()
    .each((_, node) => {
      if (node.type === "text") {
        const t = (node.data ?? "").replace(/\s+/g, " ");
        if (t.trim()) out.push(textNode(t));
        return;
      }
      if (node.type !== "tag") return;
      const tag = node.name.toLowerCase();
      const inner = inlineChildren($, node);
      if (tag === "strong" || tag === "b") {
        for (const c of inner) {
          if (c.type === "text") c.format = ((c.format as number) ?? 0) | 1;
          out.push(c);
        }
        return;
      }
      if (tag === "em" || tag === "i") {
        for (const c of inner) {
          if (c.type === "text") c.format = ((c.format as number) ?? 0) | 2;
          out.push(c);
        }
        return;
      }
      if (tag === "a") {
        const href = $(node).attr("href") ?? "#";
        out.push({
          type: "link",
          url: href,
          rel: "noopener",
          children: inner.length ? inner : [textNode($(node).text() || href)],
          version: 1,
        });
        return;
      }
      if (tag === "br") {
        out.push(textNode("\n"));
        return;
      }
      out.push(...inner);
    });
  return out;
}

function blockFromElement($: cheerio.CheerioAPI, el: Element): LexicalChild | LexicalChild[] | null {
  const tag = el.name.toLowerCase();
  if (tag === "p" || tag === "div") {
    const children = inlineChildren($, el);
    return {
      type: "paragraph",
      children: children.length ? children : [textNode("")],
      direction: null,
      format: "",
      indent: 0,
      version: 1,
    };
  }
  if (/^h[1-6]$/.test(tag)) {
    const children = inlineChildren($, el);
    return {
      type: "heading",
      tag,
      children: children.length ? children : [textNode($(el).text())],
      direction: null,
      format: "",
      indent: 0,
      version: 1,
    };
  }
  if (tag === "blockquote") {
    const children = inlineChildren($, el);
    return {
      type: "quote",
      children: children.length ? children : [textNode($(el).text())],
      direction: null,
      format: "",
      indent: 0,
      version: 1,
    };
  }
  if (tag === "ul" || tag === "ol") {
    const items: LexicalChild[] = [];
    $(el)
      .children("li")
      .each((_, li) => {
        const liEl = li as Element;
        const paraChildren = inlineChildren($, liEl);
        items.push({
          type: "listitem",
          children: [
            {
              type: "paragraph",
              children: paraChildren.length ? paraChildren : [textNode($(liEl).text())],
              direction: null,
              format: "",
              indent: 0,
              version: 1,
            },
          ],
          direction: null,
          format: "",
          indent: 0,
          version: 1,
        });
      });
    if (!items.length) return null;
    return {
      type: "list",
      tag,
      listType: tag === "ol" ? "number" : "bullet",
      children: items,
      direction: null,
      format: "",
      indent: 0,
      version: 1,
    };
  }
  if (tag === "li") return null;
  const children = inlineChildren($, el);
  if (children.length) {
    return {
      type: "paragraph",
      children,
      direction: null,
      format: "",
      indent: 0,
      version: 1,
    };
  }
  return null;
}

export function htmlToLexicalDocument(html: string): { root: LexicalChild } {
  const $ = cheerio.load(html);
  const blocks: LexicalChild[] = [];
  $("body")
    .children()
    .each((_, node) => {
      if (node.type !== "tag") return;
      const result = blockFromElement($, node as Element);
      if (!result) return;
      if (Array.isArray(result)) blocks.push(...result);
      else blocks.push(result);
    });
  if (!blocks.length) {
    const text = $("body").text().trim();
    const parts = text.split(/\n\s*\n/).filter(Boolean);
    for (const part of parts.length ? parts : [text || " "]) {
      blocks.push({
        type: "paragraph",
        children: [textNode(part.trim())],
        direction: null,
        format: "",
        indent: 0,
        version: 1,
      });
    }
  }
  return {
    root: {
      type: "root",
      children: blocks,
      direction: null,
      format: "",
      indent: 0,
      version: 1,
    },
  };
}

export function plainTextToLexicalDocument(text: string): { root: LexicalChild } {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const children =
    paragraphs.length > 0
      ? paragraphs.map((p) => ({
          type: "paragraph",
          children: [textNode(p)],
          direction: null,
          format: "",
          indent: 0,
          version: 1,
        }))
      : [
          {
            type: "paragraph",
            children: [textNode(text.trim() || " ")],
            direction: null,
            format: "",
            indent: 0,
            version: 1,
          },
        ];
  return {
    root: {
      type: "root",
      children,
      direction: null,
      format: "",
      indent: 0,
      version: 1,
    },
  };
}