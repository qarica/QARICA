import type { PresetChild, PresetData, PresetKey, PresetParent } from "./criteria-presets-meta";
export * from "./criteria-presets-meta";

export async function loadPresetData(key: PresetKey): Promise<PresetData> {
  const mod = key === "tccs-01-2026"
    ? await import("../data/criteria-presets/tccs-01-2026.json")
    : key === "ksnk-lao-2026"
      ? await import("../data/criteria-presets/ksnk-lao-2026.json")
      : await import("../data/criteria-presets/bv20-2026.json");
  return (mod as any).default as PresetData;
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export function parentRow(versionId: string, p: PresetParent) {
  return {
    criteria_version_id: versionId, code: p.code, title: p.title, description: p.description, sequence_no: p.seq,
    chapter_code: p.chapter_code, chapter_name: p.chapter_name, part_name: p.part_name, group_name: p.group_name,
    standard_code: p.standard_code, standard_name: p.standard_name, level_descriptions: p.level_descriptions,
    item_type: "CRITERION", is_active: true,
  };
}

export function childRow(versionId: string, parent: PresetParent, parentId: string, c: PresetChild, deptIdByName?: Map<string, string>) {
  return {
    criteria_version_id: versionId, code: c.code, title: c.title, sequence_no: c.seq,
    chapter_code: parent.chapter_code, chapter_name: parent.chapter_name, part_name: parent.part_name, group_name: parent.group_name,
    standard_code: parent.standard_code, standard_name: parent.standard_name,
    maturity_level: c.level, item_no: c.item_no, assessment_method: c.method, evidence_hint: c.evidence,
    update_flag: c.flag, source_page: c.page, parent_criteria_item_id: parentId, item_type: "SUBITEM", is_active: true,
    ...(deptIdByName ? { owner_department_id: (c.lead && deptIdByName.get(c.lead)) || null, support_department_ids: (c.support ?? []).map(n => deptIdByName.get(n)).filter((x): x is string => !!x) } : {}),
  };
}
