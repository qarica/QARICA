import { Tt23LookupClient } from "@/components/technique-tt23-lookup-client";
import { createClient } from "@/lib/supabase/server";

export default async function Tt23LookupPage() {
  const supabase = await createClient();
  const [a1, a2] = await Promise.all([
    supabase.rpc("qlcl_technique_tt23_chapters_v1", { p_appendix: 1 }),
    supabase.rpc("qlcl_technique_tt23_chapters_v1", { p_appendix: 2 }),
  ]);
  const toList = (d: unknown) => ((d ?? []) as any[]).map((r) => String(r.chapter));
  return <Tt23LookupClient chaptersByAppendix={{ 1: toList(a1.data), 2: toList(a2.data) }} />;
}
