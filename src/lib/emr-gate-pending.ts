// Hàm thuần cho nhắc Go-live gate chưa PASS (tách riêng để test không phụ thuộc Supabase).
export function emrGatePendingSummary(items: { is_go_live_gate: boolean; status: string; evidence_url: string | null; verified_at: string | null; category: string; publish_status?: string | null }[]) {
  let missingEvidence = 0;
  let awaitingVerify = 0;
  for (const i of items) {
    if (!i.is_go_live_gate || i.status !== "DONE") continue;
    if (i.category === "BIEU_MAU" && i.publish_status === "DRAFT") continue;
    if (!(i.evidence_url || "").trim()) missingEvidence += 1;
    else if (!i.verified_at) awaitingVerify += 1;
  }
  return { missingEvidence, awaitingVerify, total: missingEvidence + awaitingVerify };
}

export function mondayKey(todayKey: string) {
  const d = new Date(`${todayKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

