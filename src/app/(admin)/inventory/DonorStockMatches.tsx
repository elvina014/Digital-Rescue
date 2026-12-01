import Link from "next/link";
import { CANDIDATE_STATUS_LABEL } from "@/app/(admin)/donors/labels";
import type { DonorPartRow } from "./donorSearch";

/** 검색어와 맞는 Donor 보관 부품 (미적출) — 재고 수량·통계에는 포함하지 않는다 (Phase 4.2) */
export default function DonorStockMatches({ query, parts }: { query: string; parts: DonorPartRow[] }) {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const matches = parts.filter((p) => p.text.includes(q));
  if (!matches.length) return null;

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-amber-200 bg-white">
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-2">
        <h3 className="text-sm font-semibold text-amber-900">Donor 보관 부품 (미적출) {matches.length}건</h3>
        <p className="text-xs text-amber-800">아직 기기에 붙어 있는 부품입니다. 재고 수량에는 포함되지 않으며, 필요하면 Donor 상세에서 적출 입고하세요.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50">
            <tr>
              <th className="px-4 py-2 font-semibold text-gray-600">Donor</th>
              <th className="px-4 py-2 font-semibold text-gray-600">기기</th>
              <th className="px-4 py-2 font-semibold text-gray-600">부품</th>
              <th className="px-4 py-2 font-semibold text-gray-600">상태</th>
              <th className="px-4 py-2 font-semibold text-gray-600">보관 위치</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {matches.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-2 font-mono">
                  <Link href={`/donors/${p.donorId}`} className="text-blue-700 hover:underline">{p.donorNo}</Link>
                </td>
                <td className="px-4 py-2 text-gray-700">{p.device}</td>
                <td className="px-4 py-2 font-medium text-gray-900">{p.description}</td>
                <td className="px-4 py-2 text-gray-600">{CANDIDATE_STATUS_LABEL[p.status] ?? p.status}</td>
                <td className="px-4 py-2 font-mono text-gray-600">{p.location ?? "미지정"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
