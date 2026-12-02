"use client";

import { buildTqmCsv } from "@/lib/tqm-csv";
import { downloadXlsx } from "@/lib/xlsx-browser";
import { csvToRows } from "@/lib/xlsx-rows";

export function CsvDownloadButton({
  filename,
  headers,
  rows,
  metadata = [],
  label = "Xuất Excel",
}: {
  filename: string;
  headers: string[];
  rows: unknown[][];
  metadata?: Array<[string, unknown]>;
  label?: string;
}) {
  function download() {
    if (!rows.length) return;
    const csv = buildTqmCsv({ metadata, headers, rows });
    void downloadXlsx(filename, csvToRows(csv), "Dữ liệu", false);
  }

  return <button type="button" className="button secondary" disabled={!rows.length} onClick={download}>{label}</button>;
}
