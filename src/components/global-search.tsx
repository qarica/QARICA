"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";
import { isSearchShortcut, normalizeQuery, parseSearchResults, shouldSearch, type SearchResult } from "@/lib/global-search";

// Tìm kiếm toàn cục: nút kính lúp ở topbar + Ctrl/Cmd+K. Dùng /api/search có sẵn (quyền xem do server quyết định).
export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => { setOpen(false); setQ(""); setResults([]); setError(""); setActive(0); }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (isSearchShortcut(e)) { e.preventDefault(); setOpen((v) => !v); }
      else if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => { if (open) window.setTimeout(() => inputRef.current?.focus(), 0); }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!shouldSearch(q)) { setResults([]); setError(""); setLoading(false); return; }
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(normalizeQuery(q))}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(String(res.status));
        setResults(parseSearchResults(await res.json()));
        setError("");
        setActive(0);
      } catch (e) {
        if ((e as Error).name !== "AbortError") { setError("Không tìm được lúc này. Thử lại sau."); setResults([]); }
      } finally { if (!ctrl.signal.aborted) setLoading(false); }
    }, 250);
    return () => { window.clearTimeout(timer); ctrl.abort(); };
  }, [q, open]);

  function go(r: SearchResult) { close(); router.push(r.href); }

  function onInputKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(results.length - 1, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === "Enter" && results[active]) { e.preventDefault(); go(results[active]); }
  }

  return (
    <>
      <button type="button" className="icon-button header-icon gsearch-trigger" onClick={() => setOpen(true)} title="Tìm kiếm (Ctrl+K)" aria-label="Tìm kiếm toàn hệ thống">
        <Icon name="search" size={18} />
      </button>
      {open ? (
        <div className="gsearch-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div className="gsearch-card" role="dialog" aria-modal="true" aria-label="Tìm kiếm">
            <div className="gsearch-input">
              <Icon name="search" size={18} />
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onInputKey} placeholder="Tìm theo mã hoặc tên hồ sơ, ghi chú..." aria-label="Từ khóa tìm kiếm" />
              <kbd>Esc</kbd>
            </div>
            <div className="gsearch-list">
              {!shouldSearch(q) ? <div className="gsearch-empty">Gõ ít nhất 2 ký tự để tìm.</div>
                : loading && !results.length ? <div className="gsearch-empty">Đang tìm...</div>
                : error ? <div className="gsearch-empty">{error}</div>
                : !results.length ? <div className="gsearch-empty">Không có kết quả phù hợp.</div>
                : results.map((r, i) => (
                  <button type="button" key={r.id} className={`gsearch-item ${i === active ? "active" : ""}`} onMouseEnter={() => setActive(i)} onClick={() => go(r)}>
                    <span className="gsearch-label">{r.label}</span>
                    <strong>{r.title}</strong>
                    {r.code ? <small>{r.code}</small> : null}
                  </button>
                ))}
            </div>
          </div>
        </div>
      ) : null}
      <style>{`
        .gsearch-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.35);z-index:200;display:flex;justify-content:center;align-items:flex-start;padding:12vh 16px 16px}
        .gsearch-card{width:100%;max-width:560px;background:#fff;border:1px solid #e5eaf2;border-radius:14px;box-shadow:0 24px 60px rgba(15,23,42,.25);overflow:hidden;color:#0f172a}
        .gsearch-input{display:flex;align-items:center;gap:10px;padding:0 16px;height:52px;border-bottom:1px solid #edf2f7;color:#64748b}
        .gsearch-input input{flex:1;min-width:0;border:0;outline:none;background:transparent;font-size:15px;min-height:0;height:auto;padding:0;color:#0f172a}
        .gsearch-input kbd{font-size:11px;border:1px solid #e2e8f0;border-radius:6px;padding:2px 6px;color:#94a3b8;background:#fff}
        .gsearch-list{max-height:min(50vh,380px);overflow-y:auto;padding:6px}
        .gsearch-item{display:grid;gap:2px;width:100%;text-align:left;padding:9px 12px;border:0;background:transparent;border-radius:8px;cursor:pointer;color:inherit}
        .gsearch-item.active{background:#eef2ff}
        .gsearch-label{font-size:11px;color:#1d4ed8;text-transform:uppercase;letter-spacing:.03em}
        .gsearch-item strong{font-size:14px;font-weight:500}
        .gsearch-item small{font-size:12px;color:#64748b}
        .gsearch-empty{padding:18px;text-align:center;font-size:13px;color:#94a3b8}
      `}</style>
    </>
  );
}
