// Logic thuần cho ô tìm kiếm toàn cục (Ctrl/Cmd+K). Quyền xem do /api/search quyết định, ở đây chỉ chuẩn hóa đầu vào/đầu ra.
export type SearchResult = { id: string; kind: string; label: string; title: string; code?: string | null; href: string };

export const SEARCH_MIN_LENGTH = 2;

export function normalizeQuery(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

export function shouldSearch(raw: string): boolean {
  return normalizeQuery(raw).length >= SEARCH_MIN_LENGTH;
}

/** Chỉ cho điều hướng tới đường dẫn nội bộ (bắt đầu bằng một dấu "/", không phải "//" hay URL ngoài). */
export function safeInternalHref(href: unknown): string | null {
  if (typeof href !== "string") return null;
  if (!href.startsWith("/") || href.startsWith("//") || href.includes("\\")) return null;
  return href;
}

export function parseSearchResults(json: unknown): SearchResult[] {
  const list = (json as { results?: unknown })?.results;
  if (!Array.isArray(list)) return [];
  const out: SearchResult[] = [];
  for (const r of list) {
    const item = r as { id?: unknown; kind?: unknown; label?: unknown; title?: unknown; code?: unknown; href?: unknown };
    const href = safeInternalHref(item?.href);
    if (!href || typeof item.title !== "string" || !item.title) continue;
    out.push({
      id: String(item.id ?? href),
      kind: String(item.kind ?? "RECORD"),
      label: String(item.label ?? ""),
      title: item.title,
      code: typeof item.code === "string" ? item.code : null,
      href,
    });
  }
  return out;
}

/** Ctrl+K (Windows/Linux) hoặc Cmd+K (macOS). */
export function isSearchShortcut(e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey?: boolean }): boolean {
  return (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k";
}
