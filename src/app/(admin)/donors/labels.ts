/** Donor 기기 화면 공용 라벨·타입 */

export const DONOR_STATUS_LABEL: Record<string, string> = {
  AVAILABLE: "보관중",
  DEPLETED: "적출 완료",
  SCRAPPED: "폐기",
};

export const CANDIDATE_STATUS_LABEL: Record<string, string> = {
  AVAILABLE: "적출 가능",
  REQUESTED: "입고 요청",
  EXTRACTED: "입고 완료",
  UNUSABLE: "사용 불가",
};

export const CONDITION_LABEL: Record<string, string> = {
  GOOD: "양호",
  UNTESTED: "미확인",
  FAULTY: "불량",
};

export const CONSENT_TEXT = "고객이 기기 소유권 포기(폐기 위임)에 동의했음을 확인했습니다.";

/** Donor 출처 (Phase 4.1) */
export const ORIGIN_LABEL: Record<string, string> = {
  TICKET_DISPOSAL: "접수 폐기 전환",
  STORE_STOCK: "매장 보관",
};

/** 매장 보관 기기 등록 시 필수 확인 문구 (Phase 4.1 D6) */
export const OWNED_TEXT = "이 기기는 회사 소유이며 고객이 맡긴 기기가 아님을 확인했습니다.";

export const PII_HINT = "고객 이름·연락처 등 개인정보는 지우고 저장하세요.";

/** 적출 입고 시 기존 재고 분류로 들어갈 값 (적출품 등록과 같은 입력) */
export interface InboundInput {
  categoryId: string | null;
  returnSpec: string;
  returnName: string;
  returnCapacity: string;
}

export interface CandidateRow {
  id: string;
  description: string;
  quantity: number;
  condition_estimate: string;
  status: string;
  note: string | null;
  part_spec_id: string | null;
  partSpecLabel: string | null;
  category_id: string | null;
  categoryName: string | null;
  return_spec: string | null;
  return_name: string | null;
  return_capacity: string | null;
  extracted_at: string | null;
  inventory_item_id: string | null;
}

export const DONOR_EDIT_ROLES = ["ADMIN", "MANAGER"];
export const DONOR_STAFF_ROLES = ["ADMIN", "MANAGER", "TECHNICIAN", "EXPERT_REPAIR"];

/**
 * 등록 시 체크박스로 고르는 적출 후보 (Phase 4.2). 메모리·저장장치는 보관 전 미리 적출하므로 제외.
 * category: 미리 채울 재고 카테고리 이름 (없으면 null로 저장)
 * ownModel: 부품 자체 번호가 있는 부품 → 적출 입고 시 사양·제품명·용량을 기기 모델로 채우지 않는다 (D7)
 */
export interface CandidatePreset {
  key: string;
  label: string;
  hint?: string;
  category: string;
  color?: boolean;
  ownModel?: boolean;
}

export const CANDIDATE_PRESETS: CandidatePreset[] = [
  { key: "CASE_A", label: "케이스 A", hint: "상판 커버", category: "케이스", color: true },
  { key: "CASE_B", label: "케이스 B", hint: "액정 베젤", category: "케이스", color: true },
  { key: "CASE_C", label: "케이스 C", hint: "팜레스트", category: "케이스", color: true },
  { key: "CASE_D", label: "케이스 D", hint: "하판", category: "케이스", color: true },
  { key: "LCD", label: "액정", category: "액정", ownModel: true },
  { key: "BOARD", label: "메인보드", category: "메인보드", ownModel: true },
  { key: "BATTERY", label: "배터리", category: "배터리", ownModel: true },
  { key: "KEYBOARD", label: "키보드", category: "노트북 키보드" },
  { key: "TOUCHPAD", label: "터치패드", category: "기타" },
  { key: "CPU_FAN", label: "CPU 팬", category: "기타" },
  { key: "GPU_FAN", label: "GPU 팬", category: "기타" },
];

export const PRESET_COLOR_MAX = 20;

/** 체크리스트 선택값: 프리셋 key + (케이스만) 색상 */
export interface PickedPart {
  key: string;
  color: string;
}

/** 체크리스트를 보여 줄 기기 종류 (D5) */
export const CHECKLIST_DEVICE_TYPE = "노트북";

/** 후보 설명 = 프리셋 이름 (+ " · 색상") */
export function presetDescription(p: CandidatePreset, color: string): string {
  const c = p.color ? color.trim().slice(0, PRESET_COLOR_MAX) : "";
  return c ? `${p.label} · ${c}` : p.label;
}

/** 자체 번호가 있는 부품인지 (액정·메인보드·배터리) — 후보 설명 또는 카테고리로 판정 */
const OWN_MODEL_PRESETS = CANDIDATE_PRESETS.filter((p) => p.ownModel);
export function isOwnModelPart(description: string, categoryName: string | null): boolean {
  return OWN_MODEL_PRESETS.some((p) => description.trim().startsWith(p.label) || categoryName === p.category);
}
