import { describe, expect, it } from "vitest";
import { htmlToLexicalDocument, plainTextToLexicalDocument } from "@/lib/html-to-lexical";
import { lexicalJsonToPlainText } from "@/lib/lexical-to-html";
import { slugify } from "@/lib/slugify";

describe("post import helpers", () => {
  it("slugify normalizes titles", () => {
    expect(slugify("Hello World!")).toBe("hello-world");
  });

  it("htmlToLexical round-trips plain text", () => {
    const doc = htmlToLexicalDocument("<body><p>First</p><p>Second</p></body>");
    expect(lexicalJsonToPlainText(doc)).toContain("First");
    expect(lexicalJsonToPlainText(doc)).toContain("Second");
  });

  it("plainTextToLexical splits paragraphs", () => {
    const doc = plainTextToLexicalDocument("One\n\nTwo");
    const root = doc.root.children as { children: { text: string }[] }[];
    expect(root.length).toBe(2);
  });
});