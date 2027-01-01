/** Block cross-site browser POSTs (CSRF from evil origins using victim session cookies is N/A; stops drive-by list signup / push spam). */
export function isCrossSiteBrowserPost(request: Request): boolean {
  return request.headers.get("sec-fetch-site") === "cross-site";
}