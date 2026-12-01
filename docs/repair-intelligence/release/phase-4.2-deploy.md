# 운영 반영 명령어 — Phase 4.2 (Donor 부품 체크박스 · 모델명 재고 검색)

작성 2026-12-01 · 실행: **Brad** (Claude는 push·merge·배포를 하지 않음, R7)
기준: `origin/main` = `e7da9ff` (현재 운영 코드)

| 대상 | 내용 |
| --- | --- |
| DB | **변경 없음** — 마이그레이션·백업·DB 롤백 불필요. 운영에는 필요한 재고 카테고리(케이스·액정·메인보드·배터리·노트북 키보드·기타)가 이미 있음 |
| 앱 | `feat/repair-intelligence`: `main`보다 커밋 3개 앞 (plan·승인 조건, 구현, 이 문서). `main`과 충돌 없음 (확인함) |

화면 코드만 바뀌므로 업무 중에 반영해도 됩니다.

---

## 0. 사전 확인 (로컬)

```powershell
git fetch origin
```
```powershell
git rev-parse origin/main
```
기대: `e7da9ffaea4e0f9f2488ca5143551ac40c2ee9d3`. 다르면 **중단** — 그 사이 `main`이 바뀌었으니 Claude에게 다시 확인을 요청하세요.

```powershell
git log --oneline origin/main..feat/repair-intelligence
```
기대: Phase 4.2 커밋 3개만.

## 1. 되돌릴 기준 표시

```powershell
git tag -a pre-phase-4.2 origin/main -m "Production before Phase 4.2 (donor part checklist)"
```
```powershell
git push origin pre-phase-4.2
```
Vercel → Deployments → 현재 **Production** 배포의 ID·커밋(`e7da9ff`)을 적어 둡니다 (롤백용).

## 2. push · PR

```powershell
git push origin feat/repair-intelligence
```
원격 브랜치는 `394bb84`(이미 `main`에 병합됨)에 있어서 그대로 fast-forward 됩니다. `rejected`가 나오면 **중단**하고 Claude에게 보여 주세요. `--force`는 쓰지 마세요.

```powershell
gh pr create --base main --head feat/repair-intelligence --title "feat(donors): Donor 등록 부품 체크박스 · 모델명 재고 검색 (Phase 4.2)" --body "Plan/report: docs/repair-intelligence/phases/phase-4.2-plan.md, phase-4.2-report.md. App only, no DB change."
```
Vercel Preview가 **Ready**인지 확인합니다. 빌드가 실패하면 로그를 Claude에게 주세요.
Preview는 운영 DB를 쓰므로 Preview에서 Donor를 등록하면 **실제 데이터가 생깁니다.** Preview에서는 화면이 열리는지만 봅니다.

## 3. 병합 (= 운영 배포)

GitHub 화면에서 **Merge pull request**를 누르거나:
```powershell
gh pr merge --merge
```
병합하면 Vercel이 `main`을 운영에 배포합니다. 병합 뒤 바로 다른 커밋을 `main`에 넣지 마세요. 그래야 "바로 이전 배포"로 롤백할 수 있습니다.

로컬 `main`도 맞춰 둡니다:
```powershell
git checkout main
```
```powershell
git pull --ff-only origin main
```
```powershell
git checkout feat/repair-intelligence
```

## 4. 운영 확인 (`login.digital-rescue.com`, 관리자 또는 팀장 계정)

1. **Donor 기기 → + 매장 보관 기기 등록** → 기기 종류 `노트북`을 고르면 "활용 가능한 부품" 체크박스 11개가 나타납니다. `모두 체크` / `모두 해제`가 동작하고, 케이스를 체크하면 색상 칸이 나오면 정상입니다.
   - 실제 등록할 기기가 있을 때 등록해 봅니다. 상세 페이지에 체크한 부품이 후보로 들어가 있으면 정상입니다.
2. Donor 상세 → 케이스나 키보드의 **적출 입고**를 엽니다. `브랜드 / 모델명 / 부품`이 미리 채워져 있으면 정상입니다 (확인만 하고 닫아도 됩니다).
3. 상세 페이지 위쪽에 **보관 위치 변경**이 보입니다.
4. **재고 관리** 검색창에 그 Donor의 모델명을 입력합니다. 표 아래에 "Donor 보관 부품 (미적출)"이 나오면 정상입니다.
5. 대시보드 → 폐기 확인 대기 → **Donor로 전환**에서도 노트북 접수건이면 같은 체크박스가 보입니다 (해당 접수건이 있을 때만).

## 되돌리기

DB는 바뀌지 않았으니 앱만 되돌리면 됩니다. 되돌려도 그 사이 만든 Donor·후보 데이터는 그대로 남고 계속 쓸 수 있습니다.

**방법 1 — Vercel (즉시):** Vercel → Project → **Instant Rollback** → 1단계에서 적어 둔 배포(`e7da9ff`) 선택 → Confirm.
롤백 후 Vercel은 Production 자동 할당을 끕니다. 수정본을 배포한 뒤 **Undo Rollback**으로 다시 켭니다 (`release-runbook.md` L1).

**방법 2 — 코드 되돌리기 (영구):** 병합 커밋을 되돌리는 PR을 만듭니다. GitHub의 PR 화면에서 **Revert** 버튼을 쓰면 가장 간단합니다.
