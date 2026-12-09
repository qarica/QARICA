"use client";
import { ComponentProps, useState } from "react";
import { CriteriaSetEditorClient } from "@/components/criteria-set-editor-client";

type Props = ComponentProps<typeof CriteriaSetEditorClient>;

// Bộ lớn (TCCS ~2.100 dòng) chỉ dựng trình soạn thảo khi người dùng bấm mở,
// để trang xem cấu trúc luôn nhẹ nhưng vẫn luôn có đường sửa / tạo bản cập nhật.
export function CriteriaEditorToggle(props: Props & { defaultOpen?: boolean }) {
  const { defaultOpen, ...rest } = props;
  const [open, setOpen] = useState(!!defaultOpen);
  if (!open) {
    return (
      <section className="panel" style={{ padding: 16, display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
        <div>
          <strong>Chỉnh sửa bộ tiêu chí</strong>
          <div className="muted" style={{ fontSize: 13 }}>
            {rest.canManage ? "Mở trình soạn thảo để sửa nội dung hoặc tạo bản cập nhật mới (bản đang dùng không bị thay đổi)." : "Bạn chỉ có quyền xem bộ tiêu chí này."}
          </div>
        </div>
        {rest.canManage ? <button type="button" className="secondary-button" onClick={() => setOpen(true)}>Mở trình soạn thảo</button> : null}
      </section>
    );
  }
  return <CriteriaSetEditorClient {...rest} />;
}
