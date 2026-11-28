import { photoLinks } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export type PhotoRecordType = "livestock_record" | "expense" | "health_dose";

/** Photo links for a list of records: record id -> short-lived image link. */
export async function loadPhotos(farmId: string, recordType: PhotoRecordType, recordIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const ids = recordIds.filter(Boolean);
  if (ids.length === 0) return out;
  const supabase = await createClient();
  const { data } = await supabase
    .from("attachments")
    .select("record_id, path")
    .eq("farm_id", farmId)
    .eq("record_type", recordType)
    .in("record_id", ids.slice(0, 200))
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  const links = await photoLinks((data ?? []).map((a) => a.path));
  for (const a of data ?? []) {
    const url = links.get(a.path);
    if (url && !out.has(a.record_id)) out.set(a.record_id, url);
  }
  return out;
}
