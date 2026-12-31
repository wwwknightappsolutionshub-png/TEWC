import { lexicalJsonToHtml, lexicalJsonToPlainText } from "@/lib/lexical-to-html";

export function lexicalJsonToDerived(body: unknown): {
  bodyHtml: string;
  searchText: string;
} {
  return {
    bodyHtml: lexicalJsonToHtml(body),
    searchText: lexicalJsonToPlainText(body),
  };
}

export function readTimeMinutes(searchText: string): number {
  const words = searchText.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}