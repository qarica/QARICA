import { revalidateTag, unstable_cache } from "next/cache";

// Các hàm tổng hợp DMKT (đối chiếu, thống kê phạm vi, dashboard) tốn 0,8–2,5 giây mỗi lần trên ~9.200 kỹ thuật.
// Số liệu chỉ đổi khi có thao tác ghi/nhập → lưu tạm theo tổ chức; mọi route ghi gọi invalidateTechniqueAggregates().
const TTL_SECONDS = 120;
export const techniqueAggTag = (organizationId: string) => `technique-agg:${organizationId}`;

type RpcResult = { data: unknown; error: { message: string } | null };
type Admin = { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<RpcResult> };

export async function cachedTechniqueRpc(admin: Admin, fn: string, organizationId: string): Promise<RpcResult> {
  try {
    const data = await unstable_cache(async () => {
      const res = await admin.rpc(fn, { p_organization_id: organizationId });
      if (res.error) throw new Error(res.error.message); // lỗi không được lưu tạm
      return res.data ?? null;
    }, ["technique-agg", fn, organizationId], { revalidate: TTL_SECONDS, tags: [techniqueAggTag(organizationId)] })();
    return { data, error: null };
  } catch (e) {
    return { data: null, error: { message: e instanceof Error ? e.message : "Không đọc được số liệu." } };
  }
}

export function invalidateTechniqueAggregates(organizationId: string | null | undefined) {
  if (organizationId) revalidateTag(techniqueAggTag(organizationId));
}
