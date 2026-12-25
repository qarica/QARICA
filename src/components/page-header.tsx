import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { Icon } from "@/components/icon";

// Trải phẳng <>...</> để đếm đúng từng nút thao tác.
function flatActions(node: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  Children.forEach(node, (child) => {
    if (child === null || child === undefined || child === false || child === "") return;
    if (isValidElement(child) && child.type === Fragment) out.push(...flatActions((child as ReactElement<{ children?: ReactNode }>).props.children));
    else out.push(child);
  });
  return out;
}

function isPrimary(node: ReactNode) {
  if (!isValidElement(node)) return false;
  const cls = String((node.props as { className?: string })?.className ?? "");
  return /\bprimary\b/.test(cls);
}

export function PageHeader({title,description,actions,icon}:{eyebrow?:string;title:string;description?:string;actions?:React.ReactNode;icon?:string}){
  // Khuôn tiêu đề chung: [biểu tượng] + tiêu đề + 1 dòng mô tả + nút thao tác bên phải. `eyebrow` còn nhận để các trang cũ
  // không vỡ kiểu, nhưng không hiển thị (nó lặp tên module đã có ở sidebar/thanh tab).
  const copy = <div><h1>{title}</h1>{description?<p>{description}</p>:null}</div>;
  // Anh chọn 25/12: chỉ một nút chính nổi (nút "primary", không có thì nút cuối); các nút phụ (Xuất Excel, In, Nhập file...)
  // gom vào nút "⋯". Nút "Xuất Excel" chung của bảng (global-table-csv-export) cũng tự vào danh sách này.
  const list = flatActions(actions);
  const primaryIndex = (() => { const i = list.findIndex(isPrimary); return i >= 0 ? i : list.length - 1; })();
  const primary = list.length ? list[primaryIndex] : null;
  const rest = list.filter((_, i) => i !== primaryIndex);
  // .page-header-main carries the mobile min-width:0/width:100% safety net
  // (globals.css); without icon it used to be skipped and the bare copy div
  // had no such net, so always render it regardless of icon.
  return <div className="page-header">
    <div className="page-header-main">{icon?<span className="page-header-icon"><Icon name={icon} size={22}/></span>:null}{copy}</div>
    {list.length?<div className="page-actions">
      <details className="qarica-more">
        <summary className="button secondary" aria-label="Thao tác khác" title="Thao tác khác">⋯</summary>
        <div className="qarica-more-list" role="menu">{rest.map((node, i) => <Fragment key={i}>{node}</Fragment>)}</div>
      </details>
      {primary}
    </div>:null}
  </div>;
}
