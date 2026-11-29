import Link from "next/link";

// Dòng "Quản lý theo quá trình" dùng chung — khuôn Kho hóa chất: chỉ 1 dòng gọn (mục đích), bấm mới xổ chi tiết
// (các bước quy trình, nguyên tắc, nghiệp vụ liên kết). Giữ đủ nội dung TQM, chỉ không chiếm 3 dòng trên mọi trang.
// showSteps: trang có thanh luồng việc riêng — phần xổ ra hiện các bước quy trình hồ sơ thay cho khối bước riêng.
export function TqmPrincipleLine({ purpose, workflow, principle, related }: { purpose: string; workflow: string[]; principle?: string; related: { label: string; href: string }[]; showSteps?: boolean }) {
  const hasMore = workflow.length > 0 || (!!principle && principle !== purpose) || related.length > 0;
  return <details className="tqm-principle-line">
    <summary><b>Quản lý theo quá trình</b><span className="tqm-principle-purpose">{purpose}</span>{hasMore ? <span className="tqm-principle-more">Quy trình & liên kết</span> : null}</summary>
    {hasMore ? <div className="tqm-principle-body">
      {workflow.length ? <span className="tqm-principle-steps">Quy trình hồ sơ ({workflow.length} bước): {workflow.join(" → ")}</span> : null}
      {principle && principle !== purpose ? <span className="tqm-principle-rule">{principle}</span> : null}
      {related.length ? <span className="tqm-principle-meta">Liên kết: {related.map((x, i) => <span key={x.href + x.label}>{i ? ", " : ""}<Link href={x.href}>{x.label}</Link></span>)}</span> : null}
    </div> : null}
  </details>;
}
