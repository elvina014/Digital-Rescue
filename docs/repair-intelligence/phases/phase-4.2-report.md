# Phase 4.2 — Donor 등록 시 적출 후보 체크박스 + 기기 모델명으로 재고 검색 — REPORT

Executed 2026-12-01 on branch `feat/repair-intelligence`.
- Plan: `phase-4.2-plan.md` rev.2, APPROVED 2026-12-01 (no extra conditions). Conditions recorded per R11 **before** implementation (commit `27cf912`).
- Target: local Docker Supabase only (regression + E2E). Production: one SELECT while planning (inventory naming examples); **nothing applied**.
- **App-only change. No migration, no rollback SQL, no type regeneration** (D1).

## Result

| Acceptance | Result |
| --- | --- |
| 1. Checklist on both registration forms (laptops), 11 parts, no RAM/storage, all / none | ✅ E2E: store form shows the checklist only after 기기 종류 = 노트북; 모두 체크 → 11, 모두 해제 → 0. Ticket conversion (dashboard, laptop ticket 20261123-001) shows the same checklist |
| 2. Case colour → description | ✅ `케이스 A · 실버` (store), `케이스 B · 블랙` (conversion). Colour input appears only for checked cases |
| 3. One candidate per checked part, qty 1, 미확인, 적출 가능, category pre-filled | ✅ D-0019: 5 candidates. D-0020: 5 candidates with categories 케이스 / 메인보드 / 배터리 / 기타 / 기타 (D4). Missing categories stay NULL (seen with the 3-category local seed) |
| 4. Model name required when parts are checked | ✅ "모델명을 입력해 주세요. 적출 부품을 모델명으로 찾을 때 사용합니다." — client and server action. Without parts, registration works as before |
| 5. Extraction defaults | ✅ 케이스 A → form pre-filled `레노버 / IdeaPad Slim 5 14IRH8 / 케이스 A · 실버` → item `케이스 / 레노버 / IdeaPad Slim 5 14IRH8 / 케이스 A · 실버`. 액정 → blank with own-number hint → entered `IPS / 14.0" / LP140WF9-SPM1`. Defaults come from the Donor's current brand / model at the moment the form opens |
| 6. 재고 관리 search `14irh8` | ✅ table: 2 items — 케이스 A (name match) and 액정 (source-Donor match), both with `출처 D-0019`. Section "Donor 보관 부품 (미적출) 3건": 케이스 D / 키보드 / CPU 팬 with location. Header stats unchanged (8 items / 107 stock before and after) |
| 7. Partial failure keeps the Donor | ✅ by code: the candidate insert runs after the RPC; on error the action returns `warning`. The store form goes to `/donors/{id}?presetFailed=1` (red notice), and the conversion widget shows `D-xxxx: …`. **Not forced in E2E** (plan B-9 needed a temporary code change, so it was skipped) |
| 8. Detail page: add/remove + info edit unchanged, location change added | ✅ MANAGER changed the location to DONOR-C07 (DB confirmed). TECHNICIAN sees `보관 위치 DONOR-C07` as read-only text, no selector, and 입고 요청 still works |
| 9. No DB change; pgTAP | ✅ `git diff` touches no `supabase/` file. `db reset` + `supabase test db`: 17 files, **1311 tests, 1 failure** = the pre-existing `vector_integration.test.sql` #20 already recorded in `phase-4.1-report.md` (click-guard/CTA tables refuse with `428C9` instead of `42501`; still no write). Not from this phase |
| Static | ✅ typecheck 0 errors · lint 0 errors / 16 warnings (pre-existing count) · build success |
| Server / console | ✅ no server errors. One console hydration warning on `/inventory`: the **existing** 입출고 기록 date column (`오후` vs `PM`, server vs browser locale). Not from this phase |

## Changes (files)

New
- `src/components/common/DonorPartChecklist.tsx` — checklist with 모두 체크 / 모두 해제 and per-case colour.
- `src/app/(admin)/inventory/donorSearch.ts` — one `donor_part_candidates` query gives:
  - the source Donor of extracted items (`inventory_item_id` → Donor)
  - un-extracted candidates of donors that are still stored (same filter as the view `donor_potential_stock`)
- `src/app/(admin)/inventory/DonorStockMatches.tsx` — "Donor 보관 부품 (미적출)" section, shown only while searching.

Changed
- `donors/labels.ts` — `CANDIDATE_PRESETS`, `PickedPart`, `presetDescription`, `isOwnModelPart`, `CHECKLIST_DEVICE_TYPE`.
- `donors/actions.ts` — `insertPresetCandidates` (single array insert, session client / RLS). `parts` + model-required check in `registerStoreDonorAction` and `convertToDonorAction`, plus `warning` in the result.
- `donors/new/StoreDonorForm.tsx` — checklist (laptop only, cleared when the type changes). Model is marked required when parts are checked. `?presetFailed=1` redirect.
- `components/common/DonorConvertForm.tsx`, `DisposalConfirmWidget.tsx` — checklist (laptop tickets), `onWarning`; the widget stays visible while it shows a message.
- `tickets/actions.ts` (`getDisposalPendingTickets`: `device_type` added to the select), `dashboard/page.tsx` (`device_type` passed through). This is the "호출부 한 줄" change from plan §4.
- `donors/[id]/page.tsx` — `LocationSelect` for ADMIN/MANAGER, failure notice, Donor brand / model passed to the list.
- `donors/[id]/CandidateList.tsx`, `ExtractForm.tsx` — extraction defaults and hint text.
- `inventory/page.tsx`, `InventoryClient.tsx` — Donor data loaded. The search also matches the source-Donor text. `출처 D-xxxx` link and placeholder `…, 기기 모델명 검색...`.
- `docs/repair-intelligence/02-roadmap.md` — Phase 4.2 entry.

## How Brad verifies (local or after deploy)

1. Donor 기기 → **+ 매장 보관 기기 등록** → 기기 종류 노트북 → checklist appears. Use 모두 체크 / 모두 해제, enter a colour for a case, enter the model name, then register. The detail page lists the candidates.
2. On the dashboard, use 폐기 확인 대기 → **Donor로 전환** on a laptop ticket: the same checklist appears.
3. On the detail page, open 적출 입고 for a case / keyboard: it is pre-filled with brand / model / part. For 액정 / 배터리 / 메인보드 it is blank, with a hint.
4. In 재고 관리, search the model (e.g. `14irh8`). The table shows the extracted items with `출처 D-xxxx`, and the section below lists the parts still in the Donor.

Production needs only the app deploy (no SQL). Production already has all categories used by D4 (케이스, 액정, 메인보드, 배터리, 노트북 키보드, 기타).

## Known risks / notes

- The source link covers only the first item of a candidate with quantity > 1 (`inventory_item_id`). Preset candidates are always quantity 1.
- Brand spelling (`레노버` / `Lenovo`) can split inventory specs. Searching by model is not affected.
- The own-number check (액정 / 메인보드 / 배터리) works by description prefix or category. If it guesses wrong, only the pre-fill differs, and the fields stay editable.
- The search data is loaded with the page. If the number of donors grows a lot, it should move to server-side search (out of scope).
- Local test data from E2E: D-0019 / D-0020, 5 test categories and the location `DONOR-C07` were added to the **local** DB only. The next `db reset` removes them.
- Existing ExtractForm text "같은 분류·용량의 중고 재고가 있으면 수량이 합산됩니다" is outdated (extracted parts are separate qty-1 rows since Phase 2). Not changed (out of scope).
