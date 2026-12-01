import type { createClient } from "@/utils/supabase/server";

/** 재고 품목이 적출된 Donor (Phase 4.2) — 검색에 Donor 모델명을 더하고 출처 배지를 붙인다 */
export interface DonorSource {
  donorId: string;
  donorNo: string;
  /** 검색 비교용: D번호 브랜드 모델명 표준모델 보드 */
  text: string;
}

/** 아직 Donor 안에 있는 적출 후보 (재고 수량에는 포함하지 않는다) */
export interface DonorPartRow {
  id: string;
  donorId: string;
  donorNo: string;
  device: string;
  description: string;
  status: string;
  location: string | null;
  text: string;
}

interface DonorJoin {
  id: string;
  donor_no: string;
  brand: string;
  model_text: string | null;
  status: string;
  catalog_models: { name: string; catalog_brands: { name: string } | null } | null;
  catalog_boards: { board_number: string } | null;
  storage_locations: { code: string } | null;
}

/**
 * 재고 관리 검색용 Donor 데이터 — 후보 한 번 조회로
 * (1) 적출 입고된 품목의 출처 Donor (첫 품목만 기록됨, phase-4.2-plan §7)
 * (2) 보관 중 Donor의 미적출 후보 (donor_potential_stock 뷰와 같은 조건)
 */
export async function loadDonorSearchData(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase
    .from("donor_part_candidates")
    .select(`id, description, status, inventory_item_id,
             donor_devices!inner ( id, donor_no, brand, model_text, status,
               catalog_models ( name, catalog_brands ( name ) ), catalog_boards ( board_number ), storage_locations ( code ) )`)
    .in("status", ["AVAILABLE", "REQUESTED", "EXTRACTED"])
    .order("created_at");

  const sources: Record<string, DonorSource> = {};
  const parts: DonorPartRow[] = [];
  for (const c of data ?? []) {
    const d = c.donor_devices as unknown as DonorJoin;
    const catalog = d.catalog_models ? [d.catalog_models.catalog_brands?.name, d.catalog_models.name].filter(Boolean).join(" ") : "";
    const device = [d.brand, d.model_text].filter(Boolean).join(" ") || catalog;
    const text = [d.donor_no, d.brand, d.model_text, catalog, d.catalog_boards?.board_number].filter(Boolean).join(" ").toLowerCase();

    if (c.status === "EXTRACTED") {
      if (c.inventory_item_id) sources[c.inventory_item_id] = { donorId: d.id, donorNo: d.donor_no, text };
    } else if (d.status === "AVAILABLE") {
      parts.push({
        id: c.id, donorId: d.id, donorNo: d.donor_no, device, description: c.description, status: c.status,
        location: d.storage_locations?.code ?? null, text: `${text} ${c.description.toLowerCase()}`,
      });
    }
  }
  return { sources, parts };
}
