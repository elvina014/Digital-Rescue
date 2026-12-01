# Phase 4.2 — Donor 등록 시 적출 후보 체크박스 + 기기 모델명으로 재고 검색 — PLAN

Status: **APPROVED by Brad 2026-12-01 (rev.2; conditions below recorded per R11 before implementation).**
rev.2 changes after Brad's feedback: CPU 팬·GPU 팬 추가, 케이스 색상 입력, 모두 체크/해제,
자체 모델명이 없는 부품은 노트북 모델명과 함께 저장, 재고 관리에서 모델명(예: `14irh8`)으로 검색하면 그 기기의 부품이 한 번에 보이게.

Branch: `feat/repair-intelligence`. Dev target: local Docker Supabase (only for regression tests; this plan has **no migration**).

## 승인 조건 (Brad, R11)

승인 메시지: "APPROVED" (2026-12-01, 추가 조건 없음). 아래 본문과 충돌하면 이 절이 우선한다.

- 계획서 rev.2 본문 그대로 승인. §9 결정 D1–D9는 추천안대로 확정된다.
- rev.2에 반영된 Brad의 요청(2026-12-01): CPU 팬·GPU 팬 추가, 케이스 색상 입력, 모두 체크/해제,
  자체 모델명이 없는 부품(키보드·터치패드 등)은 노트북 모델명과 함께 저장·검색, 재고 관리에서 모델명(예: `14irh8`)으로 검색하면 해당 기기의 재고를 한 번에 확인.
- DB 스키마·함수·RLS 변경 없음 (마이그레이션 없음). 개발 대상은 로컬만. push·merge·배포 없음 (R3, R7).
- 진행: 구현 → 로컬 검증 → `phase-4.2-report.md` → 로컬 커밋 후 커밋 해시와 브랜치명을 보고하고 멈춘다.

---

## 0. Current state (checked 2026-12-01: repo + production SELECT-only)

- Donor 등록 경로는 두 가지:
  1. 접수 폐기 → Donor 전환: `src/components/common/DonorConvertForm.tsx` → `convertToDonorAction` → RPC `donor_convert_from_ticket`
  2. 매장 보관 기기 등록: `src/app/(admin)/donors/new/StoreDonorForm.tsx` → `registerStoreDonorAction` → RPC `donor_register_store_device`
- 두 경로 모두 등록 후 상세 페이지(`/donors/{id}`)에서 `CandidateForm`으로 후보를 하나씩 손으로 입력한다.
- `donor_part_candidates` INSERT는 RLS로 이미 허용된다 (ADMIN/MANAGER/TECHNICIAN/EXPERT_REPAIR, Donor `AVAILABLE`).
  INSERT 가능한 열: `donor_id, description, part_spec_id, quantity, condition_estimate, status, note, category_id, return_*`.
- 적출 입고(`donor_extract_part` → `ri_inbound_extracted_part`)는 후보의 **카테고리 / 사양 / 제품명 / 용량(≤50자)**으로
  `inventory_specs`·`inventory_products`를 이름으로 찾거나 만들고, 1개 단위 USED 품목을 만든다. 후보의 `inventory_item_id`에 첫 품목이 기록된다.
  `ExtractForm`은 후보에 저장된 `category_id`·`return_*`를 기본값으로 쓰고, 없으면 빈칸이다.
- 재고 관리(`/inventory`, ADMIN/MANAGER)의 검색은 화면에서 라벨·카테고리·사양·제품명·용량 문자열을 비교한다.
  **Donor 안에 있는 (아직 적출하지 않은) 부품은 재고 관리에 나오지 않는다.** 어느 Donor에서 나온 품목인지도 검색되지 않는다.
- 운영 재고의 실제 입력 예 (production SELECT): 액정 `IPS / 14.0" / LP140WF9-SPM1`, `IPS / 13.3" / NT900X 블루 액정+상판`.
  부품 자체 번호나 기기 모델은 주로 **용량** 칸에 들어간다.
- 재고 카테고리: RAM, 저장장치, 배터리, 액정, 소프트웨어, 노트북 키보드, 데스크탑, 랜카드, 메인보드, 기타, 케이스.
  **터치패드·팬 카테고리는 없다** → `기타` (D4).
- 상세 페이지에서 이미 되는 것: 후보 추가·삭제·사용 불가 전환·입고 요청·입고. 기기 정보 수정은 ADMIN/MANAGER만 가능하다 (브랜드·모델명·태그·보관 상태·메모·표준 모델/보드·취득 정보).
  안 되는 것: 보관 위치 변경 (`/scan`에서만), 기기 종류 변경, 후보 수정.

## 1. Goal and acceptance

**Goal.**
(1) 등록할 때 체크박스로 고른 부품이 바로 적출 후보가 된다.
(2) 자체 모델명이 없는 부품(케이스·키보드·터치패드·팬)은 노트북 브랜드·모델명과 함께 저장된다.
(3) 재고 관리에서 `14irh8`처럼 모델명으로 검색하면, 그 기기에서 이미 적출한 재고와 아직 Donor 안에 있는 부품이 **한 화면에 함께** 나온다.

**Acceptance**
1. 두 등록 화면(노트북일 때)에 체크박스가 있다: 케이스 A·B·C·D, 액정, 메인보드, 배터리, 키보드, 터치패드, CPU 팬, GPU 팬.
   메모리·저장장치는 없다. **모두 체크 / 모두 해제** 버튼이 있다.
2. 체크한 케이스 항목에는 색상 입력칸이 나온다 (선택, 20자 이내). 색상은 후보 설명에 들어간다 (예: `케이스 A · 실버`).
3. 체크한 부품마다 후보 1건이 생긴다: 수량 1, 상태 미확인, 적출 가능. 카테고리는 미리 채운다 (D4).
4. 체크한 부품이 있으면 모델명이 필수다 (`모델명을 입력해 주세요. 적출 부품을 모델명으로 찾을 때 사용합니다.`).
5. 적출 입고 화면은 비어 있는 값을 Donor 정보로 미리 채운다. 이 값은 그대로 저장할 수도 있고 고칠 수도 있다:
   - 사양 = Donor 브랜드, 제품명 = Donor 모델명, 용량 = 후보 설명 (예: `레노버 / 14IRH8 / 케이스 A 실버`)
   - 액정·배터리·메인보드는 사양·제품명·용량을 비워 두고 부품 자체 번호를 입력하게 안내한다. 기존 입력 방식 그대로이다 (D7).
6. 재고 관리 검색에서 다음이 모두 나온다:
   - 제품명·용량 등에 모델명이 들어 있는 품목 (기존 검색)
   - 출처 Donor의 브랜드·모델명·표준 모델·D번호가 검색어와 맞는 품목. 이 경우 액정·배터리처럼 자체 번호로 저장한 품목도 나온다. 목록에 `출처 D-xxxx` 표시
   - 검색어와 맞는 Donor의 **미적출 부품**. 별도 섹션 "Donor 보관 부품 (미적출)"에 D번호·부품·상태·보관 위치를 보여 주고, Donor 상세 페이지로 연결한다
7. 후보 저장이 실패해도 Donor 등록은 유지된다. 이때 한국어 경고를 보여 주고 상세 페이지로 이동하며, 거기서 손으로 추가할 수 있다.
8. 상세 페이지에서는 지금처럼 후보를 추가·제거하고 기기 정보를 수정할 수 있다. 여기에 보관 위치 변경을 더한다 (D6).
9. DB 스키마·함수·RLS는 바꾸지 않는다. 기존 pgTAP은 전부 통과해야 한다.

## 2. What is NOT changed

- DB 테이블·열·제약·RLS·함수·뷰 모두 변경 없음 → 마이그레이션·롤백 SQL·타입 재생성 없음.
- 적출 입고 RPC와 재고 수량 로직 (P5, P7). 적출 전에는 재고 수량이 바뀌지 않는다.
  Donor 부품은 재고 관리에서 **별도 섹션**에만 보이고 재고 수량·통계에는 들어가지 않는다.
- 부품·기기 검색(`/lookup`, 표준 모델 기반), 구매 가드, VECTOR, 라벨/QR.
- 기존 재고 품목의 이름(데이터) — 바꾸지 않는다 (R9).

## 3. Design

### 3.1 프리셋 — `src/app/(admin)/donors/labels.ts`

```ts
/** 등록 시 체크박스로 고르는 적출 후보 (Phase 4.2). 메모리·저장장치는 보관 전 미리 적출하므로 제외.
 *  ownModel: 부품 자체 번호가 있는 부품 → 적출 입고 시 사양·제품명·용량을 비워 둔다 (D7) */
export const CANDIDATE_PRESETS = [
  { key: "CASE_A",   label: "케이스 A", hint: "상판 커버", category: "케이스",       color: true },
  { key: "CASE_B",   label: "케이스 B", hint: "액정 베젤", category: "케이스",       color: true },
  { key: "CASE_C",   label: "케이스 C", hint: "팜레스트",  category: "케이스",       color: true },
  { key: "CASE_D",   label: "케이스 D", hint: "하판",      category: "케이스",       color: true },
  { key: "LCD",      label: "액정",                        category: "액정",         ownModel: true },
  { key: "BOARD",    label: "메인보드",                    category: "메인보드",     ownModel: true },
  { key: "BATTERY",  label: "배터리",                      category: "배터리",       ownModel: true },
  { key: "KEYBOARD", label: "키보드",                      category: "노트북 키보드" },
  { key: "TOUCHPAD", label: "터치패드",                    category: "기타" },
  { key: "CPU_FAN",  label: "CPU 팬",                      category: "기타" },
  { key: "GPU_FAN",  label: "GPU 팬",                      category: "기타" },
] as const;
```
후보 설명 = `label` + (색상 있으면 ` · {색상}`). 예: `케이스 A · 실버`, `CPU 팬`.

### 3.2 공용 체크리스트 — 신규 `src/components/common/DonorPartChecklist.tsx` (< 90줄)

- value: `{ key: string; color: string }[]`, `onChange`.
- 제목 "활용 가능한 부품 (적출 후보로 등록)" + 버튼 **모두 체크** / **모두 해제**.
- 3열 그리드 체크박스. 케이스는 체크하면 옆에 색상 입력칸 (placeholder "색상 (선택)", 20자 이내).
- 안내: "메모리·저장장치는 보관 전에 적출하므로 목록에 없습니다. 나머지는 상세 페이지에서 추가할 수 있습니다."
- `StoreDonorForm`, `DonorConvertForm`에서 같이 사용한다. 기기 종류가 노트북일 때만 보이고, 다른 종류로 바꾸면 선택을 비운다 (D5).

### 3.3 Server actions — `src/app/(admin)/donors/actions.ts`

- 내부 `insertPresetCandidates(supabase, donorId, parts)`:
  - key를 `CANDIDATE_PRESETS`로 검증하고, 모르는 key와 중복은 버린다. 색상은 trim하고 20자 이내만 받으며 `color: true`인 항목에만 붙인다.
  - `inventory_categories`에서 프리셋 카테고리 이름으로 `id`를 찾는다. 없으면 `null`이다.
  - **배열 INSERT 한 문장**으로 후보를 만든다. 들어가는 값은 `description`, `quantity 1`, `condition_estimate 'UNTESTED'`, `status 'AVAILABLE'`, `category_id`이다.
    `return_*`는 저장하지 않는다. 모델명이 나중에 바뀌어도 낡은 값이 남지 않도록, 입고 화면에서 그때의 Donor 정보로 채운다 (3.4).
- `registerStoreDonorAction`·`convertToDonorAction`의 input에 `parts: { key: string; color: string }[]`를 추가한다.
  `parts`가 있고 모델명이 비어 있으면 거부한다 (Acceptance 4). RPC가 성공한 뒤 `insertPresetCandidates`를 부른다.
- 후보 저장이 실패하면 `{ success: true, donorId, donorNo, warning: "Donor는 등록되었지만 적출 후보 부품 저장에 실패했습니다. 상세 페이지에서 직접 추가해 주세요." }`를 돌려준다.

**왜 RPC를 바꾸지 않는가 (D1).** 후보는 재고가 아니라 잠재 재고라서 R5(재고 트랜잭션)의 대상이 아니다.
등록 RPC를 바꾸면 R2 예외, 마이그레이션, 롤백, pgTAP 수정이 필요하다. 부분 실패(Donor만 생성)는 상세 페이지에서 바로 복구된다.

### 3.4 적출 입고 기본값 — `src/app/(admin)/donors/[id]/ExtractForm.tsx`, `CandidateList.tsx`, `page.tsx`

- 상세 페이지가 Donor의 `brand`, 모델명(`model_text`이 없으면 표준 모델 이름)을 `CandidateList` → `ExtractForm`으로 넘긴다.
- `ExtractForm`의 초기값은 후보에 저장된 `return_*`를 먼저 쓴다. 비어 있으면 아래 값을 쓴다:
  - 부품 자체 번호가 있는 부품(설명이 `액정`/`메인보드`/`배터리`로 시작하거나 카테고리가 액정·배터리·메인보드): 빈칸.
    안내 문구는 "부품 자체 모델명(예: LP140WF9-SPM1)을 입력하세요"이다.
  - 그 밖의 부품(손으로 추가한 후보 포함): 사양 = 브랜드, 제품명 = 모델명, 용량 = 후보 설명(50자에서 자름).
- 값은 언제든 고칠 수 있다. 입고 요청·입고 흐름과 RPC는 그대로다.
- 결과 예: Lenovo 14IRH8 Donor의 케이스 A → 재고 `케이스 / 레노버 / 14IRH8 / 케이스 A 실버`. 재고 검색에서 `14irh8`로 찾을 수 있다.

### 3.5 재고 관리 검색 — `src/app/(admin)/inventory/page.tsx`, `InventoryClient.tsx`, 신규 `DonorStockMatches.tsx`

- `page.tsx`에서 조회 2개를 추가한다 (기존 `Promise.all`, 세션 클라이언트, RLS SELECT는 이미 허용):
  1. 출처 맵: `donor_part_candidates`에서 `status = 'EXTRACTED'`이고 `inventory_item_id`가 있는 행 + Donor `donor_no, brand, model_text`, 표준 모델 이름.
     첫 품목 id만 기록되므로, 수량 2 이상 후보의 나머지 품목은 출처 검색 대상이 아니다 (§7 위험).
  2. 미적출 Donor 부품: 뷰 `donor_potential_stock` (보관중 Donor, 적출 가능/입고 요청 후보) + 보관 위치 코드는 `donor_devices.storage_locations`.
- `InventoryClient` 검색은 기존 5개 필드에 **출처 Donor 문자열**(`D-xxxx 브랜드 모델명 표준모델`)을 더한다. 출처가 있는 품목에는 `출처 D-xxxx` 배지(Donor 상세 링크)를 붙인다.
- 신규 `DonorStockMatches.tsx` (< 100줄): 검색어가 있을 때만 품목 표 아래에 "Donor 보관 부품 (미적출) N건"을 보여 준다.
  - 비교 대상은 D번호·브랜드·모델명·표준 모델·보드 번호·후보 설명이다.
  - 열: D번호(링크) · 기기 · 부품 · 상태 · 보관 위치.
  - 이 행은 재고 수량·통계·페이지 수에 넣지 않는다.
- 검색어는 대소문자를 구분하지 않는 부분 일치(기존 방식)다. `14irh8`은 `IdeaPad Slim 5 14IRH8`과 맞는다.

### 3.6 상세 페이지 — 보관 위치 변경 (D6-a)

- `donors/[id]/page.tsx`: ADMIN/MANAGER에게 기존 `LocationSelect`(`kind="DONOR"`, 기존 RPC `set_storage_location`)를 보여 준다. 활성 위치 목록을 조회하는 쿼리 1건을 추가한다.
- 기기 종류 변경(열 UPDATE 권한 없음 → 마이그레이션 필요)과 후보 인라인 수정은 범위에서 제외한다.

## 4. Files

- New: `src/components/common/DonorPartChecklist.tsx`, `src/app/(admin)/inventory/DonorStockMatches.tsx`, `docs/repair-intelligence/phases/phase-4.2-report.md`
- Changed:
  - `src/app/(admin)/donors/labels.ts` — `CANDIDATE_PRESETS`
  - `src/app/(admin)/donors/actions.ts` — `insertPresetCandidates`, `parts` in two actions, model-required check, `warning`
  - `src/app/(admin)/donors/new/StoreDonorForm.tsx` — checklist, warning (142 → ~170줄)
  - `src/components/common/DonorConvertForm.tsx` — checklist, warning. 노트북 판정에 필요하면 호출부에서 `deviceType`을 넘기는 한 줄만 바꾼다
  - `src/app/(admin)/donors/[id]/page.tsx`, `CandidateList.tsx`, `ExtractForm.tsx` — 입고 기본값, 보관 위치
  - `src/app/(admin)/inventory/page.tsx`, `InventoryClient.tsx` — 출처 맵·Donor 부품 조회, 검색 필드, 출처 배지
    (`InventoryClient`는 이미 666줄이다. 이번 변경은 ~20줄이고, 새 UI는 별도 컴포넌트로 뺀다)
  - `docs/repair-intelligence/02-roadmap.md` — Phase 4.2 항목
- **No** migration, rollback SQL, or type regeneration.

## 5. Test plan

### A. Regression (local Docker)
- `npx supabase db reset` → 기존 pgTAP 전부 통과. 스키마를 바꾸지 않으므로 새 pgTAP은 없다.

### B. E2E (local stack + `next dev`, seed accounts; temporary `.env.development.local` deleted afterwards)
1. MANAGER: 매장 보관 등록 → 노트북 / 레노버 / `IdeaPad Slim 5 14IRH8`.
   - **모두 체크** → 11개 체크, **모두 해제** → 0개
   - 케이스 A(실버)·D·키보드·CPU 팬·액정을 체크해 등록 → 후보 5건 (`케이스 A · 실버`, `케이스 D`, `키보드`, `CPU 팬`, `액정`), 카테고리 미리 선택
2. 모델명을 비우고 체크해서 등록 → 한국어 경고, 등록되지 않음. 체크 없이 모델명 없이 등록 → 지금처럼 등록됨.
3. 기기 종류가 데스크탑이면 체크리스트가 숨겨진다. 노트북에서 체크한 뒤 데스크탑으로 바꾸고 등록하면 후보 0건.
4. 접수 폐기 → Donor 전환(노트북 접수)에서 체크 → 후보 생성.
5. 적출 입고:
   - 케이스 A → 기본값 `레노버 / IdeaPad Slim 5 14IRH8 / 케이스 A · 실버`로 입고
   - 액정 → 빈칸에 `IPS / 14.0" / LP140WF9-SPM1` 입력 후 입고
6. 재고 관리에서 `14irh8` 검색:
   - 품목 표에 케이스 A(제품명으로 일치)와 액정(출처 Donor로 일치, `출처 D-xxxx`)이 나온다
   - "Donor 보관 부품 (미적출)"에 케이스 D·키보드·CPU 팬이 나온다
   - 재고 통계 수치는 바뀌지 않는다
7. 상세 페이지 정보 수정에서 모델명을 바꾼 뒤 키보드 입고 화면을 열면 바뀐 모델명이 기본값이다.
8. 상세 페이지: 후보 추가·삭제, 기기 정보 저장, 보관 위치 변경 → 재고 관리의 Donor 부품 섹션에 새 위치가 보인다. TECHNICIAN에게는 위치 선택이 보이지 않는다.
9. 후보 저장 실패 시뮬레이션 (예: 개발 중 임시로 action에서 실패 반환) → Donor는 생성되고, 경고가 보이며, 상세 페이지로 이동한다. 시뮬레이션 코드는 커밋하지 않는다.

### C. Static
- `npm run typecheck`, `npm run lint`, `npm run build`.

## 6. Implementation order (after APPROVED)
1. 승인 조건 기록·커밋 (R11).
2. labels → checklist → actions → 두 등록 폼 → 상세(입고 기본값·위치) → 재고 관리 검색.
3. 정적 검사 → pgTAP 회귀 → E2E → `phase-4.2-report.md` → 로컬 커밋 (R7) → 한국어 보고 후 정지.

## 7. Risks
- **브랜드 표기 혼재** ("레노버" / "Lenovo"): 사양 이름이 브랜드별로 갈라질 수 있다. 모델명 검색에는 영향이 없다. 입고 화면에서 고칠 수 있다.
- **출처 맵은 첫 품목만**: `donor_part_candidates.inventory_item_id`는 첫 품목만 가리킨다. 수량 2 이상 후보의 나머지 품목은 이름(제품명=모델명)으로만 검색된다.
  프리셋 후보는 모두 수량 1이라 영향이 없다. 완전한 연결은 스키마 변경이 필요하므로 범위 밖이다.
- **재고 관리 조회량 증가**: Donor 후보·출처 조회 2건. 현재 Donor 수가 적어 무시할 수준이다. 많아지면 서버 검색으로 바꾼다 (범위 밖).
- **부분 실패** (Donor만 생성): 경고 + 상세 페이지에서 수동 추가로 복구. 데이터 손실 없음.
- **자체 번호 부품 판정이 설명/카테고리 기반**: 판정이 틀려도 기본값이 채워지거나 비는 차이뿐이고, 저장 전에 고칠 수 있다.

## 8. Out of scope
- 메모리·저장장치 프리셋, 노트북 외 기기용 프리셋, 프리셋 편집 화면.
- 기기 종류 변경, 후보 인라인 수정.
- `/lookup`(표준 모델 기반 부품 검색)에 자유 텍스트 모델 검색 추가.
- 기존 재고 품목 이름 일괄 정리.

## 9. Decisions (Brad) — 추천안 표시
- **D1 구현 방식:** 앱만 변경 (등록 RPC 성공 후 후보를 한 문장으로 insert). 대안은 RPC 변경(R2 예외 + 마이그레이션).
- **D2 적용 화면:** 매장 보관 등록 + 접수 폐기 → Donor 전환 둘 다.
- **D3 체크박스:** 케이스 A(상판 커버)/B(액정 베젤)/C(팜레스트)/D(하판), 액정, 메인보드, 배터리, 키보드, 터치패드, CPU 팬, GPU 팬.
  기본값은 모두 해제, 모두 체크/해제 버튼. 케이스만 색상 입력 (각 케이스마다 따로).
- **D4 카테고리:** 케이스→케이스, 액정→액정, 메인보드→메인보드, 배터리→배터리, 키보드→노트북 키보드, 터치패드·CPU 팬·GPU 팬→기타.
- **D5 표시 조건:** 기기 종류가 노트북일 때만.
- **D6 상세 페이지:** (a) 보관 위치 변경 추가 **예**, (b) 기기 종류 변경 **아니오**, (c) 후보 인라인 수정 **아니오**.
- **D7 모델명 연동 부품:** 케이스 A–D, 키보드, 터치패드, CPU 팬, GPU 팬 (+ 손으로 추가한 기타 후보) → 입고 시 `브랜드 / 모델명 / 부품명`.
  액정·배터리·메인보드는 자체 번호로 입력하지만, 출처 Donor 연결로 모델명 검색에도 나온다.
- **D8 체크 시 모델명 필수:** 예.
- **D9 검색 위치:** 재고 관리(`/inventory`) 검색창 하나에서 재고 품목 + 출처 Donor + 미적출 Donor 부품을 같이 보여 준다.
