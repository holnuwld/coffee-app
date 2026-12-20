<div align="center">
  <img src="./public/icons/icon-192x192.png" alt="Brewing Station 아이콘" width="88" height="88" />
  <h1>Brewing Station</h1>
  <p><strong>Felicita Arc</strong> 블루투스 저울과 실시간 연동되는 개인용 핸드드립(푸어오버) 커피 브루잉 PWA</p>
  <p>
    <a href="https://holnuwld.github.io/coffee-app/"><strong>🌐 라이브 앱 열기 (GitHub Pages)</strong></a>
  </p>
</div>

---

## 개요

**Brewing Station**은 MIT 라이선스 오픈소스 [`quincarter/brew-me-app-lit`](https://github.com/quincarter/brew-me-app-lit)을 기반으로, **Felicita Arc 블루투스 저울(Web Bluetooth)** 실시간 연동과 한국어 스페셜티 핸드드립 워크플로에 맞춰 커스터마이징한 Progressive Web App(PWA)입니다.

원두 선택부터 분쇄도 기억, 실제 원두 투입량 기준 물량 자동 스케일링, 실시간 무게·유량 그래프, 추출 후기 기록 및 JSON 백업까지 스마트폰 한 화면에서 빠르게 끝낼 수 있도록 설계했습니다.

---

## ✨ 주요 기능

### 1. Felicita Arc 블루투스 저울 실시간 연동
- **Web Bluetooth** 직접 연동 (`0xFFE0` / `0xFFE1`, 0.01g 단위 무게·배터리·600ms 슬라이딩 윈도우 유량 계산)
- 기본 스캔 시 `FELICITA` / `Felicita` 이름 접두사로 필터링해 무관한 기기 노출을 줄이고, 필요 시 `Scan All BLE` 디버그 폴백 제공
- 앱 실행 및 백그라운드 복귀 시 **`getDevices()` 자동 재연결** 지원 (Chrome 실험실 플래그 활성화 시 버튼 없이 자동 연결)
- 원격 영점(Tare), 타이머 제어 및 **Bookoo 저울** 드라이버 호환 유지

### 2. 내장 핸드드립 레시피 12종
홈 화면에서 드리퍼 태그 필터 칩(`전체` / `V60` / `Orea` / `네오` / `UFO` / `오리가미` / `플랫바텀`)으로 바로 골라 실행할 수 있습니다. ([`src/shared/data/my-recipes.data.ts`](./src/shared/data/my-recipes.data.ts))

| 레시피 | 태그 | 원두 | 목표 물량 | 온도 | 목표 시간 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| 랜스 더블블룸 15g | V60 | 15g | 250g | 93–96°C | 2:30 |
| 정인성 기본 스페셜티 18g | V60 | 18g | 220g | 90°C+ | 2:40 |
| SEY 베이비오 더블블룸 15g | Orea | 15g | 250g | 92–94°C | 2:45 |
| 테츠 카스야 4:6 20g | V60 | 20g | 300g | 90–93°C | 3:30 |
| 오레아 클라리멘토 15g | Orea | 15g | 240g | 92–93°C | 2:30 |
| 용챔 라이트로스트 15g | V60 | 15g | 230g | 92–93°C | 2:45 |
| 정인성 네오 15g | 네오 | 15g | 225g | 92–96°C | 2:40 |
| UFO 공식 A필터 | UFO | 13.5g | 225g | 92–93°C | 3:00 |
| 플랫바텀 12g | 플랫바텀 | 12g | 200g | 92–93°C | 2:30 |
| UFO 공식 F필터 15g | UFO | 15g | 250g | 92°C | 2:30 |
| 오리가미 에어S 16g | 오리가미 | 16g | 240g | 91–93°C | 2:35 |
| UFO V3 01 15g | UFO | 15g | 250g | 92°C | 3:05 |

### 3. 추출 전 세팅 시트 (`PourSetupSheet`)
- **원두 / 드리퍼 / 필터** 선택 및 사용 중 직접 추가 가능 (기본 드리퍼: `하리오 네오`, `V60`, `스위치`, `베이비O` / 기본 필터: `T-90`, `언필터`, `칼리터155`, `시바리스트`, `하이플럭스155`)
- **물 온도** 스테퍼 및 프리셋(`88 / 90 / 92 / 93 / 94 / 96°C`)
- **그라인더 4종** 지원 및 **그라인더별 마지막 사용 분쇄도 자동 기억**
  - 펠로우 오드1 (SSP MPv2): 31단계 (`1, 1.3, 1.6, …, 6, 6.3, 6.6, 7, …, 11`)
  - 코만단테 C40 랩시리즈 타이거샤크: `1~35` 클릭
  - 코만단테 Mk3 니트로블레이드: `1~35` 클릭
  - 페모북 A2: `1~80` 클릭

### 4. 한 화면 실시간 브루잉 HUD
- **명시적 `원두 영점` 스케일링**: 원두를 올린 뒤 `원두 영점`을 누르면 실제 투입 원두량에 맞춰 모든 단계의 목표 물량과 증가량을 추출 비율대로 자동 재계산 (상단 도즈 배지 탭으로 수동 수정도 가능)
- **물 붓기 자동 시작 + 수동 제어**: 물 붓기 감지 시 타이머 자동 시작, 하단 4버튼(`[영점] [원두 영점] [시작 ↔ 완료 · 저장] [리셋]`)으로 직관적 조작
- **구간별 타임라인 프로그레스 바**: 남은 시간과 단계 진행률을 한눈에 표시하고 다음 단계 **5초 전 카운트다운**으로 예고
- **초과 시간 빨간 `+MM:SS` 배지**: 목표 시간이 지나도 타이머가 멈추지 않고 `완료 · 저장`을 누를 때까지 계속 흐르며 초과 시간을 강조 표시
- **고대비 무게 표시 & 실시간 그래프**: 파란색 현재 무게와 2/3 크기의 목표 무게를 함께 강조하고 무게·유량 곡선을 실시간 SVG 그래프로 표시
- **단계별 푸어링 가이드 미리보기**: 타임라인 목록에 각 단계의 추가 설명을 미리 표시해 다음 동작을 사전에 확인 가능

### 5. 추출 기록 & 후기 관리
- `완료 · 저장` 시점의 경과 시간과 최종 무게를 자동 입력하며(두 값 모두 직접 수정 가능), 다음 분쇄도 방향(`← 다음엔 가늘게` / `✓ 분쇄도 유지` / `다음엔 굵게 →`), 맛 태그, 별점(1~5), 한 줄 메모를 함께 저장
- `기록` 탭에서 저장된 브루잉 로그 조회 및 인라인 수정 지원 (IndexedDB 로컬 저장)

### 6. 한국어 추출 비율 계산기 & `Settings`
- **`계산기` 탭**: 푸어오버 및 에스프레소 비율 계산기를 자연스러운 한국어 커피 용어(`원두 : 물 비율`, `도징량`, `수율` 등)로 제공
- **`Settings` 탭**: 로컬 IndexedDB 저장 현황, 원클릭 **JSON 백업/복원**, 기록 데이터를 보존하면서 캐시를 갱신하는 **`최신 버전으로 업데이트`** 버튼 제공

---

## 📱 모바일(Android Chrome) 설치 · 자동 재연결 · 업데이트

### 브라우저 지원
- **권장**: Android **Chrome** (Web Bluetooth 지원)
- **미지원**: Samsung Internet, iOS Safari (Web Bluetooth API 미지원)

### PWA 앱처럼 설치하기
1. Android Chrome으로 [`https://holnuwld.github.io/coffee-app/`](https://holnuwld.github.io/coffee-app/)에 접속합니다.
2. 화면의 설치 배너 또는 Chrome 메뉴(`⋮`) → **홈 화면에 추가 / 앱 설치**를 선택합니다.

### 앱 실행 시 저울 자동 재연결 설정 (선택)
Chrome은 기본적으로 페이지 재방문 시 이전 BLE 기기 자동 접근을 제한합니다. 아래 플래그를 켜면 최초 1회 페어링 이후 앱 실행·복귀 시 버튼 없이 자동으로 Felicita Arc를 찾습니다.
1. Chrome 주소창에 `chrome://flags/#enable-web-bluetooth-new-permissions-backend` 입력
2. **`Enabled`**로 변경 후 Chrome 완전 재시작

### 설치된 앱 업데이트하기
- 앱이 포그라운드로 돌아올 때 새 버전 서비스 워커를 자동 확인합니다.
- 즉시 최신 배포본을 반영하고 싶다면 하단 **`Settings` → `앱 업데이트` → `최신 버전으로 업데이트`**를 누르면 됩니다. (IndexedDB에 저장된 추출 기록·설정은 삭제되지 않습니다.)

---

## 🔌 Felicita Arc BLE 드라이버 개요

저울 연동 로직은 다른 프로젝트에서도 참고할 수 있도록 순수 Web Bluetooth 모듈로 분리되어 있습니다.

- **드라이버**: [`src/shared/ble/felicita-scale.ts`](./src/shared/ble/felicita-scale.ts)
- **연결/자동 재연결 스토어**: [`src/shared/stores/device-connection.store.ts`](./src/shared/stores/device-connection.store.ts)
- **보조 드라이버(Bookoo)**: [`src/shared/ble/bookoo-scale.ts`](./src/shared/ble/bookoo-scale.ts)

| 항목 | 사양 |
| :--- | :--- |
| Service UUID | `0xFFE0` (`0000ffe0-0000-1000-8000-00805f9b34fb`, 보조 `0xFEE0`) |
| Data Characteristic UUID | `0xFFE1` (`0000ffe1-0000-1000-8000-00805f9b34fb`) |
| 알림 패킷 구조 | 18바이트: 헤더 `0x01 0x02` + 부호(`+`/`-`) + ASCII 숫자 6자리(×100) + 단위(` g`/`oz`) + 배터리(`129..158` → `0..100%`) + CRLF |
| 유량 계산 | 600ms 슬라이딩 윈도우 기반 `g/s` 계산 |
| 제어 명령 (ASCII 1바이트) | `T`(영점), `R`(타이머 시작), `S`(정지), `C`(리셋), `D`(정밀도 전환), `U`(단위 전환) |

---

## 🛠️ 기술 스택

| 도구 | 용도 |
| :--- | :--- |
| **[Lit 3](https://lit.dev/)** | 표준 Web Components(Shadow DOM) UI |
| **[TypeScript](https://www.typescriptlang.org/)** | strict 모드 정적 타입 검사 |
| **[Vite](https://vitejs.dev/)** | 개발 서버 및 프로덕션 번들러 |
| **[@lit-labs/preact-signals](https://github.com/lit/lit/tree/main/packages/labs/preact-signals)** | 반응형 상태 관리 스토어 |
| **[@lit-labs/router](https://github.com/lit/lit/tree/main/packages/labs/router)** | 지연 로딩 기반 클라이언트 라우팅 |
| **[idb](https://github.com/jakearchibald/idb)** | IndexedDB 영구 저장소 래퍼 |
| **[vite-plugin-pwa](https://vite-pwa-org.netlify.app/)** | Workbox 프리캐싱 및 오프라인 PWA 지원 |
| **[Vitest](https://vitest.dev/)** | 단위 테스트 |
| **[Oxlint](https://github.com/oxc-project/oxc)** / **[Oxfmt](https://github.com/oxc-project/oxc)** | 린트 및 코드 포매팅 |

---

## 💻 로컬 개발 · 빌드 · 배포

### 사전 요구사항
- **Node.js** `v18+` (GitHub Actions 빌드는 `v22` 사용)
- **npm** `v9+`

### 설치 및 실행

```bash
git clone https://github.com/holnuwld/coffee-app.git
cd coffee-app
npm install
npm run dev
```

브라우저에서 `http://localhost:5173`으로 접속합니다.

### 주요 명령어

```bash
# 프로덕션 빌드 (타입 체크 포함)
npm run build

# GitHub Pages 서브패스 기준 빌드
VITE_BASE=/coffee-app/ npm run build

# 로컬 프로덕션 미리보기
npm run preview

# 단위 테스트
npm test

# 린트 / 포맷 검사
npm run lint
npm run fmt:check
```

### GitHub Pages 자동 배포
`main` 브랜치에 push되면 [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) 워크플로가 `VITE_BASE=/coffee-app/` 환경 변수로 빌드하고 SPA 폴백(`404.html`, `.nojekyll`)을 포함해 `https://holnuwld.github.io/coffee-app/`에 자동 배포합니다.

---

## 📚 문서 & 라이선스

- **아키텍처 컨텍스트**: [`docs/AI_CONTEXT.md`](./docs/AI_CONTEXT.md)
- **기여 및 코딩 규칙**: [`.github/CONTRIBUTING.md`](./.github/CONTRIBUTING.md)
- **라이선스**: [MIT License](./LICENSE)
- **원 프로젝트 크레딧**: 이 저장소는 MIT 라이선스로 공개된 [`quincarter/brew-me-app-lit`](https://github.com/quincarter/brew-me-app-lit)을 기반으로 제작되었습니다.
