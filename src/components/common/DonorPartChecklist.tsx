"use client";

import { CANDIDATE_PRESETS, PRESET_COLOR_MAX, type PickedPart } from "@/app/(admin)/donors/labels";

const btnCls = "rounded border border-gray-300 px-2 py-0.5 text-xs text-gray-700 hover:bg-gray-50";

/** Donor 등록 시 활용 가능한 부품 체크리스트 (Phase 4.2) — 체크한 부품이 적출 후보로 등록된다 */
export default function DonorPartChecklist({ value, onChange }: { value: PickedPart[]; onChange: (next: PickedPart[]) => void }) {
  const picked = new Map(value.map((p) => [p.key, p.color]));

  function toggle(key: string, on: boolean) {
    onChange(on ? [...value, { key, color: "" }] : value.filter((p) => p.key !== key));
  }

  function setColor(key: string, color: string) {
    onChange(value.map((p) => (p.key === key ? { ...p, color } : p)));
  }

  return (
    <fieldset className="rounded-lg border border-gray-200 p-3">
      <legend className="px-1 text-xs font-semibold text-gray-700">활용 가능한 부품 (적출 후보로 등록)</legend>
      <div className="mb-2 flex gap-2">
        <button type="button" className={btnCls}
          onClick={() => onChange(CANDIDATE_PRESETS.map((p) => ({ key: p.key, color: picked.get(p.key) ?? "" })))}>
          모두 체크
        </button>
        <button type="button" className={btnCls} onClick={() => onChange([])}>모두 해제</button>
        <span className="self-center text-xs text-gray-500">{value.length}개 선택</span>
      </div>
      <div className="grid gap-x-4 gap-y-1.5 sm:grid-cols-3">
        {CANDIDATE_PRESETS.map((p) => {
          const checked = picked.has(p.key);
          return (
            <div key={p.key} className="flex items-center gap-2 text-sm text-gray-800">
              <label className="flex shrink-0 items-center gap-1.5">
                <input type="checkbox" checked={checked} onChange={(e) => toggle(p.key, e.target.checked)} className="h-4 w-4" />
                {p.label}
                {p.hint && <span className="text-xs text-gray-400">({p.hint})</span>}
              </label>
              {p.color && checked && (
                <input value={picked.get(p.key) ?? ""} maxLength={PRESET_COLOR_MAX} onChange={(e) => setColor(p.key, e.target.value)}
                  placeholder="색상 (선택)" aria-label={`${p.label} 색상`}
                  className="w-24 min-w-0 rounded border border-gray-300 px-1.5 py-0.5 text-xs focus:border-blue-500 focus:outline-none" />
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-gray-500">
        메모리·저장장치는 보관 전에 적출하므로 목록에 없습니다. 나머지는 상세 페이지에서 추가할 수 있습니다.
      </p>
    </fieldset>
  );
}
