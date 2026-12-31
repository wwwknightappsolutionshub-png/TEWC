const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const PDF_MIME = "application/pdf";

const MAX_BYTES = 12 * 1024 * 1024;

export function isAllowedDocumentMime(mime: string): boolean {
  const m = mime.toLowerCase();
  return m === PDF_MIME || m === DOCX_MIME;
}

export function isAllowedDocumentFilename(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.endsWith(".pdf") || lower.endsWith(".docx");
}

export function maxDocumentBytes(): number {
  return MAX_BYTES;
}

export function sniffDocumentKind(buffer: Buffer, filename: string): "pdf" | "docx" | null {
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") return "pdf";
  if (buffer[0] === 0x50 && buffer[1] === 0x4b) return "docx";
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".docx")) return "docx";
  return null;
}