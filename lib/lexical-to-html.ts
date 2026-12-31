export function lexicalJsonToHtml(body: unknown): string {
  if (!body || typeof body !== "object") return "<p></p>";
  const root = (body as { root?: { children?: unknown[] } }).root;
  if (!root?.children) return "<p></p>";
  const parts: string[] = [];
  for (const node of root.children) parts.push(nodeToHtml(node));
  return parts.join("") || "<p></p>";
}

export function lexicalJsonToPlainText(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const root = (body as { root?: { children?: unknown[] } }).root;
  if (!root?.children) return "";
  const parts: string[] = [];
  walkPlain(root.children, parts);
  return parts.join("\n").trim();
}

function walkPlain(nodes: unknown[], parts: string[]): void {
  for (const node of nodes) {
    if (!node || typeof node !== "object") continue;
    const n = node as { type?: string; text?: string; children?: unknown[] };
    if (n.type === "text" && n.text) parts.push(n.text);
    if (n.type === "image") {
      const img = n as { altText?: string };
      if (img.altText) parts.push(img.altText);
    }
    if (Array.isArray(n.children)) walkPlain(n.children, parts);
  }
}

function nodeToHtml(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const n = node as {
    type?: string;
    tag?: string;
    text?: string;
    format?: number;
    children?: unknown[];
    url?: string;
    rel?: string;
    target?: string;
    src?: string;
    altText?: string;
  };

  if (n.type === "text" && typeof n.text === "string") {
    let t = escapeHtml(n.text);
    const fmt = n.format ?? 0;
    if (fmt & 1) t = `<strong>${t}</strong>`;
    if (fmt & 2) t = `<em>${t}</em>`;
    return t;
  }

  const inner = (n.children ?? []).map(nodeToHtml).join("");
  switch (n.type) {
    case "paragraph":
      return `<p>${inner}</p>`;
    case "heading":
      return `<${n.tag ?? "h2"}>${inner}</${n.tag ?? "h2"}>`;
    case "quote":
      return `<blockquote>${inner}</blockquote>`;
    case "link":
      return `<a href="${escapeAttr(n.url ?? "#")}" rel="${n.rel ?? "noopener"}">${inner}</a>`;
    case "list":
      return n.tag === "ol" ? `<ol>${inner}</ol>` : `<ul>${inner}</ul>`;
    case "listitem":
      return `<li>${inner}</li>`;
    case "image":
      return `<p><img src="${escapeAttr(n.src ?? "")}" alt="${escapeAttr(n.altText ?? "")}" /></p>`;
    default:
      return inner;
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttr(s: string): string {
  return s.replace(/"/g, "&quot;");
}