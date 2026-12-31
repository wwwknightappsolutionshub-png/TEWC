import mammoth from "mammoth";
import * as cheerio from "cheerio";
import { PDFParse } from "pdf-parse";
import { htmlToLexicalDocument, plainTextToLexicalDocument } from "@/lib/html-to-lexical";
import { slugify } from "@/lib/slugify";
import { sniffDocumentKind } from "@/lib/document-upload";

export type ImportedDraft = {
  title: string;
  slug: string;
  excerpt: string;
  body: { root: Record<string, unknown> };
};

function titleFromFilename(filename: string): string {
  return filename
    .replace(/\\/g, "/")
    .split("/")
    .pop()!
    .replace(/\.(pdf|docx)$/i, "")
    .replace(/[-_]+/g, " ")
    .trim();
}

function excerptFromText(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= 180) return flat || "Imported draft — add an excerpt before publishing.";
  const cut = flat.slice(0, 177);
  return `${cut}…`;
}

function pickTitleFromHtml(html: string, fallback: string): { title: string; htmlWithoutTitle: string } {
  const $ = cheerio.load(html);
  const h1 = $("h1").first();
  if (h1.length) {
    const title = h1.text().trim();
    h1.remove();
    return { title: title || fallback, htmlWithoutTitle: $.html() };
  }
  return { title: fallback, htmlWithoutTitle: html };
}

export async function parseDocumentToDraft(
  buffer: Buffer,
  filename: string,
): Promise<ImportedDraft> {
  const kind = sniffDocumentKind(buffer, filename);
  if (!kind) throw new Error("Unsupported file type. Use PDF or Word (.docx).");

  const fallbackTitle = titleFromFilename(filename);

  if (kind === "docx") {
    const { value: html } = await mammoth.convertToHtml({ buffer });
    const { title, htmlWithoutTitle } = pickTitleFromHtml(html, fallbackTitle);
    const body = htmlToLexicalDocument(`<body>${htmlWithoutTitle}</body>`);
    const plain = cheerio.load(htmlWithoutTitle).text();
    return {
      title: title.slice(0, 500),
      slug: slugify(title),
      excerpt: excerptFromText(plain || title),
      body: body as ImportedDraft["body"],
    };
  }

  const parser = new PDFParse({ data: buffer });
  let text = "";
  try {
    const textResult = await parser.getText();
    text = textResult.text ?? "";
  } finally {
    await parser.destroy();
  }
  const lines = text
    .split(/\n/)
    .map((l: string) => l.trim())
    .filter(Boolean);
  const title =
    (lines[0] && lines[0].length < 120 ? lines[0] : fallbackTitle).slice(0, 500);
  const bodyText = lines.length > 1 ? lines.slice(1).join("\n\n") : text;
  const body = plainTextToLexicalDocument(bodyText || text || title);
  return {
    title,
    slug: slugify(title),
    excerpt: excerptFromText(bodyText || text || title),
    body: body as ImportedDraft["body"],
  };
}